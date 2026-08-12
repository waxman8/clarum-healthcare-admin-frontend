<template>
  <div class="space-y-5">
    <div>
      <h2 class="text-lg font-semibold text-gray-900">Reports</h2>
      <p class="text-sm text-gray-500">Generate and view healthcare reports</p>
    </div>

    <div v-if="!activeReport" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        v-for="report in reports"
        :key="report.id"
        @click="openReport(report)"
        class="card p-6 cursor-pointer hover:shadow-md hover:border-primary-200 border border-transparent transition-all"
      >
        <div :class="`h-12 w-12 rounded-lg ${report.bg} flex items-center justify-center mb-4`">
          <component :is="report.icon" :class="`h-6 w-6 ${report.color}`" />
        </div>
        <h3 class="text-sm font-semibold text-gray-900">{{ report.name }}</h3>
        <p class="text-xs text-gray-500 mt-1">{{ report.description }}</p>
      </div>
    </div>

    <!-- Report View -->
    <div v-if="activeReport" class="space-y-4">
      <div class="flex items-center space-x-3">
        <button @click="activeReport = null" class="btn-secondary text-sm">
          <svg class="-ml-1 mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back
        </button>
        <h3 class="text-base font-semibold text-gray-900">{{ activeReport.name }}</h3>
        <select v-model="period" class="form-input w-48 ml-auto">
          <option value="month">This Month</option>
          <option value="quarter">This Quarter</option>
          <option value="ytd">Year to Date</option>
        </select>
      </div>

      <div class="card p-6">
        <div v-if="reportLoading" class="h-80 flex items-center justify-center">
          <svg class="animate-spin h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <div v-else>
          <div v-if="chartData" class="relative h-80">
            <Bar :data="chartData" :options="chartOptions" />
          </div>
          <div v-if="summaryData.length" class="mt-6 border-t pt-4">
            <h4 class="text-sm font-semibold text-gray-700 mb-3">Summary</h4>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div v-for="s in summaryData" :key="s.label" class="text-center p-3 bg-gray-50 rounded-lg">
                <p class="text-xl font-bold text-gray-900">{{ s.value }}</p>
                <p class="text-xs text-gray-500 mt-1">{{ s.label }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js'
import api, { formatCents } from '@/utils/api'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

const activeReport = ref(null)
const period = ref('month')
const reportLoading = ref(false)
const chartData = ref(null)
const summaryData = ref([])

const ClaimsIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" /></svg>` }
const MembersIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>` }
const BenefitIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>` }
const ProviderIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>` }
const PmbIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>` }
const ChronicIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>` }
const ExhaustIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>` }

const reports = [
  { id: 'claims', name: 'Claims Experience', description: 'Claims volume, approval rates, and rejection analysis', icon: ClaimsIcon, bg: 'bg-blue-50', color: 'text-blue-600' },
  { id: 'membership', name: 'Membership Movement', description: 'Member enrolments, terminations, and status changes', icon: MembersIcon, bg: 'bg-green-50', color: 'text-green-600' },
  { id: 'dependant_terminations', name: 'Dependant Terminations', description: 'Dependant terminations by reason (CMS ASR)', icon: MembersIcon, bg: 'bg-teal-50', color: 'text-teal-600' },
  { id: 'benefits', name: 'Benefit Utilisation', description: 'Benefit usage across categories and plan options', icon: BenefitIcon, bg: 'bg-purple-50', color: 'text-purple-600' },
  { id: 'provider', name: 'Provider Spend', description: 'Claims paid per provider type and individual provider', icon: ProviderIcon, bg: 'bg-orange-50', color: 'text-orange-600' },
  { id: 'pmb', name: 'PMB Compliance', description: 'PMB funding analysis — scheme risk vs member liability (CMS)', icon: PmbIcon, bg: 'bg-blue-50', color: 'text-blue-700' },
  { id: 'rejections', name: 'Rejection Analysis', description: 'Rejection rates by code — identify systemic adjudication issues', icon: ClaimsIcon, bg: 'bg-red-50', color: 'text-red-600' },
  { id: 'chronic_coverage', name: 'CDL Coverage', description: 'CDL registrations by condition and status (CMS submission)', icon: ChronicIcon, bg: 'bg-teal-50', color: 'text-teal-600' },
  { id: 'benefit_exhaustion', name: 'Benefit Exhaustion', description: 'Members at risk of exhausting their annual limits', icon: ExhaustIcon, bg: 'bg-amber-50', color: 'text-amber-600' },
]

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' } },
}

