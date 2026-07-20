<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Disputes</h2>
        <p class="text-sm text-gray-500">{{ total }} disputes</p>
      </div>
      <div class="flex items-center space-x-3">
        <AuditLogButton entity-type="dispute" title="Dispute Audit Log" />
        <button @click="openNewDisputeModal" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
          New Dispute
        </button>
      </div>
    </div>

    <!-- Overdue banner -->
    <div v-if="overdueCount > 0" class="flex items-center space-x-3 p-4 bg-red-50 border border-red-200 rounded-lg">
      <svg class="h-5 w-5 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      <p class="text-sm font-medium text-red-700">
        {{ overdueCount }} dispute{{ overdueCount > 1 ? 's' : '' }} past the 30-day admin response deadline
      </p>
      <button @click="showOverdueOnly = !showOverdueOnly; load()" class="ml-auto text-sm text-red-700 underline hover:no-underline">
        {{ showOverdueOnly ? 'Show all' : 'Show overdue only' }}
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
      <div v-else-if="!disputes.length" class="p-12 text-center text-gray-400 text-sm">No disputes found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dispute No.</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Admin Deadline</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Days Left</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="d in disputes" :key="d.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-mono text-gray-900">{{ d.dispute_number }}</td>
            <td class="px-5 py-3 text-sm text-gray-900">
              <span v-if="d.member">{{ d.member.first_name }} {{ d.member.surname }}</span>
              <span v-else class="text-gray-400">Member #{{ d.member_id }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ d.dispute_type.replace(/_/g, ' ') }}</td>
            <td class="px-5 py-3">
              <span :class="`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusClass(d.status)}`">
                {{ d.status.replace(/_/g, ' ') }}
              </span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ d.admin_deadline }}</td>
            <td class="px-5 py-3">
              <span :class="[
                'text-sm font-medium',
                daysLeft(d.admin_deadline) < 0 ? 'text-red-700' :
                daysLeft(d.admin_deadline) <= 5 ? 'text-orange-600' : 'text-gray-700'
              ]">
                {{ daysLeft(d.admin_deadline) < 0 ? `${Math.abs(daysLeft(d.admin_deadline))}d overdue` : `${daysLeft(d.admin_deadline)}d` }}
              </span>
            </td>
            <td class="px-5 py-3 text-right space-x-2">
              <button
                v-if="canResolve && ['OPEN','UNDER_REVIEW'].includes(d.status)"
                @click="openResolveModal(d)"
                class="text-primary-600 hover:text-primary-900 text-sm font-medium"
              >Resolve</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- New Dispute Modal -->
    <div v-if="showNewModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <div class="flex justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">New Dispute</h3>
          <button @click="showNewModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4">
          <!-- Member search -->
          <MemberSearchInput
            ref="memberSearchRef"
            @update:member-id="newForm.member_id = $event"
          />
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Dispute Type</label>
            <select v-model="newForm.dispute_type" class="form-input w-full">
              <option value="CLAIM_REJECTION">Claim Rejection</option>
              <option value="BENEFIT_LIMIT">Benefit Limit</option>
              <option value="AUTHORISATION">Authorisation</option>
              <option value="CONTRIBUTION">Contribution</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea v-model="newForm.description" class="form-input w-full" rows="4" placeholder="Describe the dispute..."></textarea>
          </div>
          <div v-if="newError" class="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{{ newError }}</div>
        </div>
        <div class="flex justify-end space-x-3 mt-6">
          <button @click="showNewModal = false" class="btn-secondary">Cancel</button>
          <button @click="submitNew" :disabled="submitting" class="btn-primary">{{ submitting ? 'Submitting...' : 'Submit' }}</button>
        </div>
      </div>
    </div>

    <!-- Resolve Modal -->
    <div v-if="resolveModal.show" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <div class="flex justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">Resolve Dispute</h3>
          <button @click="resolveModal.show = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4">
          <p class="text-sm text-gray-600">Dispute: <span class="font-mono font-medium">{{ resolveModal.dispute?.dispute_number }}</span></p>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Outcome</label>
            <select v-model="resolveModal.status" class="form-input w-full">
              <option value="UPHELD">Upheld — member's favour</option>
              <option value="DISMISSED">Dismissed — scheme's favour</option>
              <option value="ESCALATED_TO_CMS">Escalate to CMS</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Resolution notes</label>
            <textarea v-model="resolveModal.resolution" class="form-input w-full" rows="4"></textarea>
          </div>
          <div v-if="resolveModal.status === 'ESCALATED_TO_CMS'">
            <label class="block text-sm font-medium text-gray-700 mb-1">CMS Reference Number</label>
            <input v-model="resolveModal.cms_reference" class="form-input w-full" placeholder="CMS-XXXXX" />
          </div>
          <div v-if="resolveModal.error" class="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{{ resolveModal.error }}</div>
        </div>
        <div class="flex justify-end space-x-3 mt-6">
          <button @click="resolveModal.show = false" class="btn-secondary">Cancel</button>
          <button @click="submitResolve" :disabled="resolveModal.resolving" class="btn-primary">{{ resolveModal.resolving ? 'Saving...' : 'Confirm Resolution' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import api from '@/utils/api'
import MemberSearchInput from '@/components/MemberSearchInput.vue'
import AuditLogButton from '@/components/AuditLogButton.vue'

const authStore = useAuthStore()
const disputes = ref([])
const total = ref(0)
const overdueCount = ref(0)
const loading = ref(false)
const activeFilter = ref('')
const showOverdueOnly = ref(false)
const showNewModal = ref(false)
const submitting = ref(false)
const newError = ref('')
const memberSearchRef = ref(null)
const newForm = ref({ member_id: null, dispute_type: 'CLAIM_REJECTION', description: '' })
const resolveModal = ref({ show: false, dispute: null, status: 'UPHELD', resolution: '', cms_reference: '', error: '', resolving: false })

const canResolve = computed(() => ['super_admin', 'scheme_admin'].includes(authStore.user?.role))

const statusFilters = [
  { value: '', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'UPHELD', label: 'Upheld' },
  { value: 'DISMISSED', label: 'Dismissed' },
]

function statusClass(status) {
  return {
    OPEN:            'bg-yellow-100 text-yellow-800',
    UNDER_REVIEW:    'bg-blue-100 text-blue-800',
    UPHELD:          'bg-green-100 text-green-800',
    DISMISSED:       'bg-gray-100 text-gray-600',
    ESCALATED_TO_CMS:'bg-purple-100 text-purple-800',
  }[status] || 'bg-gray-100 text-gray-600'
}

function daysLeft(deadline) {
  const d = new Date(deadline)
  const today = new Date()
  return Math.round((d - today) / (1000 * 60 * 60 * 24))
}

function openNewDisputeModal() {
  memberSearchRef.value?.clear()
  newForm.value = { member_id: null, dispute_type: 'CLAIM_REJECTION', description: '' }
  newError.value = ''
  showNewModal.value = true
}

async function load() {
  loading.value = true
  try {
    const params = { page: 1, page_size: 50 }
    if (activeFilter.value) params.status = activeFilter.value
    if (showOverdueOnly.value) params.is_overdue = true
    const res = await api.get('/disputes', { params })
    disputes.value = res.data.items
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

async function loadOverdueCount() {
  try {
    const res = await api.get('/disputes', { params: { is_overdue: true, page_size: 1 } })
    overdueCount.value = res.data.total
  } catch { /* ignore */ }
}

function setFilter(val) {
  activeFilter.value = val
  showOverdueOnly.value = false
  load()
}

async function submitNew() {
  newError.value = ''
  if (!newForm.value.member_id || !newForm.value.description) {
    newError.value = 'Member and description are required'
    return
  }
  submitting.value = true
  try {
    await api.post('/disputes', {
      member_id: newForm.value.member_id,
      dispute_type: newForm.value.dispute_type,
      description: newForm.value.description,
    })
    showNewModal.value = false
    memberSearchRef.value?.clear()
    newForm.value = { member_id: null, dispute_type: 'CLAIM_REJECTION', description: '' }
    await Promise.all([load(), loadOverdueCount()])
  } catch (e) {
    newError.value = e.response?.data?.detail || 'Submission failed'
  } finally {
    submitting.value = false
  }
}

function openResolveModal(dispute) {
  resolveModal.value = { show: true, dispute, status: 'UPHELD', resolution: '', cms_reference: '', error: '', resolving: false }
}

async function submitResolve() {
  resolveModal.value.error = ''
  if (!resolveModal.value.resolution) {
    resolveModal.value.error = 'Resolution notes are required'
    return
  }
  resolveModal.value.resolving = true
  try {
    const payload = {
      status: resolveModal.value.status,
      resolution: resolveModal.value.resolution,
      cms_reference: resolveModal.value.cms_reference || null,
    }
    await api.patch(`/disputes/${resolveModal.value.dispute.id}`, payload)
    resolveModal.value.show = false
    await load()
  } catch (e) {
    resolveModal.value.error = e.response?.data?.detail || 'Resolution failed'
  } finally {
    resolveModal.value.resolving = false
  }
}

onMounted(async () => {
  await Promise.all([load(), loadOverdueCount()])
})
</script>
