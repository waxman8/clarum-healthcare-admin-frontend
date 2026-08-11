<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Authorisations</h2>
        <p class="text-sm text-gray-500">{{ total }} authorisations total</p>
      </div>
      <button @click="openNewModal" class="btn-primary">
        <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
        New Authorisation
      </button>
    </div>

    <!-- Status filter chips -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="f in statusFilters"
        :key="f.value"
        @click="setFilter(f.value)"
        :class="[
          'px-4 py-1.5 rounded-full text-sm font-medium border transition-colors',
          activeFilter === f.value
            ? 'bg-primary-800 text-white border-primary-800'
            : 'bg-white text-gray-600 border-gray-300 hover:border-primary-400'
        ]"
      >{{ f.label }}</button>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!auths.length" class="p-12 text-center text-gray-400 text-sm">No authorisations found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Auth No.</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Beneficiary</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="auth in auths" :key="auth.id" class="hover:bg-gray-50 cursor-pointer" @click="selectAuth(auth)">
            <td class="px-5 py-3 text-sm font-mono text-gray-900">{{ auth.auth_number }}</td>
            <td class="px-5 py-3 text-sm text-gray-900">
              <span v-if="auth.member">{{ auth.member.first_name }} {{ auth.member.surname }}</span>
              <span v-else class="text-gray-400">-</span>
            </td>
            <td class="px-5 py-3 text-sm">
              <span v-if="auth.dependant" class="inline-flex items-center gap-1.5">
                {{ auth.dependant.first_name }} {{ auth.dependant.surname }}
                <span class="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-medium">DEP</span>
              </span>
              <span v-else class="text-gray-400 text-xs">Principal</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700 capitalize">{{ auth.auth_type?.replace(/_/g, ' ') }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">
              <span v-if="auth.requesting_provider">{{ auth.requesting_provider.trading_name }}</span>
              <span v-else class="text-gray-400">-</span>
            </td>
            <td class="px-5 py-3"><span :class="`badge-${auth.status}`">{{ auth.status }}</span></td>
            <td class="px-5 py-3 text-sm text-gray-500">{{ formatDate(auth.created_at) }}</td>
            <td class="px-5 py-3 text-right">
              <button @click.stop="selectAuth(auth)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- New Auth Modal -->
    <div v-if="showNewModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">New Authorisation</h3>
          <button @click="showNewModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <form @submit.prevent="submitNewAuth" class="space-y-4">

          <!-- Member search + beneficiary -->
          <MemberSearchInput
            ref="memberSearchRef"
            :show-dependant-selector="true"
            @update:member-id="newAuth.member_id = $event"
            @update:dependant-id="newAuth.dependant_id = $event"
            @member-selected="selectedMember = $event"
          />

          <!-- Provider search -->
          <div>
            <label class="form-label">Requesting Provider *</label>
            <input
              v-model="providerSearch"
              @input="searchProviders"
              type="text"
              class="form-input"
              :class="selectedProvider ? 'border-green-500' : ''"
              placeholder="Search by name or practice number..."
              autocomplete="off"
            />
            <div v-if="providerResults.length && !selectedProvider" class="mt-1 border border-gray-200 rounded-lg shadow-sm max-h-40 overflow-y-auto bg-white z-10">
              <button
                v-for="p in providerResults"
                :key="p.id"
                type="button"
                @click="pickProvider(p)"
                class="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0"
              >
                <span class="font-medium text-gray-900">{{ p.trading_name }}</span>
                <span class="ml-2 text-gray-500 text-xs font-mono">{{ p.practice_number }}</span>
                <span class="ml-2 text-xs text-gray-400 capitalize">{{ p.provider_type?.replace(/_/g, ' ') }}</span>
              </button>
            </div>
            <div v-if="selectedProvider" class="mt-1 flex items-center gap-2 text-sm">
              <span class="text-green-700 font-medium">{{ selectedProvider.trading_name }}</span>
              <span class="text-gray-500 font-mono text-xs">{{ selectedProvider.practice_number }}</span>
              <button type="button" @click="clearProvider" class="text-gray-400 hover:text-red-500 text-xs">clear</button>
            </div>
          </div>

          <!-- Auth type -->
          <div>
            <label class="form-label">Auth Type *</label>
            <select v-model="newAuth.auth_type" required class="form-input">
              <option value="">Select type...</option>
              <option value="hospital_admission">Hospital Admission</option>
              <option value="specialist_referral">Specialist Referral</option>
              <option value="procedure">Procedure</option>
              <option value="chronic_medication">Chronic Medication</option>
            </select>
          </div>

          <!-- ICD-10 codes -->
          <div>
            <label class="form-label">ICD-10 Codes (comma separated)</label>
            <input v-model="icd10Input" type="text" class="form-input" placeholder="e.g. J45.0, I10" />
          </div>

          <!-- Clinical notes -->
          <div>
            <label class="form-label">Clinical Notes</label>
            <textarea v-model="newAuth.clinical_notes" rows="2" class="form-input"></textarea>
          </div>

          <div v-if="newAuthError" class="text-sm text-red-600 bg-red-50 rounded-lg p-3">{{ newAuthError }}</div>
          <div class="flex justify-end space-x-3">
            <button type="button" @click="showNewModal = false" class="btn-secondary">Cancel</button>
            <button
              type="submit"
              :disabled="submitting || !newAuth.member_id || !selectedProvider || !newAuth.auth_type"
              class="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >{{ submitting ? 'Creating...' : 'Create' }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api, { formatDate } from '@/utils/api'
