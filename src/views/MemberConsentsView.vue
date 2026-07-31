<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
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

    <!-- Header -->
    <div class="card p-6">
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-4">
          <div class="h-14 w-14 rounded-full bg-indigo-100 flex items-center justify-center">
            <span class="text-indigo-700 text-lg font-bold">{{ initials }}</span>
          </div>
          <div>
            <h2 class="text-xl font-bold text-gray-900">{{ member.first_name }} {{ member.surname }}</h2>
            <p class="text-sm text-gray-500 font-mono">{{ member.membership_number }}</p>
          </div>
        </div>
        <button @click="showAuditLog = true" class="btn-primary text-sm flex items-center gap-2">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          View Audits
        </button>
      </div>
    </div>

    <!-- Consents table -->
    <div class="card overflow-hidden">
      <div v-if="loadingConsents" class="text-center py-8 text-gray-400 text-sm">Loading consents...</div>
      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Purpose</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Changed</th>
              <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <template v-for="item in consents" :key="item.purpose.code">
              <tr class="hover:bg-gray-50">
                <td class="px-5 py-3">
                  <p class="text-sm font-semibold text-gray-900">{{ formatPurposeTitle(item.purpose.code) }}</p>
                  <p class="text-xs text-gray-500">{{ item.purpose.description }}</p>
                </td>
                <td class="px-5 py-3">
                  <span :class="statusBadgeClass(item.current)">{{ statusLabel(item.current) }}</span>
                </td>
                <td class="px-5 py-3 text-sm text-gray-500">
                  <span>{{ formatTimestamp(lastUpdatedAt(item.current)) }}</span>
                  <p v-if="item.current && !item.current.consented && item.current.withdraw_reason" class="text-xs text-gray-400 italic mt-0.5">
                    Reason: {{ item.current.withdraw_reason }}
                  </p>
                </td>
                <td class="px-5 py-3 text-right whitespace-nowrap">
                  <div v-if="canRecordConsent" class="flex items-center justify-end gap-3">
                    <button
                      v-if="showGrant(item.current)"
                      @click="grant(item.purpose.code)"
                      :disabled="actingPurpose === item.purpose.code"
                      class="text-primary-600 hover:underline text-sm font-medium"
                    >Grant</button>
                    <button
                      v-if="showWithdraw(item.current)"
                      @click="startWithdraw(item.purpose.code)"
                      :disabled="actingPurpose === item.purpose.code"
                      class="text-red-600 hover:underline text-sm font-medium"
                    >Withdraw</button>
                  </div>
                </td>
              </tr>
              <tr v-if="withdrawingPurpose === item.purpose.code">
                <td colspan="4" class="px-5 py-3 bg-red-50">
                  <div class="flex items-start gap-3">
                    <input
                      v-model="withdrawReason"
                      type="text"
                      class="form-input flex-1"
                      placeholder="Reason for withdrawing consent (required)..."
                    />
                    <button
                      @click="confirmWithdraw(item.purpose.code)"
                      :disabled="!withdrawReason.trim() || actingPurpose === item.purpose.code"
                      class="btn-primary text-sm"
                    >Confirm Withdraw</button>
                    <button @click="cancelWithdraw" class="btn-secondary text-sm">Cancel</button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <p v-if="error" class="text-sm text-red-600 px-5 py-3">{{ error }}</p>
      <p v-else-if="!canRecordConsent" class="text-sm text-gray-500 px-5 py-3">Only Super Admin, Scheme Admin, Call Centre and Information Officer roles can record consent.</p>
    </div>

    <ConsentAuditLogModal
      v-if="showAuditLog"
      :member-id="memberId"
      :member-name="`${member.first_name} ${member.surname}`"
      @close="showAuditLog = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/utils/api'
import { useAuthStore } from '@/stores/auth'
import ConsentAuditLogModal from '@/components/ConsentAuditLogModal.vue'

const route = useRoute()
const authStore = useAuthStore()
const memberId = route.params.id

const member = ref(null)
const loading = ref(true)
const consents = ref([])
const loadingConsents = ref(false)
const error = ref('')
const actingPurpose = ref(null)
const withdrawingPurpose = ref(null)
const withdrawReason = ref('')
const showAuditLog = ref(false)

const initials = computed(() => {
  if (!member.value) return ''
  return `${member.value.first_name[0]}${member.value.surname[0]}`.toUpperCase()
})

const canRecordConsent = computed(() => {
  return ['super_admin', 'scheme_admin', 'call_centre_agent', 'information_officer'].includes(authStore.user?.role)
})

function formatPurposeTitle(code) {
  return code.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function isGranted(current) {
  return !!current && current.consented === true
}

function showGrant(current) {
  return !isGranted(current)
}

function showWithdraw(current) {
  return !current || isGranted(current)
}

function statusLabel(current) {
  if (!current) return 'Not recorded'
  return current.consented ? 'Granted' : 'Withdrawn'
}

function statusBadgeClass(current) {
  const base = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium'
  if (!current) return `${base} bg-gray-100 text-gray-500`
  return current.consented ? `${base} bg-green-100 text-green-800` : `${base} bg-red-100 text-red-800`
}

function lastUpdatedAt(current) {
  if (!current) return null
  return current.consented ? current.granted_at : current.withdrew_at
}

function formatTimestamp(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })
}

function startWithdraw(purposeCode) {
  withdrawingPurpose.value = purposeCode
  withdrawReason.value = ''
}

function cancelWithdraw() {
  withdrawingPurpose.value = null
  withdrawReason.value = ''
}

async function grant(purposeCode) {
  actingPurpose.value = purposeCode
  error.value = ''
  try {
    const response = await api.post(`/members/${memberId}/consents`, {
      purpose: purposeCode,
      consented: true,
    })
    consents.value = response.data.consents
  } catch (e) {
    error.value = e.response?.data?.detail || 'Failed to record consent'
  } finally {
    actingPurpose.value = null
  }
}

async function confirmWithdraw(purposeCode) {
  actingPurpose.value = purposeCode
  error.value = ''
  try {
    const response = await api.post(`/members/${memberId}/consents`, {
      purpose: purposeCode,
      consented: false,
      reason: withdrawReason.value.trim(),
    })
    consents.value = response.data.consents
    withdrawingPurpose.value = null
    withdrawReason.value = ''
  } catch (e) {
    error.value = e.response?.data?.detail || 'Failed to withdraw consent'
  } finally {
    actingPurpose.value = null
  }
}

async function loadConsents() {
  loadingConsents.value = true
  error.value = ''
  try {
    const response = await api.get(`/members/${memberId}/consents`)
    consents.value = response.data.consents
  } catch (e) {
    error.value = e.response?.data?.detail || 'Failed to load consents'
  } finally {
    loadingConsents.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const res = await api.get(`/members/${memberId}`)
    member.value = res.data
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
  await loadConsents()
})
</script>
