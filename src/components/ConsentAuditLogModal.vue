<template>
  <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div
      class="bg-white rounded-xl shadow-2xl flex flex-col"
      style="width: 900px; height: 560px; min-width: 480px; min-height: 320px; max-width: 95vw; max-height: 90vh; resize: both; overflow: auto;"
    >
      <div class="flex items-center justify-between px-6 pt-6 pb-4 flex-shrink-0">
        <h3 class="text-lg font-semibold text-gray-900">Consent Audit Log</h3>
        <button @click="$emit('close')" class="text-gray-400 hover:text-gray-600">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="px-6 pb-4 flex-shrink-0">
        <div class="relative">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            v-model="search"
            type="text"
            placeholder="Search item, action, user, or details..."
            class="form-input pl-9 w-full"
          />
        </div>
      </div>

      <div class="flex-1 overflow-y-auto px-6 pb-6">
        <div v-if="loading" class="text-center py-8 text-gray-400 text-sm">Loading audit log...</div>
        <div v-else-if="error" class="text-sm text-red-600">{{ error }}</div>
        <div v-else-if="!filteredEntries.length" class="text-center py-8 text-gray-400 text-sm">No audit entries found.</div>
        <table v-else class="min-w-full divide-y divide-gray-200 text-sm">
          <thead class="bg-gray-50 sticky top-0">
            <tr>
              <th class="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">When</th>
              <th class="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
              <th class="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
              <th class="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">By</th>
              <th class="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="entry in filteredEntries" :key="entry.id" class="hover:bg-gray-50">
              <td class="px-3 py-2 text-gray-500 whitespace-nowrap">{{ formatTimestamp(entry.timestamp) }}</td>
              <td class="px-3 py-2 text-gray-900 font-medium whitespace-nowrap">{{ memberName }} — {{ purposeOf(entry) }}</td>
              <td class="px-3 py-2">
                <span :class="actionBadgeClass(entry.action)">{{ entry.action }}</span>
              </td>
              <td class="px-3 py-2 text-gray-700 whitespace-nowrap">{{ roleLabel(entry.user_role) }}</td>
              <td class="px-3 py-2 text-gray-500 font-mono text-xs">new: {{ entry.new_value }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '@/utils/api'

const props = defineProps({
  memberId: { type: [String, Number], required: true },
  memberName: { type: String, required: true },
})

defineEmits(['close'])

const entries = ref([])
const loading = ref(false)
const error = ref('')
const search = ref('')

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  scheme_admin: 'Scheme Admin',
  claims_processor: 'Claims Processor',
  authorisation_officer: 'Auth Officer',
  finance_officer: 'Finance Officer',
  call_centre_agent: 'Call Centre Agent',
  information_officer: 'Information Officer',
}

function roleLabel(role) {
  return ROLE_LABELS[role] || role || '—'
}

function purposeOf(entry) {
  try {
    return JSON.parse(entry.new_value)?.purpose || '—'
  } catch {
    return '—'
  }
}

function actionBadgeClass(action) {
  const base = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium'
  return action === 'grant' ? `${base} bg-green-100 text-green-800` : `${base} bg-red-100 text-red-800`
}

function formatTimestamp(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })
}

const filteredEntries = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return entries.value
  return entries.value.filter((entry) => {
    const haystack = [
      props.memberName,
      purposeOf(entry),
      entry.action,
      roleLabel(entry.user_role),
      entry.reason,
      entry.old_value,
      entry.new_value,
    ].filter(Boolean).join(' ').toLowerCase()
    return haystack.includes(q)
  })
})

async function loadAuditLog() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get(`/members/${props.memberId}/consents/audit-log`)
    entries.value = response.data
  } catch (e) {
    error.value = e.response?.data?.detail || 'Failed to load audit log'
  } finally {
    loading.value = false
  }
}

onMounted(loadAuditLog)
</script>
