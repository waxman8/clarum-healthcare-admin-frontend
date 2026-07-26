<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Claims</h2>
        <p class="text-sm text-gray-500">{{ total }} claims total</p>
      </div>
      <div class="flex items-end gap-2">
        <div>
          <label class="form-label">Date from (YYYY-MM-DD)</label>
          <input v-model="claimsStatementFrom" type="date" class="form-input" />
        </div>
        <div>
          <label class="form-label">Date to (YYYY-MM-DD)</label>
          <input v-model="claimsStatementTo" type="date" class="form-input" />
        </div>
        <button @click="downloadPortalClaimsStatement" :disabled="downloadingClaimsStatement" class="btn-secondary">
          {{ downloadingClaimsStatement ? 'Downloading...' : 'Download My Statement' }}
        </button>
        <button @click="openNewModal" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
          Submit Claim
        </button>
      </div>
    </div>
    <p v-if="claimsStatementError" class="text-sm text-red-600">{{ claimsStatementError }}</p>

    <!-- Status filters -->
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

    <!-- Claims Table -->
    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!claims.length" class="p-12 text-center text-gray-400 text-sm">No claims found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Claim No.</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Beneficiary</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Billed</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Approved</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="claim in claims" :key="claim.id" class="hover:bg-gray-50 cursor-pointer" @click="selectClaim(claim.id)">
            <td class="px-5 py-3 text-sm font-mono text-gray-900">{{ claim.claim_number }}</td>
            <td class="px-5 py-3 text-sm text-gray-900">
              <span v-if="claim.member">{{ claim.member.first_name }} {{ claim.member.surname }}</span>
              <span v-else class="text-gray-400">-</span>
            </td>
            <td class="px-5 py-3 text-sm">
              <span v-if="claim.dependant" class="inline-flex items-center gap-1.5">
                {{ claim.dependant.first_name }} {{ claim.dependant.surname }}
                <span class="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-medium">DEP</span>
              </span>
              <span v-else class="text-gray-400 text-xs">Principal</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ claim.provider?.trading_name }}</td>
            <td class="px-5 py-3 text-sm text-gray-900 text-right">{{ formatCents(claim.total_billed) }}</td>
            <td class="px-5 py-3 text-sm text-green-700 font-medium text-right">{{ formatCents(claim.total_approved) }}</td>
            <td class="px-5 py-3">
              <span :class="`badge-${claim.status}`">{{ claim.status.replace(/_/g, ' ') }}</span>
              <span v-if="claim.is_pmb" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">PMB</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-500">{{ formatDate(claim.date_of_service_from) }}</td>
            <td class="px-5 py-3 text-right">
              <button @click.stop="selectClaim(claim.id)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Submit Claim Modal -->
    <div v-if="showNewModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
        <div class="flex justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">Submit Claim</h3>
          <button @click="showNewModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <form @submit.prevent="submitClaim" class="space-y-4">
          <!-- Member search + beneficiary -->
          <MemberSearchInput
            ref="memberSearchRef"
            :show-dependant-selector="true"
            @update:member-id="newClaim.member_id = $event"
            @update:dependant-id="newClaim.dependant_id = $event"
          />
          <!-- Provider search -->
          <div>
            <label class="form-label">Provider *</label>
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
          <div>
            <label class="form-label">Claim Type *</label>
            <select v-model="newClaim.claim_type" required class="form-input">
              <option value="">Select type...</option>
              <option value="medical">Medical</option>
              <option value="hospital">Hospital</option>
              <option value="pharmacy">Pharmacy</option>
              <option value="dental">Dental</option>
              <option value="specialist">Specialist</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="form-label">Service Date From *</label>
              <input v-model="newClaim.date_of_service_from" type="date" required class="form-input" />
            </div>
            <div>
              <label class="form-label">Service Date To *</label>
              <input v-model="newClaim.date_of_service_to" type="date" required class="form-input" />
            </div>
          </div>
          <div class="border-t pt-3">
            <div class="flex justify-between items-center mb-2">
              <label class="form-label mb-0">Claim Lines *</label>
              <button type="button" @click="addLine" class="text-xs text-primary-600 hover:text-primary-800">+ Add Line</button>
            </div>
            <div v-for="(line, idx) in newClaim.lines" :key="idx" class="grid grid-cols-3 gap-2 mb-2">
              <input v-model="line.tariff_code" type="text" placeholder="Tariff code" required class="form-input text-xs" />
              <input v-model="line.icd10_code" type="text" placeholder="ICD-10" class="form-input text-xs" />
              <input v-model.number="line.billed_amount" type="number" placeholder="Amount (cents)" required class="form-input text-xs" />
            </div>
          </div>
          <div v-if="newClaimError" class="text-sm text-red-600">{{ newClaimError }}</div>
          <div class="flex justify-end space-x-3">
            <button type="button" @click="showNewModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="submitting" class="btn-primary">{{ submitting ? 'Submitting...' : 'Submit Claim' }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api, { formatCents, formatDate } from '@/utils/api'
