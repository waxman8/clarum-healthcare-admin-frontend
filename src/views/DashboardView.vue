<template>
  <div class="space-y-6">
    <!-- KPI Cards — each card loads independently -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <DashboardKpiCard
        v-for="kpi in kpiDefs"
        :key="kpi.label"
        :label="kpi.label"
        :icon="kpi.icon"
        :bg="kpi.bg"
        :color="kpi.color"
        :fetcher="kpi.fetcher"
        :formatter="kpi.formatter"
        :to="kpi.to"
      />
    </div>

    <!-- Charts Row -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Line chart - Claims trend -->
      <div class="lg:col-span-2 card p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-4">Claims Received vs Approved (Last 6 Months)</h3>
        <div v-if="chartsLoading" class="h-56 bg-gray-100 rounded animate-pulse"></div>
        <div v-else-if="chartsError" class="h-56 flex flex-col items-center justify-center gap-2">
          <p class="text-sm text-red-600">Could not load</p>
          <button type="button" class="text-sm font-medium text-primary-600 hover:text-primary-800 underline" @click="loadCharts">
            Retry
          </button>
        </div>
        <div v-else-if="claimsChartData" class="relative h-56">
          <Line :data="claimsChartData" :options="lineOptions" />
        </div>
      </div>

      <!-- Pie chart - Claims by status -->
      <div class="card p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-4">Claims by Status</h3>
        <div v-if="chartsLoading" class="h-56 bg-gray-100 rounded animate-pulse"></div>
        <div v-else-if="chartsError" class="h-56 flex flex-col items-center justify-center gap-2">
          <p class="text-sm text-red-600">Could not load</p>
          <button type="button" class="text-sm font-medium text-primary-600 hover:text-primary-800 underline" @click="loadCharts">
            Retry
          </button>
        </div>
        <div v-else-if="statusChartData" class="relative h-56">
          <Doughnut :data="statusChartData" :options="doughnutOptions" />
        </div>
      </div>
    </div>

    <!-- Recent Claims + Pending Auths -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Recent Claims -->
      <div class="card">
        <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 class="text-base font-semibold text-gray-900">Recent Claims</h3>
          <router-link to="/claims" class="text-sm text-primary-600 hover:text-primary-800 font-medium">View all</router-link>
        </div>
        <div v-if="chartsLoading" class="p-6 space-y-3">
          <div v-for="i in 5" :key="i" class="h-10 bg-gray-100 rounded animate-pulse"></div>
        </div>
        <div v-else-if="chartsError" class="p-8 text-center">
          <p class="text-sm text-red-600">Could not load</p>
          <button type="button" class="mt-2 text-sm font-medium text-primary-600 hover:text-primary-800 underline" @click="loadCharts">
            Retry
          </button>
        </div>
        <div v-else-if="!stats?.recent_claims?.length" class="p-8 text-center text-gray-400 text-sm">
          No recent claims
        </div>
        <ul v-else class="divide-y divide-gray-100">
          <li v-for="claim in stats.recent_claims" :key="claim.id" class="px-6 py-3 flex items-center justify-between hover:bg-gray-50">
            <div>
              <p class="text-sm font-medium text-gray-900">{{ claim.claim_number }}</p>
              <p class="text-xs text-gray-500">{{ formatDate(claim.date_received) }}</p>
            </div>
            <div class="text-right">
              <p class="text-sm font-semibold text-gray-900">{{ formatCents(claim.total_billed) }}</p>
              <span :class="`badge-${claim.status}`">{{ claim.status }}</span>
            </div>
          </li>
        </ul>
      </div>

      <!-- Pending Authorisations -->
      <div class="card">
        <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 class="text-base font-semibold text-gray-900">Pending Authorisations</h3>
          <router-link to="/authorisations" class="text-sm text-primary-600 hover:text-primary-800 font-medium">View all</router-link>
        </div>
        <div v-if="chartsLoading" class="p-6 space-y-3">
          <div v-for="i in 5" :key="i" class="h-10 bg-gray-100 rounded animate-pulse"></div>
        </div>
        <div v-else-if="chartsError" class="p-8 text-center">
          <p class="text-sm text-red-600">Could not load</p>
          <button type="button" class="mt-2 text-sm font-medium text-primary-600 hover:text-primary-800 underline" @click="loadCharts">
            Retry
          </button>
        </div>
        <div v-else-if="!stats?.pending_authorisations?.length" class="p-8 text-center text-gray-400 text-sm">
          No pending authorisations
        </div>
        <ul v-else class="divide-y divide-gray-100">
          <li v-for="auth in stats.pending_authorisations" :key="auth.id" class="px-6 py-3 flex items-center justify-between hover:bg-gray-50">
            <div>
              <p class="text-sm font-medium text-gray-900">{{ auth.auth_number }}</p>
              <p class="text-xs text-gray-500 capitalize">{{ auth.auth_type.replace(/_/g, ' ') }}</p>
            </div>
            <div class="text-right">
              <span class="badge-pending">pending</span>
              <p class="text-xs text-gray-400 mt-1">{{ formatDate(auth.created_at) }}</p>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Line, Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, ArcElement, Filler
} from 'chart.js'
import api, { formatCents, formatDate } from '@/utils/api'
import DashboardKpiCard from '@/components/DashboardKpiCard.vue'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement, Filler)

const stats = ref(null)
const chartsLoading = ref(true)
const chartsError = ref(false)

