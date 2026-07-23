<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Dispute Register</h2>
        <p class="text-sm text-gray-500">{{ total }} disputes</p>
      </div>
    </div>

    <div class="flex flex-wrap gap-2">
      <button
        v-for="filter in statusFilters"
        :key="filter.value"
        @click="setFilter(filter.value)"
        :class="[
          'px-4 py-1.5 rounded-full text-sm font-medium border transition-colors',
          activeFilter === filter.value
            ? 'bg-primary-800 text-white border-primary-800'
            : 'bg-white text-gray-600 border-gray-300 hover:border-primary-400'
        ]"
      >
        {{ filter.label }}
      </button>
    </div>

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
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">SLA Deadline</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">SLA Countdown</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="dispute in disputes" :key="dispute.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-mono text-gray-900">{{ dispute.dispute_number || `#${dispute.id}` }}</td>
            <td class="px-5 py-3 text-sm text-gray-900">
              <span v-if="dispute.member">{{ dispute.member.first_name }} {{ dispute.member.surname }}</span>
              <span v-else class="text-gray-400">Member #{{ dispute.member_id || '-' }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ humanize(dispute.dispute_type) }}</td>
            <td class="px-5 py-3">
              <span :class="statusClass(dispute._statusNorm)">{{ humanize(dispute._statusNorm) }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ formatDate(dispute._deadline) }}</td>
            <td class="px-5 py-3">
              <span :class="slaClass(dispute._deadline)">
                {{ slaCountdown(dispute._deadline) }}
              </span>
            </td>
            <td class="px-5 py-3 text-right">
              <button @click="viewDispute(dispute.id)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api, { formatDate } from '@/utils/api'

const router = useRouter()
const disputes = ref([])
const total = ref(0)
const loading = ref(false)
const activeFilter = ref('')

const statusFilters = [
  { value: '', label: 'All' },
  { value: 'NEW', label: 'New' },
  { value: 'INVESTIGATING', label: 'Investigating' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'REJECTED', label: 'Rejected' },
]

function humanize(value) {
  if (!value) return '-'
  return String(value).replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase())
}

function normalizeStatus(status) {
  const raw = String(status || '').trim().toUpperCase()
  const legacyToCurrent = {
    OPEN: 'NEW',
    UNDER_REVIEW: 'INVESTIGATING',
    UPHELD: 'RESOLVED',
    DISMISSED: 'REJECTED',
    ESCALATED_TO_CMS: 'REJECTED',
  }
  return legacyToCurrent[raw] || raw
}

function withCompatibility(dispute) {
  const normalized = normalizeStatus(dispute.status)
  const deadline = dispute.sla_deadline || dispute.admin_deadline || null
  return { ...dispute, _statusNorm: normalized, _deadline: deadline }
}

function statusClass(status) {
  const classes = {
    NEW: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800',
    INVESTIGATING: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800',
    RESOLVED: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800',
    REJECTED: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800',
  }
  return classes[status] || 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700'
}

function daysUntil(isoDate) {
  if (!isoDate) return null
  const now = new Date()
  const deadline = new Date(isoDate)
  return Math.floor((deadline - now) / (1000 * 60 * 60 * 24))
}

function slaCountdown(isoDate) {
  const days = daysUntil(isoDate)
  if (days === null) return '-'
  if (days < 0) return `${Math.abs(days)}d overdue`
  return `${days}d left`
}

function slaClass(isoDate) {
  const days = daysUntil(isoDate)
  if (days === null) return 'text-sm text-gray-500'
  if (days < 0) return 'text-sm font-semibold text-red-700'
  if (days <= 5) return 'text-sm font-medium text-orange-600'
  return 'text-sm text-gray-700'
}

async function loadDisputes() {
  loading.value = true
  try {
    const params = { page: 1, page_size: 50 }
    const response = await api.get('/disputes', { params })
    const items = Array.isArray(response.data) ? response.data : (response.data.items || [])
    const mapped = items.map(withCompatibility)
    disputes.value = activeFilter.value
      ? mapped.filter((item) => item._statusNorm === activeFilter.value)
      : mapped
    total.value = Array.isArray(response.data) ? disputes.value.length : (response.data.total || disputes.value.length)
  } finally {
    loading.value = false
  }
}

function setFilter(value) {
  activeFilter.value = value
  loadDisputes()
}

function viewDispute(id) {
  router.push(`/disputes/${id}`)
}

onMounted(loadDisputes)
</script>