import MemberSearchInput from '@/components/MemberSearchInput.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const claims = ref([])
const loading = ref(true)
const total = ref(0)
const activeFilter = ref(typeof route.query.status === 'string' ? route.query.status : '')
const showNewModal = ref(false)
const submitting = ref(false)
const newClaimError = ref('')
const memberSearchRef = ref(null)
const claimsStatementFrom = ref('')
const claimsStatementTo = ref('')
const downloadingClaimsStatement = ref(false)
const claimsStatementError = ref('')

// Provider search state
const providerSearch = ref('')
const providerResults = ref([])
const selectedProvider = ref(null)
let providerSearchTimer = null

const newClaim = ref({
  scheme_id: authStore.user?.scheme_id,
  member_id: null,
  dependant_id: null,
  provider_id: null,
  claim_type: '',
  date_of_service_from: '',
  date_of_service_to: '',
  lines: [{ tariff_code: '', icd10_code: '', billed_amount: '' }],
})

const statusFilters = [
  { label: 'All', value: '' },
  { label: 'Received', value: 'received' },
  { label: 'In Adjudication', value: 'in_adjudication' },
  { label: 'Approved', value: 'approved' },
  { label: 'Partial', value: 'partial' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Paid', value: 'paid' },
]

function openNewModal() {
  memberSearchRef.value?.clear()
  providerSearch.value = ''
  providerResults.value = []
  selectedProvider.value = null
  newClaimError.value = ''
  newClaim.value = {
    scheme_id: authStore.user?.scheme_id,
    member_id: null,
    dependant_id: null,
    provider_id: null,
    claim_type: '',
    date_of_service_from: '',
    date_of_service_to: '',
    lines: [{ tariff_code: '', icd10_code: '', billed_amount: '' }],
  }
  showNewModal.value = true
}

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
  newClaim.value.provider_id = p.id
}
function clearProvider() {
  selectedProvider.value = null
  providerSearch.value = ''
  providerResults.value = []
  newClaim.value.provider_id = null
}

function setFilter(val) {
  const query = val ? { status: val } : {}
  router.replace({ path: '/claims', query })
}

watch(
  () => route.query.status,
  (status) => {
    activeFilter.value = typeof status === 'string' ? status : ''
    loadClaims()
  }
)

function addLine() {
  newClaim.value.lines.push({ tariff_code: '', icd10_code: '', billed_amount: '' })
}

async function loadClaims() {
  loading.value = true
  try {
    const params = { page_size: 50 }
    if (activeFilter.value) params.status = activeFilter.value
    const r = await api.get('/claims', { params })
    claims.value = r.data.items
    total.value = r.data.total
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

function selectClaim(id) {
  router.push(`/claims/${id}`)
}

async function submitClaim() {
  newClaimError.value = ''
  if (!newClaim.value.member_id || !newClaim.value.provider_id) {
    newClaimError.value = 'Member and provider are required'
    return
  }
  submitting.value = true
  try {
    const payload = { ...newClaim.value, dependant_id: newClaim.value.dependant_id || null }
    await api.post('/claims', payload)
    showNewModal.value = false
    await loadClaims()
  } catch (e) {
    newClaimError.value = e.response?.data?.detail || 'Failed to submit claim'
  } finally {
    submitting.value = false
  }
}

async function downloadPortalClaimsStatement() {
  downloadingClaimsStatement.value = true
  claimsStatementError.value = ''
  try {
    const params = {}
    if (claimsStatementFrom.value) params.from = claimsStatementFrom.value
    if (claimsStatementTo.value) params.to = claimsStatementTo.value

    const response = await api.get('/portal/members/me/claims-statement.pdf', {
      params,
      responseType: 'blob',
    })

    const contentDisposition = response.headers['content-disposition'] || ''
    const match = contentDisposition.match(/filename="([^"]+)"/)
    const filename = match?.[1] || 'claims-statement.pdf'

    const blobUrl = window.URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(blobUrl)
  } catch (e) {
    claimsStatementError.value = e.response?.data?.detail || 'Failed to download claims statement'
  } finally {
    downloadingClaimsStatement.value = false
  }
}

onMounted(loadClaims)
</script>