// Icon components
const MembersIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>` }
const ActiveIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>` }
const ClaimsIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" /></svg>` }
const MoneyIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>` }
const AuthIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>` }
const RateIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>` }

function formatCount(v) {
  return (v == null ? 0 : Number(v)).toLocaleString()
}

function formatRate(v) {
  return `${v == null ? 0 : v}%`
}

/**
 * Shared dashboard/stats promise for KPI fields that have no dedicated list total.
 * Cards still mount/load independently; list-backed cards never wait on this call.
 */
let statsPromise = null
function getDashboardStats() {
  if (!statsPromise) {
    statsPromise = api.get('/dashboard/stats').then((r) => r.data).catch((err) => {
      statsPromise = null
      throw err
    })
  }
  return statsPromise
}

/** Independent fetchers — one slow/failing call must not block the rest. */
async function fetchMemberTotal() {
  const r = await api.get('/members', { params: { page: 1, page_size: 1 } })
  return r.data.total
}

async function fetchActiveMembers() {
  const r = await api.get('/members', { params: { page: 1, page_size: 1, status: 'active' } })
  return r.data.total
}

async function fetchClaimsThisMonth() {
  const data = await getDashboardStats()
  return data.total_claims_month
}

async function fetchPaidThisMonth() {
  const data = await getDashboardStats()
  return data.total_paid_month
}

async function fetchOpenAuthorisations() {
  const r = await api.get('/authorisations', { params: { page: 1, page_size: 1, status: 'pending' } })
  return r.data.total
}

async function fetchPendingClaims() {
  const data = await getDashboardStats()
  return data.pending_claims
}

async function fetchApprovalRate() {
  const data = await getDashboardStats()
  return data.claims_approval_rate
}

const kpiDefs = [
  {
    label: 'Total Members',
    icon: MembersIcon,
    bg: 'bg-blue-50',
    color: 'text-blue-600',
    fetcher: fetchMemberTotal,
    formatter: formatCount,
    to: { path: '/members' },
  },
  {
    label: 'Active Members',
    icon: ActiveIcon,
    bg: 'bg-green-50',
    color: 'text-green-600',
    fetcher: fetchActiveMembers,
    formatter: formatCount,
    to: { path: '/members', query: { status: 'active' } },
  },
  {
    label: 'Claims This Month',
    icon: ClaimsIcon,
    bg: 'bg-purple-50',
    color: 'text-purple-600',
    fetcher: fetchClaimsThisMonth,
    formatter: formatCount,
    to: { path: '/claims' },
  },
  {
    label: 'Paid This Month',
    icon: MoneyIcon,
    bg: 'bg-indigo-50',
    color: 'text-indigo-600',
    fetcher: fetchPaidThisMonth,
    formatter: formatCents,
    to: { path: '/claims', query: { status: 'paid' } },
  },
  {
    label: 'Open Authorisations',
    icon: AuthIcon,
    bg: 'bg-yellow-50',
    color: 'text-yellow-600',
    fetcher: fetchOpenAuthorisations,
    formatter: formatCount,
    to: { path: '/authorisations', query: { status: 'pending' } },
  },
  {
    label: 'Pending Claims',
    icon: ClaimsIcon,
    bg: 'bg-orange-50',
    color: 'text-orange-600',
    fetcher: fetchPendingClaims,
    formatter: formatCount,
    // Closest single-status filter for open/pending work queue
    to: { path: '/claims', query: { status: 'received' } },
  },
  {
    label: 'Approval Rate',
    icon: RateIcon,
    bg: 'bg-teal-50',
    color: 'text-teal-600',
    fetcher: fetchApprovalRate,
    formatter: formatRate,
    to: { path: '/claims' },
  },
]

const STATUS_COLORS = {
  approved: '#16a34a',
  partial: '#d97706',
  rejected: '#dc2626',
  paid: '#2563eb',
  received: '#7c3aed',
  in_adjudication: '#4f46e5',
}

const claimsChartData = computed(() => {
  if (!stats.value?.monthly_claims) return null
  const months = stats.value.monthly_claims
  return {
    labels: months.map(m => m.month_label),
    datasets: [
      {
        label: 'Received',
        data: months.map(m => m.received),
        borderColor: '#1e40af',
        backgroundColor: 'rgba(30, 64, 175, 0.1)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Approved',
        data: months.map(m => m.approved),
        borderColor: '#16a34a',
        backgroundColor: 'rgba(22, 163, 74, 0.1)',
        fill: true,
        tension: 0.4,
      },
    ],
  }
})

const statusChartData = computed(() => {
  if (!stats.value?.claims_by_status) return null
  const items = stats.value.claims_by_status
  return {
    labels: items.map(i => i.status),
    datasets: [{
      data: items.map(i => i.count),
      backgroundColor: items.map(i => STATUS_COLORS[i.status] || '#9ca3af'),
    }],
  }
})

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' } },
  scales: {
    y: { beginAtZero: true, ticks: { stepSize: 1 } }
  },
}

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' } },
}

async function loadCharts() {
  chartsLoading.value = true
  chartsError.value = false
  try {
    // Force a fresh fetch on explicit retry
    statsPromise = null
    stats.value = await getDashboardStats()
  } catch {
    chartsError.value = true
  } finally {
    chartsLoading.value = false
  }
}

onMounted(loadCharts)
</script>
