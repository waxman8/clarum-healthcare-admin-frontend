<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
  <div v-else-if="!dependant" class="text-center py-16 text-gray-500">Dependant not found.</div>
  <div v-else class="space-y-5">

    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/members" class="hover:text-primary-600">Members</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <router-link :to="`/members/${memberId}`" class="hover:text-primary-600">{{ member?.first_name }} {{ member?.surname }}</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <span class="text-gray-900 font-medium">{{ dependant.first_name }} {{ dependant.surname }}</span>
    </nav>

    <!-- Header card -->
    <div class="card p-6">
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-4">
          <div class="h-14 w-14 rounded-full bg-indigo-100 flex items-center justify-center">
            <span class="text-indigo-700 text-lg font-bold">{{ initials }}</span>
          </div>
          <div>
            <h2 class="text-xl font-bold text-gray-900">{{ dependant.first_name }} {{ dependant.surname }}</h2>
            <p class="text-sm text-gray-500 capitalize">{{ dependant.dependant_relationship?.replace(/_/g, ' ') }} · Dependant code {{ dependant.dependant_code }}</p>
            <div class="flex items-center space-x-3 mt-1">
              <span :class="`badge-${dependant.status}`">{{ dependant.status }}</span>
              <span class="text-xs text-gray-500 font-mono">{{ dependant.id_number || 'No ID' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="card overflow-hidden">
      <div class="border-b border-gray-200">
        <nav class="flex -mb-px overflow-x-auto">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            @click="activeTab = tab.key"
            :class="[
              'whitespace-nowrap py-4 px-6 border-b-2 font-medium text-sm transition-colors',
              activeTab === tab.key
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >{{ tab.label }}</button>
        </nav>
      </div>

      <!-- Profile Tab -->
      <div v-if="activeTab === 'profile'" class="p-6">
        <div v-if="!editMode" class="grid grid-cols-2 gap-6">
          <div>
            <label class="form-label">First Name</label>
            <p class="mt-1 text-sm text-gray-900">{{ dependant.first_name }}</p>
          </div>
          <div>
            <label class="form-label">Surname</label>
            <p class="mt-1 text-sm text-gray-900">{{ dependant.surname }}</p>
          </div>
          <div>
            <label class="form-label">SA ID Number</label>
            <p class="mt-1 text-sm text-gray-900 font-mono">{{ dependant.id_number || '-' }}</p>
          </div>
          <div>
            <label class="form-label">Date of Birth</label>
            <p class="mt-1 text-sm text-gray-900">{{ dependant.date_of_birth }}</p>
          </div>
          <div>
            <label class="form-label">Gender</label>
            <p class="mt-1 text-sm text-gray-900 capitalize">{{ dependant.gender }}</p>
          </div>
          <div>
            <label class="form-label">Relationship</label>
            <p class="mt-1 text-sm text-gray-900 capitalize">{{ dependant.dependant_relationship?.replace(/_/g, ' ') }}</p>
          </div>
          <div>
            <label class="form-label">Dependant Code</label>
            <p class="mt-1 text-sm text-gray-900 font-mono">{{ dependant.dependant_code }}</p>
          </div>
          <div>
            <label class="form-label">Status</label>
            <span :class="`badge-${dependant.status}`">{{ dependant.status }}</span>
          </div>
          <div>
            <label class="form-label">Effective From</label>
            <p class="mt-1 text-sm text-gray-900">{{ dependant.effective_from || '-' }}</p>
          </div>
          <div>
            <label class="form-label">Effective To</label>
            <p class="mt-1 text-sm text-gray-900">{{ dependant.effective_to || '-' }}</p>
          </div>
        </div>

        <div v-else class="grid grid-cols-2 gap-6">
          <div>
            <label class="form-label">First Name</label>
            <input v-model="editData.first_name" type="text" class="form-input" />
          </div>
          <div>
            <label class="form-label">Surname</label>
            <input v-model="editData.surname" type="text" class="form-input" />
          </div>
          <div>
            <label class="form-label">SA ID Number</label>
            <input v-model="editData.id_number" type="text" class="form-input font-mono" placeholder="e.g. 8001015009087" />
          </div>
          <div>
            <label class="form-label">Date of Birth</label>
            <input v-model="editData.date_of_birth" type="date" class="form-input" />
          </div>
          <div>
            <label class="form-label">Gender</label>
            <select v-model="editData.gender" class="form-input">
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
          <div>
            <label class="form-label">Relationship</label>
            <select v-model="editData.dependant_relationship" class="form-input">
              <option value="spouse">Spouse</option>
              <option value="life_partner">Life Partner</option>
              <option value="child">Child</option>
              <option value="student">Student</option>
              <option value="adult_dependant">Adult Dependant</option>
              <option value="disabled_dependant">Disabled Dependant</option>
            </select>
          </div>
          <div>
            <label class="form-label">Dependant Code</label>
            <input v-model="editData.dependant_code" type="text" class="form-input font-mono" />
          </div>
          <div>
            <label class="form-label">Status</label>
            <select v-model="editData.status" class="form-input">
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div v-if="editData.status === 'cancelled'">
            <label class="form-label">Termination Reason</label>
            <select v-model="editData.termination_reason_id" class="form-input">
              <option value="">Select reason...</option>
              <option v-for="r in terminationReasons" :key="r.id" :value="r.id">{{ r.description }}</option>
            </select>
          </div>
          <div>
            <label class="form-label">Effective From</label>
            <input v-model="editData.effective_from" type="date" class="form-input" />
          </div>
          <div>
            <label class="form-label">Effective To</label>
            <input v-model="editData.effective_to" type="date" class="form-input" />
          </div>
        </div>

        <div v-if="saveError" class="mt-4 text-sm text-red-600 bg-red-50 p-3 rounded-lg">{{ saveError }}</div>

        <div class="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-100">
          <template v-if="!editMode">
            <button v-if="dependant.status !== 'cancelled'" @click="showTerminateModal = true" class="px-4 py-2 text-sm font-medium text-red-600 bg-white border border-red-300 rounded-lg shadow-sm hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500">Terminate</button>
            <button @click="startEdit" class="btn-secondary">Edit</button>
          </template>
          <template v-else>
            <button @click="cancelEdit" class="btn-secondary">Cancel</button>
            <button @click="saveEdit" :disabled="saving" class="btn-primary">{{ saving ? 'Saving...' : 'Save' }}</button>
          </template>
        </div>
      </div>

      <!-- Authorisations Tab -->
      <div v-if="activeTab === 'auths'" class="p-0">
        <div v-if="authsLoading" class="p-8 text-center">
          <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <div v-else-if="!auths.length" class="p-12 text-center text-gray-400 text-sm">No authorisations for this dependant</div>
        <table v-else class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Auth No.</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="auth in auths" :key="auth.id" class="hover:bg-gray-50 cursor-pointer" @click="$router.push(`/authorisations/${auth.id}`)">
              <td class="px-5 py-3 text-sm font-mono text-gray-900">{{ auth.auth_number }}</td>
              <td class="px-5 py-3 text-sm text-gray-700 capitalize">{{ auth.auth_type?.replace(/_/g, ' ') }}</td>
              <td class="px-5 py-3 text-sm text-gray-700">{{ auth.requesting_provider?.trading_name || '-' }}</td>
              <td class="px-5 py-3"><span :class="`badge-${auth.status}`">{{ auth.status }}</span></td>
              <td class="px-5 py-3 text-sm text-gray-500">{{ formatDate(auth.created_at) }}</td>
              <td class="px-5 py-3 text-right">
                <button @click.stop="$router.push(`/authorisations/${auth.id}`)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Claims Tab -->
      <div v-if="activeTab === 'claims'" class="p-0">
        <div v-if="claimsLoading" class="p-8 text-center">
          <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <div v-else-if="!claims.length" class="p-12 text-center text-gray-400 text-sm">No claims for this dependant</div>
        <table v-else class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Claim No.</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
              <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Billed</th>
              <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Approved</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="claim in claims" :key="claim.id" class="hover:bg-gray-50 cursor-pointer" @click="$router.push(`/claims/${claim.id}`)">
              <td class="px-5 py-3 text-sm font-mono text-gray-900">{{ claim.claim_number }}</td>
              <td class="px-5 py-3 text-sm text-gray-700">{{ claim.provider?.trading_name || '-' }}</td>
              <td class="px-5 py-3 text-sm text-gray-900 text-right">{{ formatCents(claim.total_billed) }}</td>
              <td class="px-5 py-3 text-sm text-green-700 font-medium text-right">{{ formatCents(claim.total_approved) }}</td>
              <td class="px-5 py-3"><span :class="`badge-${claim.status}`">{{ claim.status?.replace(/_/g, ' ') }}</span></td>
              <td class="px-5 py-3 text-sm text-gray-500">{{ formatDate(claim.date_of_service_from) }}</td>
              <td class="px-5 py-3 text-right">
                <button @click.stop="$router.push(`/claims/${claim.id}`)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- CDL Tab -->
      <div v-if="activeTab === 'cdl'" class="p-0">
        <div v-if="cdlLoading" class="p-8 text-center">
          <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <div v-else-if="!cdlRegs.length" class="p-12 text-center text-gray-400 text-sm">No chronic registrations for this dependant</div>
        <table v-else class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Condition</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">ICD-10</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Applied</th>
              <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="reg in cdlRegs" :key="reg.id" class="hover:bg-gray-50 cursor-pointer" @click="$router.push(`/chronic/${reg.id}`)">
              <td class="px-5 py-3 text-sm text-gray-700">{{ reg.icd10?.cdl_condition_name?.replace(/_/g, ' ') || '-' }}</td>
              <td class="px-5 py-3 text-xs font-mono text-gray-600">{{ reg.icd10?.code || '-' }}</td>
              <td class="px-5 py-3">
                <span :class="`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cdlStatusClass(reg.status)}`">{{ reg.status }}</span>
              </td>
              <td class="px-5 py-3 text-sm text-gray-500">{{ reg.application_date }}</td>
              <td class="px-5 py-3 text-right">
                <button @click.stop="$router.push(`/chronic/${reg.id}`)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Terminate Modal -->
    <div v-if="showTerminateModal" class="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-medium text-gray-900">Terminate Dependant</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Termination Date</label>
            <input v-model="terminateData.effective_to" type="date" class="form-input" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Termination Reason</label>
            <select v-model="terminateData.termination_reason_id" class="form-input">
              <option value="">Select reason...</option>
              <option v-for="r in terminationReasons" :key="r.id" :value="r.id">{{ r.description }}</option>
            </select>
          </div>
          <div v-if="terminateError" class="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{{ terminateError }}</div>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3 bg-gray-50 rounded-b-lg">
          <button @click="showTerminateModal = false" class="btn-secondary">Cancel</button>
          <button @click="confirmTerminate" :disabled="terminating || !terminateData.termination_reason_id || !terminateData.effective_to" class="btn-primary bg-red-600 hover:bg-red-700 border-red-600 text-white">{{ terminating ? 'Terminating...' : 'Terminate' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import api, { formatDate, formatCents } from '@/utils/api'

const route = useRoute()
const memberId = computed(() => route.params.memberId)
const dependantId = computed(() => route.params.dependantId)

const loading = ref(true)
const member = ref(null)
const dependant = ref(null)
const editMode = ref(false)
const editData = ref({})
const saving = ref(false)
const saveError = ref('')
const terminationReasons = ref([])

const showTerminateModal = ref(false)
const terminateData = ref({ effective_to: '', termination_reason_id: '' })
const terminating = ref(false)
const terminateError = ref('')

const auths = ref([])
const authsLoading = ref(false)
const claims = ref([])
const claimsLoading = ref(false)
const cdlRegs = ref([])
const cdlLoading = ref(false)

const activeTab = ref('profile')

const tabs = [
  { key: 'profile', label: 'Profile' },
  { key: 'auths', label: 'Authorisations' },
  { key: 'claims', label: 'Claims' },
  { key: 'cdl', label: 'CDL Registrations' },
]

const initials = computed(() => {
  if (!dependant.value) return ''
  return `${dependant.value.first_name?.[0] || ''}${dependant.value.surname?.[0] || ''}`.toUpperCase()
})

function cdlStatusClass(status) {
  return {
    PENDING:  'bg-yellow-100 text-yellow-800',
    APPROVED: 'bg-green-100 text-green-800',
    DECLINED: 'bg-red-100 text-red-800',
    EXPIRED:  'bg-gray-100 text-gray-600',
  }[status] || 'bg-gray-100 text-gray-600'
}

function startEdit() {
  editData.value = { ...dependant.value }
  saveError.value = ''
  editMode.value = true
}

function cancelEdit() {
  editMode.value = false
  saveError.value = ''
}

async function saveEdit() {
  saving.value = true
  saveError.value = ''
  try {
    const res = await api.patch(
      `/members/${memberId.value}/dependants/${dependantId.value}`,
      editData.value
    )
    dependant.value = res.data
    editMode.value = false
  } catch (e) {
    saveError.value = e.response?.data?.detail || 'Save failed'
  } finally {
    saving.value = false
  }
}

async function confirmTerminate() {
  terminating.value = true
  terminateError.value = ''
  try {
    const res = await api.patch(
      `/members/${memberId.value}/dependants/${dependantId.value}`,
      {
        status: 'cancelled',
        effective_to: terminateData.value.effective_to,
        termination_reason_id: terminateData.value.termination_reason_id,
      }
    )
    dependant.value = res.data
    showTerminateModal.value = false
    terminateData.value = { effective_to: '', termination_reason_id: '' }
  } catch (e) {
    terminateError.value = e.response?.data?.detail || 'Termination failed'
  } finally {
    terminating.value = false
  }
}

async function loadTab(tab) {
  if (tab === 'auths' && !auths.value.length) {
    authsLoading.value = true
    try {
      const r = await api.get('/authorisations', {
        params: { member_id: memberId.value, dependant_id: dependantId.value, page_size: 50 }
      })
      auths.value = r.data.items
    } finally {
      authsLoading.value = false
    }
  }
  if (tab === 'claims' && !claims.value.length) {
    claimsLoading.value = true
    try {
      const r = await api.get('/claims', {
        params: { member_id: memberId.value, dependant_id: dependantId.value, page_size: 50 }
      })
      claims.value = r.data.items
    } finally {
      claimsLoading.value = false
    }
  }
  if (tab === 'cdl' && !cdlRegs.value.length) {
    cdlLoading.value = true
    try {
      const r = await api.get('/chronic-registrations', {
        params: { member_id: memberId.value, dependant_id: dependantId.value, page_size: 50 }
      })
      cdlRegs.value = r.data.items
    } finally {
      cdlLoading.value = false
    }
  }
}

watch(activeTab, loadTab)

onMounted(async () => {
  try {
    const [memberRes, depRes, reasonsRes] = await Promise.all([
      api.get(`/members/${memberId.value}`),
      api.get(`/members/${memberId.value}/dependants/${dependantId.value}`),
      api.get('/reference/dependant-termination-reasons')
    ])
    member.value = memberRes.data
    dependant.value = depRes.data
    terminationReasons.value = reasonsRes.data.items || []
  } finally {
    loading.value = false
  }
})
</script>