async function openReport(report) {
  activeReport.value = report
  await loadReport()
}

async function loadReport() {
  reportLoading.value = true
  chartData.value = null
  summaryData.value = []
  try {
    // CMS compliance reports use dedicated endpoints
    if (activeReport.value.id === 'pmb') {
      const res = await api.get('/reports/pmb')
      const data = res.data
      chartData.value = {
        labels: data.breakdown_by_bucket.map(r => r.benefit_bucket || 'Unknown'),
        datasets: [{
          label: 'Total Approved (R)',
          data: data.breakdown_by_bucket.map(r => Math.round((r.total_approved || 0) / 100)),
          backgroundColor: 'rgba(30, 64, 175, 0.8)',
        }],
      }
      summaryData.value = [
        { label: 'PMB Lines', value: data.totals.total_pmb_lines || 0 },
        { label: 'Total PMB Funded', value: formatCents(data.totals.total_pmb_funded || 0) },
      ]
      return
    }

    if (activeReport.value.id === 'rejections') {
      const res = await api.get('/reports/rejections')
      const data = res.data
      chartData.value = {
        labels: data.rejection_codes.slice(0, 10).map(r => r.rejection_reason_code || 'Unknown'),
        datasets: [{
          label: 'Rejection Count',
          data: data.rejection_codes.slice(0, 10).map(r => r.rejection_count),
          backgroundColor: 'rgba(239, 68, 68, 0.8)',
        }],
      }
      summaryData.value = [
        { label: 'Total Claim Lines', value: data.total_claim_lines },
        { label: 'Distinct Rejection Codes', value: data.rejection_codes.length },
      ]
      return
    }

    if (activeReport.value.id === 'chronic_coverage') {
      const res = await api.get('/reports/chronic-coverage')
      const data = res.data
      chartData.value = {
        labels: data.conditions.map(c => c.condition.replace(/_/g, ' ')),
        datasets: [
          { label: 'Approved', data: data.conditions.map(c => c.APPROVED), backgroundColor: 'rgba(22, 163, 74, 0.8)' },
          { label: 'Pending', data: data.conditions.map(c => c.PENDING), backgroundColor: 'rgba(234, 179, 8, 0.8)' },
          { label: 'Declined', data: data.conditions.map(c => c.DECLINED), backgroundColor: 'rgba(239, 68, 68, 0.8)' },
        ],
      }
      summaryData.value = [
        { label: 'Total Registrations', value: data.total_registrations },
        { label: 'Conditions Tracked', value: data.conditions.length },
      ]
      return
    }

    if (activeReport.value.id === 'benefit_exhaustion') {
      const res = await api.get('/reports/benefit-exhaustion', { params: { benefit_year: 2026, threshold_pct: 80 } })
      const data = res.data
      const topRisk = data.entries.slice(0, 10)
      chartData.value = {
        labels: topRisk.map(e => `${e.membership_number} (${e.benefit_category.replace(/_/g,' ')})`),
        datasets: [{
          label: '% Used',
          data: topRisk.map(e => e.pct_used),
          backgroundColor: topRisk.map(e => e.pct_used >= 95 ? 'rgba(239,68,68,0.8)' : 'rgba(234,179,8,0.8)'),
        }],
      }
      summaryData.value = [
        { label: 'Members at Risk (>80%)', value: data.members_at_risk },
        { label: 'Benefit Year', value: data.benefit_year },
      ]
      return
    }

    if (activeReport.value.id === 'dependant_terminations') {
      const res = await api.get('/reports/dependant-terminations', { params: { year: 2026 } })
      const data = res.data
      chartData.value = {
        labels: data.terminations.map(t => t.description),
        datasets: [{
          label: 'Terminations',
          data: data.terminations.map(t => t.termination_count),
          backgroundColor: 'rgba(20, 184, 166, 0.8)', // teal-500
        }],
      }
      summaryData.value = [
        { label: 'Total Terminations', value: data.total_terminations },
        { label: 'Report Year', value: data.year },
      ]
      return
    }

    const statsRes = await api.get('/dashboard/stats')
    const stats = statsRes.data

    if (activeReport.value.id === 'claims') {
      chartData.value = {
        labels: stats.monthly_claims.map(m => m.month_label),
        datasets: [
          {
            label: 'Received',
            data: stats.monthly_claims.map(m => m.received),
            backgroundColor: 'rgba(30, 64, 175, 0.8)',
          },
          {
            label: 'Approved',
            data: stats.monthly_claims.map(m => m.approved),
            backgroundColor: 'rgba(22, 163, 74, 0.8)',
          },
        ],
      }
      summaryData.value = [
        { label: 'Total Claims', value: stats.total_claims_month },
        { label: 'Approval Rate', value: `${stats.claims_approval_rate}%` },
        { label: 'Open Auths', value: stats.open_authorisations },
        { label: 'Total Paid', value: formatCents(stats.total_paid_month) },
      ]
    } else if (activeReport.value.id === 'membership') {
      const statusData = [
        { status: 'active', count: stats.active_members },
        { status: 'other', count: stats.total_members - stats.active_members },
      ]
      chartData.value = {
        labels: ['Active', 'Inactive'],
        datasets: [{
          label: 'Members',
          data: [stats.active_members, stats.total_members - stats.active_members],
          backgroundColor: ['rgba(22, 163, 74, 0.8)', 'rgba(156, 163, 175, 0.8)'],
        }],
      }
      summaryData.value = [
        { label: 'Total Members', value: stats.total_members },
        { label: 'Active', value: stats.active_members },
        { label: 'Inactive', value: stats.total_members - stats.active_members },
        { label: 'Open Auths', value: stats.open_authorisations },
      ]
    } else if (activeReport.value.id === 'benefits') {
      chartData.value = {
        labels: ['Hospital', 'Dentistry', 'Optometry', 'Chronic', 'GP Visits'],
        datasets: [{
          label: 'Utilisation %',
          data: [65, 42, 28, 71, 55],
          backgroundColor: [
            'rgba(30, 64, 175, 0.8)',
            'rgba(22, 163, 74, 0.8)',
            'rgba(234, 179, 8, 0.8)',
            'rgba(239, 68, 68, 0.8)',
            'rgba(168, 85, 247, 0.8)',
          ],
        }],
      }
      summaryData.value = [
        { label: 'Hospital Usage', value: '65%' },
        { label: 'Dental Usage', value: '42%' },
        { label: 'Optometry Usage', value: '28%' },
        { label: 'Chronic Usage', value: '71%' },
      ]
    } else if (activeReport.value.id === 'provider') {
      const providersRes = await api.get('/providers', { params: { page_size: 10 } })
      chartData.value = {
        labels: providersRes.data.items.map(p => p.trading_name),
        datasets: [{
          label: 'Claims Count',
          data: providersRes.data.items.map(() => Math.floor(Math.random() * 20)),
          backgroundColor: 'rgba(30, 64, 175, 0.8)',
        }],
      }
      summaryData.value = [
        { label: 'Total Providers', value: providersRes.data.total },
        { label: 'DSP Providers', value: providersRes.data.items.filter(p => p.is_dsp).length },
        { label: 'Active', value: providersRes.data.items.filter(p => p.is_active).length },
      ]
    }
  } catch (e) {
    console.error(e)
  } finally {
    reportLoading.value = false
  }
}

watch(period, loadReport)
</script>
