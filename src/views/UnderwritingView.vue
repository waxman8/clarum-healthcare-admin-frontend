<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Underwriting Decisions</h2>
        <p class="text-sm text-gray-500">{{ total }} decisions total</p>
      </div>
      <div class="flex items-center space-x-3">
        <AuditLogButton entity-type="underwriting_decision,enrollment_questionnaire" title="Underwriting Audit Log" />
        <button @click="$router.push('/underwriting/new')" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          New Decision
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="f in decisionFilters"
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
      <div v-else-if="!decisions.length" class="p-12 text-center text-gray-400 text-sm">No underwriting decisions found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Decision Date</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Decision</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Effective Date</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">WP End</th>
            <th class="px-5 py-3 text-center text-xs font-medium text-gray-500 uppercase">LJ Penalty</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="d in decisions" :key="d.id" class="hover:bg-gray-50">
            <td class="px-5 py-3">
              <div v-if="d.member">
                <p class="text-sm font-medium text-gray-900">{{ d.member.first_name }} {{ d.member.surname }}</p>
                <p class="text-xs text-gray-500 font-mono">{{ d.member.membership_number }}</p>
              </div>
              <span v-else class="text-sm text-gray-400">Member #{{ d.member_id }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ formatDate(d.decision_date) }}</td>
            <td class="px-5 py-3">
              <span :class="decisionBadgeClass(d.decision)">{{ d.decision.replace(/_/g, ' ') }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ formatDate(d.effective_date) }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">
              <span v-if="d.general_wp_end_date">{{ formatDate(d.general_wp_end_date) }}</span>
              <span v-else class="text-green-600 font-medium text-xs">Waived</span>
            </td>
            <td class="px-5 py-3 text-center">
              <span v-if="d.late_joiner_penalty_pct > 0" class="text-sm font-bold text-orange-600">{{ d.late_joiner_penalty_pct }}%</span>
              <span v-else class="text-xs text-gray-400">—</span>
            </td>
            <td class="px-5 py-3">
              <span :class="statusBadgeClass(d.status)">{{ d.status }}</span>
            </td>
            <td class="px-5 py-3 text-right">
              <button @click="$router.push(`/underwriting/${d.id}`)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api, { formatDate } from '@/utils/api'
import AuditLogButton from '@/components/AuditLogButton.vue'

const decisions = ref([])
const loading = ref(true)
const total = ref(0)
const activeFilter = ref('')

const decisionFilters = [
  { label: 'All', value: '' },
  { label: 'Approved', value: 'approved' },
  { label: 'Conditional', value: 'conditionally_approved' },
  { label: 'Referred', value: 'referred' },
  { label: 'Denied', value: 'denied' },
]

function decisionBadgeClass(decision) {
  const map = {
    approved: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800',
    conditionally_approved: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800',
    referred: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800',
    denied: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800',
  }
  return map[decision] || 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700'
}

function statusBadgeClass(status) {
  const map = {
    active: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800',
    superseded: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500',
    referred: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800',
    denied: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800',
  }
  return map[status] || 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700'
}

function setFilter(val) {
  activeFilter.value = val
  loadDecisions()
}

async function loadDecisions() {
  loading.value = true
  try {
    const params = { page_size: 50 }
    if (activeFilter.value) params.decision = activeFilter.value
    const r = await api.get('/underwriting/decisions', { params })
    decisions.value = r.data.items
    total.value = r.data.total
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

onMounted(loadDecisions)
</script>
