<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Chronic Registrations</h2>
        <p class="text-sm text-gray-500">{{ total }} registrations</p>
      </div>
      <div class="flex items-center space-x-3">
        <AuditLogButton entity-type="chronic_registration" title="Chronic Registration Audit Log" />
        <button @click="openNewRegModal" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
          New Registration
        </button>
      </div>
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
      <div v-else-if="!registrations.length" class="p-12 text-center text-gray-400 text-sm">No chronic registrations found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Condition</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">ICD-10</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Applied</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Decision</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr
            v-for="reg in registrations"
            :key="reg.id"
            class="hover:bg-gray-50 cursor-pointer"
            @click="$router.push(`/chronic/${reg.id}`)"
          >
            <td class="px-5 py-3 text-sm text-gray-900">
              <span v-if="reg.member">{{ reg.member.first_name }} {{ reg.member.surname }}</span>
              <span v-else class="text-gray-400">Member #{{ reg.member_id }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">
              {{ reg.icd10?.cdl_condition_name?.replace(/_/g, ' ') || '-' }}
            </td>
            <td class="px-5 py-3 text-xs font-mono text-gray-600">{{ reg.icd10?.code || '-' }}</td>
            <td class="px-5 py-3">
              <span :class="`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusClass(reg.status)}`">
                {{ reg.status }}
              </span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-500">{{ reg.application_date }}</td>
            <td class="px-5 py-3 text-sm text-gray-500">{{ reg.decision_date || '-' }}</td>
            <td class="px-5 py-3 text-right">
              <button @click.stop="$router.push(`/chronic/${reg.id}`)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- New Registration Modal -->
    <div v-if="showNewModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <div class="flex justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">New Chronic Registration</h3>
          <button @click="showNewModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4">
          <!-- Member search + beneficiary -->
          <MemberSearchInput
            ref="memberSearchRef"
            :show-dependant-selector="true"
            @update:member-id="newForm.member_id = $event"
            @update:dependant-id="newForm.dependant_id = $event"
          />
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">CDL Condition (ICD-10 Code ID)</label>
            <select v-model="newForm.icd10_code_id" class="form-input w-full">
              <option value="">Select condition...</option>
              <option v-for="code in cdlCodes" :key="code.id" :value="code.id">
                {{ code.cdl_condition_name?.replace(/_/g, ' ') }} ({{ code.code }})
              </option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea v-model="newForm.notes" class="form-input w-full" rows="3" placeholder="Optional notes..."></textarea>
          </div>
          <div v-if="newError" class="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{{ newError }}</div>
        </div>
        <div class="flex justify-end space-x-3 mt-6">
          <button @click="showNewModal = false" class="btn-secondary">Cancel</button>
          <button @click="submitNew" :disabled="submitting" class="btn-primary">
            {{ submitting ? 'Submitting...' : 'Submit' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '@/utils/api'
import MemberSearchInput from '@/components/MemberSearchInput.vue'
import AuditLogButton from '@/components/AuditLogButton.vue'

const registrations = ref([])
const cdlCodes = ref([])
const total = ref(0)
const loading = ref(false)
const activeFilter = ref('')
const showNewModal = ref(false)
const submitting = ref(false)
const newError = ref('')
const memberSearchRef = ref(null)
const newForm = ref({ member_id: null, dependant_id: null, icd10_code_id: '', notes: '' })

const statusFilters = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'DECLINED', label: 'Declined' },
]

function statusClass(status) {
  return {
    PENDING:  'bg-yellow-100 text-yellow-800',
    APPROVED: 'bg-green-100 text-green-800',
    DECLINED: 'bg-red-100 text-red-800',
    EXPIRED:  'bg-gray-100 text-gray-600',
  }[status] || 'bg-gray-100 text-gray-600'
}

function openNewRegModal() {
  memberSearchRef.value?.clear()
  newForm.value = { member_id: null, dependant_id: null, icd10_code_id: '', notes: '' }
  newError.value = ''
  showNewModal.value = true
}

async function load() {
  loading.value = true
  try {
    const params = { page: 1, page_size: 50 }
    if (activeFilter.value) params.status = activeFilter.value
    const res = await api.get('/chronic-registrations', { params })
    registrations.value = res.data.items
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

function setFilter(val) {
  activeFilter.value = val
  load()
}

async function submitNew() {
  newError.value = ''
  if (!newForm.value.member_id || !newForm.value.icd10_code_id) {
    newError.value = 'Member and condition are required'
    return
  }
  submitting.value = true
  try {
    await api.post('/chronic-registrations', {
      member_id: newForm.value.member_id,
      dependant_id: newForm.value.dependant_id || null,
      icd10_code_id: parseInt(newForm.value.icd10_code_id),
      notes: newForm.value.notes || null,
    })
    showNewModal.value = false
    memberSearchRef.value?.clear()
    newForm.value = { member_id: null, dependant_id: null, icd10_code_id: '', notes: '' }
    await load()
  } catch (e) {
    newError.value = e.response?.data?.detail || 'Submission failed'
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await load()
  // Load CDL ICD-10 codes for the new registration dropdown
  try {
    const res = await api.get('/schemes/icd10-codes', { params: { is_cdl: true, page_size: 50 } })
    cdlCodes.value = (res.data.items || res.data || []).filter(c => c.is_cdl)
  } catch {
    // Silently fail — dropdown will be empty but form still works with manual IDs
  }
})
</script>
