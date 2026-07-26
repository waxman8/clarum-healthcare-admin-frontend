<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
  <div v-else-if="!canManageConsent" class="text-center py-16 text-gray-500">
    You do not have permission to manage member consent.
  </div>
  <div v-else-if="!member" class="text-center py-16 text-gray-500">Member not found.</div>
  <div v-else class="space-y-5">

    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/members" class="hover:text-primary-600">Members</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <router-link :to="`/members/${memberId}`" class="hover:text-primary-600">{{ member.first_name }} {{ member.surname }}</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <span class="text-gray-900 font-medium">Consents</span>
    </nav>

    <!-- Header card -->
    <div class="card p-6 flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <div class="h-14 w-14 rounded-full bg-primary-100 flex items-center justify-center">
          <span class="text-primary-700 text-lg font-bold">{{ initials }}</span>
        </div>
        <div>
          <h2 class="text-xl font-bold text-gray-900">{{ member.first_name }} {{ member.surname }}</h2>
          <p class="text-sm text-gray-500 font-mono">{{ member.membership_number }}</p>
        </div>
      </div>
      <AuditLogButton entity-type="member_consent" title="Consent Audit Log" />
    </div>

    <div v-if="actionError" class="rounded-md bg-red-50 p-4 text-sm text-red-700">{{ actionError }}</div>

    <!-- Consent matrix -->
    <div class="card overflow-hidden">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Purpose</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Changed</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="c in consents" :key="c.purpose">
            <td class="px-5 py-3">
              <p class="text-sm font-medium text-gray-900">{{ purposeLabel(c.purpose) }}</p>
              <p class="text-xs text-gray-500">{{ c.description }}</p>
            </td>
            <td class="px-5 py-3">
              <span v-if="c.consented === true" class="badge-active">Granted</span>
              <span v-else-if="c.consented === false" class="badge-cancelled">Withdrawn</span>
              <span v-else class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">Not recorded</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-500">
              <span v-if="c.consented === true">{{ formatDateTime(c.granted_at) }}</span>
              <span v-else-if="c.consented === false">
                {{ formatDateTime(c.withdrew_at) }}
                <span v-if="c.withdraw_reason" class="block text-xs text-gray-400 truncate max-w-xs" :title="c.withdraw_reason">Reason: {{ c.withdraw_reason }}</span>
              </span>
              <span v-else>—</span>
            </td>
            <td class="px-5 py-3 text-right space-x-2">
              <button
                v-if="c.consented !== true"
                @click="doGrant(c.purpose)"
                :disabled="actionLoading === c.purpose"
                class="text-primary-600 hover:text-primary-900 text-sm font-medium disabled:opacity-50"
              >Grant</button>
              <button
                v-if="c.consented !== false"
                @click="openWithdrawModal(c.purpose)"
                :disabled="actionLoading === c.purpose"
                class="text-red-600 hover:text-red-900 text-sm font-medium disabled:opacity-50"
              >Withdraw</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Withdraw reason modal -->
    <div v-if="showWithdrawModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-semibold text-gray-900">Withdraw Consent</h3>
          <p class="text-sm text-gray-500 mt-1">{{ purposeLabel(withdrawTarget) }}</p>
        </div>
        <div class="px-6 py-4">
          <label class="form-label">Reason for withdrawal <span class="text-red-500">*</span></label>
          <textarea v-model="withdrawReason" rows="3" class="form-input" placeholder="e.g. Member requested opt-out"></textarea>
          <p v-if="withdrawError" class="text-sm text-red-600 mt-2">{{ withdrawError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="closeWithdrawModal" class="btn-secondary">Cancel</button>
          <button @click="confirmWithdraw" :disabled="withdrawing" class="btn-primary">{{ withdrawing ? 'Withdrawing...' : 'Withdraw' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/utils/api'
import { useAuthStore } from '@/stores/auth'
import AuditLogButton from '@/components/AuditLogButton.vue'

const route = useRoute()
const authStore = useAuthStore()
const memberId = computed(() => route.params.memberId)

// POPIA consent management — only these roles may grant/withdraw member consent
const CONSENT_MANAGER_ROLES = ['call_centre_agent', 'scheme_admin', 'info_officer', 'super_admin']
const canManageConsent = computed(() => authStore.canAccess(CONSENT_MANAGER_ROLES))

const loading = ref(true)
const member = ref(null)
const consents = ref([])
const actionError = ref('')
const actionLoading = ref(null)

const showWithdrawModal = ref(false)
const withdrawTarget = ref(null)
const withdrawReason = ref('')
const withdrawError = ref('')
const withdrawing = ref(false)

const initials = computed(() => {
  if (!member.value) return ''
  return `${member.value.first_name?.[0] || ''}${member.value.surname?.[0] || ''}`.toUpperCase()
})

function purposeLabel(code) {
  return (code || '').replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString('en-ZA', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

async function loadConsents() {
  const res = await api.get(`/members/${memberId.value}/consents`)
  consents.value = res.data
}

async function doGrant(purpose) {
  actionError.value = ''
  actionLoading.value = purpose
  try {
    await api.post(`/members/${memberId.value}/consents/grant`, { purpose })
    await loadConsents()
  } catch (e) {
    actionError.value = e.response?.data?.detail || 'Failed to grant consent'
  } finally {
    actionLoading.value = null
  }
}

function openWithdrawModal(purpose) {
  withdrawTarget.value = purpose
  withdrawReason.value = ''
  withdrawError.value = ''
  showWithdrawModal.value = true
}

function closeWithdrawModal() {
  showWithdrawModal.value = false
  withdrawTarget.value = null
}

async function confirmWithdraw() {
  if (!withdrawReason.value.trim()) {
    withdrawError.value = 'A reason is required to withdraw consent.'
    return
  }
  withdrawing.value = true
  withdrawError.value = ''
  actionLoading.value = withdrawTarget.value
  try {
    await api.post(`/members/${memberId.value}/consents/withdraw`, {
      purpose: withdrawTarget.value,
      withdraw_reason: withdrawReason.value.trim(),
    })
    await loadConsents()
    closeWithdrawModal()
  } catch (e) {
    withdrawError.value = e.response?.data?.detail || 'Failed to withdraw consent'
  } finally {
    withdrawing.value = false
    actionLoading.value = null
  }
}

onMounted(async () => {
  if (!canManageConsent.value) {
    loading.value = false
    return
  }
  try {
    const [memberRes] = await Promise.all([
      api.get(`/members/${memberId.value}`),
      loadConsents(),
    ])
    member.value = memberRes.data
  } finally {
    loading.value = false
  }
})
</script>
