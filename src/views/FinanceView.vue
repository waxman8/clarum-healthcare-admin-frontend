<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Finance</h2>
        <p class="text-sm text-gray-500">Contributions and financial overview</p>
      </div>
      <div class="flex items-center space-x-3">
        <AuditLogButton entity-type="member_contribution" title="Contributions Audit Log" class="text-sm" />
        <button @click="showGenerateModal = true" class="btn-primary text-sm">Generate Contributions</button>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-5">
        <p class="text-xs font-medium text-gray-500 uppercase">Total Contributions Due</p>
        <p class="mt-2 text-2xl font-bold text-gray-900">{{ formatCents(stats.total_due) }}</p>
        <p class="text-xs text-gray-400 mt-1">{{ selectedMonthLabel }}</p>
      </div>
      <div class="card p-5">
        <p class="text-xs font-medium text-gray-500 uppercase">Received</p>
        <p class="mt-2 text-2xl font-bold text-green-700">{{ formatCents(stats.received) }}</p>
        <p class="text-xs text-gray-400 mt-1">{{ selectedMonthLabel }}</p>
      </div>
      <div class="card p-5">
        <p class="text-xs font-medium text-gray-500 uppercase">Outstanding</p>
        <p class="mt-2 text-2xl font-bold text-orange-600">{{ formatCents(stats.outstanding) }}</p>
        <p class="text-xs text-gray-400 mt-1">Unpaid</p>
      </div>
      <div class="card p-5">
        <p class="text-xs font-medium text-gray-500 uppercase">Arrears Members</p>
        <p class="mt-2 text-2xl font-bold text-red-600">{{ stats.arrears_members }}</p>
        <p class="text-xs text-gray-400 mt-1">Not fully paid</p>
      </div>
    </div>

    <!-- Contributions Table -->
    <div class="card overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <h3 class="text-base font-semibold text-gray-900">Contribution Ledger</h3>
        <select v-model="selectedMonth" @change="loadFinance" class="form-input w-48">
          <option v-for="m in months" :key="m.value" :value="m.value">{{ m.label }}</option>
        </select>
      </div>
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!contributions.length" class="p-8 text-center text-gray-400 text-sm">
        No contributions generated for {{ selectedMonthLabel }}. Click "Generate Contributions" to create entries.
      </div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount Due</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">LJP</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Paid</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="row in contributions" :key="row.id" class="hover:bg-gray-50">
            <td class="px-5 py-3">
              <router-link :to="`/members/${row.member_id}`" class="text-sm font-medium text-primary-600 hover:underline">
                {{ memberName(row.member_id) }}
              </router-link>
              <p class="text-xs text-gray-500 font-mono">{{ memberNumber(row.member_id) }}</p>
            </td>
            <td class="px-5 py-3 text-sm text-gray-900 text-right font-medium">{{ formatCents(row.amount_due_cents) }}</td>
            <td class="px-5 py-3 text-sm text-right" :class="row.late_joiner_surcharge_cents > 0 ? 'text-orange-600' : 'text-gray-400'">
              {{ row.late_joiner_surcharge_cents > 0 ? formatCents(row.late_joiner_surcharge_cents) : '—' }}
            </td>
            <td class="px-5 py-3 text-sm text-right" :class="row.amount_paid_cents > 0 ? 'text-green-700 font-medium' : 'text-gray-400'">
              {{ row.amount_paid_cents > 0 ? formatCents(row.amount_paid_cents) : '—' }}
            </td>
            <td class="px-5 py-3">
              <span :class="statusClass(row.status)">{{ row.status.replace(/_/g, ' ') }}</span>
            </td>
            <td class="px-5 py-3 text-right">
              <button v-if="row.status !== 'paid'" @click="openPaymentModal(row)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">Record Payment</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Generate Contributions Modal -->
    <div v-if="showGenerateModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Generate Contributions</h3>
        <p class="text-sm text-gray-600 mb-4">This will create contribution entries for all active members for the selected billing month. Existing entries will not be overwritten.</p>
        <div class="mb-4">
          <label class="form-label">Billing Month *</label>
          <input v-model="generateMonth" type="month" class="form-input" />
        </div>
        <div v-if="generateError" class="text-sm text-red-600 mb-3">{{ generateError }}</div>
        <div v-if="generateResult" class="text-sm text-green-700 mb-3 bg-green-50 p-3 rounded">
          Generated {{ generateResult.generated }} entries, skipped {{ generateResult.skipped }} (already exist). {{ generateResult.total_active }} active members.
        </div>
        <div class="flex justify-end space-x-3">
          <button @click="closeGenerateModal" class="btn-secondary">{{ generateResult ? 'Close' : 'Cancel' }}</button>
          <button v-if="!generateResult" @click="runBilling" :disabled="generating" class="btn-primary">
            {{ generating ? 'Running...' : 'Generate' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Record Payment Modal -->
    <div v-if="showPaymentModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Record Payment</h3>
        <p class="text-sm text-gray-600 mb-4">
          Amount due: <span class="font-semibold">{{ formatCents(paymentTarget?.amount_due_cents) }}</span>
        </p>
        <div class="space-y-4">
          <div>
            <label class="form-label">Amount Paid (cents) *</label>
            <input v-model.number="paymentForm.amount_paid_cents" type="number" class="form-input" />
            <p class="text-xs text-gray-400 mt-1">{{ formatCents(paymentForm.amount_paid_cents) }}</p>
          </div>
          <div>
            <label class="form-label">Payment Date *</label>
            <input v-model="paymentForm.payment_date" type="date" class="form-input" />
          </div>
          <div>
            <label class="form-label">Payment Reference</label>
            <input v-model="paymentForm.payment_reference" type="text" class="form-input" placeholder="e.g. EFT-00412" />
          </div>
        </div>
        <div v-if="paymentError" class="text-sm text-red-600 mt-3">{{ paymentError }}</div>
        <div class="flex justify-end space-x-3 mt-5">
          <button @click="showPaymentModal = false" class="btn-secondary">Cancel</button>
          <button @click="submitPayment" :disabled="saving" class="btn-primary">
            {{ saving ? 'Saving...' : 'Record Payment' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api, { formatCents } from '@/utils/api'
import AuditLogButton from '@/components/AuditLogButton.vue'

const loading = ref(true)
const contributions = ref([])
const membersMap = ref({})
const selectedMonth = ref(new Date().toISOString().slice(0, 7))

const now = new Date()
const months = Array.from({ length: 6 }, (_, i) => {
  const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
  return {
    value: d.toISOString().slice(0, 7),
    label: d.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' }),
  }
})

const selectedMonthLabel = computed(() => {
  const m = months.find(m => m.value === selectedMonth.value)
  return m ? m.label : selectedMonth.value
})

const stats = ref({ total_due: 0, received: 0, outstanding: 0, arrears_members: 0 })

// Generate modal
const showGenerateModal = ref(false)
const generateMonth = ref(new Date().toISOString().slice(0, 7))
const generating = ref(false)
const generateError = ref('')
const generateResult = ref(null)

// Payment modal
const showPaymentModal = ref(false)
const paymentTarget = ref(null)
const paymentForm = ref({ amount_paid_cents: 0, payment_date: '', payment_reference: '' })
const paymentError = ref('')
const saving = ref(false)

function memberName(id) {
  const m = membersMap.value[id]
  return m ? `${m.first_name} ${m.surname}` : `Member #${id}`
}

function memberNumber(id) {
  return membersMap.value[id]?.membership_number || ''
}

function statusClass(status) {
  return {
    generated: 'badge-pending',
    paid: 'badge-active',
    partially_paid: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800',
    overdue: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800',
    written_off: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-400',
  }[status] || 'badge-pending'
}

async function loadFinance() {
  loading.value = true
  try {
    const [contribRes, membersRes] = await Promise.all([
      api.get('/billing/contributions', { params: { billing_month: selectedMonth.value, page_size: 100 } }),
      api.get('/members', { params: { page_size: 100, status: 'active' } }),
    ])

    // Build member lookup map
    const map = {}
    for (const m of membersRes.data.items) {
      map[m.id] = m
    }
    membersMap.value = map

    contributions.value = contribRes.data.items

    const totalDue = contributions.value.reduce((s, r) => s + r.amount_due_cents, 0)
    const totalPaid = contributions.value.reduce((s, r) => s + r.amount_paid_cents, 0)
    stats.value = {
      total_due: totalDue,
      received: totalPaid,
      outstanding: totalDue - totalPaid,
      arrears_members: contributions.value.filter(r => r.amount_paid_cents < r.amount_due_cents).length,
    }
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

async function runBilling() {
  generating.value = true
  generateError.value = ''
  generateResult.value = null
  try {
    const res = await api.post('/billing/generate-contributions', { billing_month: generateMonth.value })
    generateResult.value = res.data
    await loadFinance()
  } catch (e) {
    generateError.value = e.response?.data?.detail || 'Failed to generate contributions'
  } finally {
    generating.value = false
  }
}

function closeGenerateModal() {
  showGenerateModal.value = false
  generateResult.value = null
  generateError.value = ''
}

function openPaymentModal(row) {
  paymentTarget.value = row
  paymentForm.value = {
    amount_paid_cents: row.amount_due_cents,
    payment_date: new Date().toISOString().split('T')[0],
    payment_reference: '',
  }
  paymentError.value = ''
  showPaymentModal.value = true
}

async function submitPayment() {
  saving.value = true
  paymentError.value = ''
  try {
    await api.patch(`/billing/contributions/${paymentTarget.value.id}/payment`, paymentForm.value)
    showPaymentModal.value = false
    await loadFinance()
  } catch (e) {
    paymentError.value = e.response?.data?.detail || 'Failed to record payment'
  } finally {
    saving.value = false
  }
}

onMounted(loadFinance)
</script>