import MemberSearchInput from '@/components/MemberSearchInput.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const auths = ref([])
const loading = ref(true)
const total = ref(0)
const activeFilter = ref(typeof route.query.status === 'string' ? route.query.status : '')
const showNewModal = ref(false)
const submitting = ref(false)
const newAuthError = ref('')
const icd10Input = ref('')
const memberSearchRef = ref(null)
const selectedMember = ref(null)

// Provider search state
const providerSearch = ref('')
const providerResults = ref([])
const selectedProvider = ref(null)
let providerSearchTimer = null

const newAuth = ref({
  member_id: null,
  dependant_id: null,
  auth_type: '',
  clinical_notes: '',
})

const canApprove = computed(() =>
  ['super_admin', 'scheme_admin', 'authorisation_officer'].includes(authStore.user?.role)
)

const statusFilters = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Declined', value: 'declined' },
]

function openNewModal() {
  memberSearchRef.value?.clear()
  selectedMember.value = null
  providerSearch.value = ''
  providerResults.value = []
  selectedProvider.value = null
  icd10Input.value = ''
  newAuthError.value = ''
  newAuth.value = { member_id: null, dependant_id: null, auth_type: '', clinical_notes: '' }
  showNewModal.value = true
}

function setFilter(val) {
  const query = val ? { status: val } : {}
  router.replace({ path: '/authorisations', query })
}

watch(
  () => route.query.status,
  (status) => {
    activeFilter.value = typeof status === 'string' ? status : ''
    loadAuths()
  },
  { immediate: true }
)

function selectAuth(auth) {
  router.push(`/authorisations/${auth.id}`)
}

// Provider search
function searchProviders() {
  if (selectedProvider.value) return
  clearTimeout(providerSearchTimer)
  if (providerSearch.value.length < 2) { providerResults.value = []; return }
  providerSearchTimer = setTimeout(async () => {
    try {
      const r = await api.get('/providers', { params: { search: providerSearch.value, page_size: 8 } })
      providerResults.value = r.data.items || []
    } catch { providerResults.value = [] }
  }, 300)
}
function pickProvider(p) {
  selectedProvider.value = p
  providerSearch.value = p.trading_name
  providerResults.value = []
}
function clearProvider() {
  selectedProvider.value = null
  providerSearch.value = ''
  providerResults.value = []
}

async function loadAuths() {
  loading.value = true
  try {
    const params = { page_size: 50 }
    if (activeFilter.value) params.status = activeFilter.value
    const r = await api.get('/authorisations', { params })
    auths.value = r.data.items
    total.value = r.data.total
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

async function submitNewAuth() {
  if (!newAuth.value.member_id || !selectedProvider.value) return
  submitting.value = true
  newAuthError.value = ''
  try {
    const payload = {
      member_id: newAuth.value.member_id,
      dependant_id: newAuth.value.dependant_id || null,
      requesting_provider_id: selectedProvider.value.id,
      auth_type: newAuth.value.auth_type,
      clinical_notes: newAuth.value.clinical_notes,
      icd10_codes: icd10Input.value.split(',').map(s => s.trim()).filter(Boolean),
      procedure_codes: [],
      lines: [],
    }
    await api.post('/authorisations', payload)
    showNewModal.value = false
    await loadAuths()
  } catch (e) {
    newAuthError.value = e.response?.data?.detail || 'Failed to create authorisation'
  } finally {
    submitting.value = false
  }
}

</script>
