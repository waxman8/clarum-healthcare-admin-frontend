<template>
  <div class="space-y-6">
    <!-- Back & Breadcrumb -->
    <div class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/recovery-cases" class="hover:text-primary-700">Recovery Cases</router-link>
      <span>/</span>
      <span class="text-gray-900 font-medium">Case #{{ caseId }}</span>
    </div>

    <div v-if="loading" class="p-12 text-center card">
      <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    </div>

    <div v-else-if="fetchError" class="card p-6 text-center text-red-600 bg-red-50">
      {{ fetchError }}
    </div>

    <div v-else-if="caseData" class="space-y-6">
      <!-- Case Summary Banner -->
      <div class="card p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <div>
            <div class="flex items-center space-x-3">
              <h1 class="text-xl font-bold text-gray-900">{{ caseData.third_party_name }}</h1>
              <span class="px-2.5 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                {{ caseData.recovery_type }}
              </span>
              <span :class="statusBadgeClass(caseData.status)">
                {{ caseData.status.replace(/_/g, ' ') }}
              </span>
            </div>
            <p class="text-xs text-gray-500 mt-1">
              Reference: <span class="font-mono text-gray-700">{{ caseData.third_party_reference || 'N/A' }}</span>
              <span class="mx-2">•</span>
              Created: {{ formatDate(caseData.created_at) }}
            </p>
          </div>

          <!-- Workflow Action Buttons -->
          <div class="flex flex-wrap items-center gap-2">
            <button
              v-if="caseData.status === 'IDENTIFIED'"
              @click="openTransitionModal('SUBMITTED')"
              class="btn-primary text-xs py-1.5 px-3"
            >
              Submit Case
            </button>

            <button
              v-if="['SUBMITTED', 'PARTIALLY_RECEIVED'].includes(caseData.status)"
              @click="openReceiptModal"
              class="btn-primary text-xs py-1.5 px-3 bg-green-700 hover:bg-green-800"
            >
              Record Receipt
            </button>

            <button
              v-if="['IDENTIFIED', 'SUBMITTED'].includes(caseData.status)"
              @click="openTransitionModal('DECLINED')"
              class="btn-secondary text-xs py-1.5 px-3 text-red-600 border-red-300 hover:bg-red-50"
            >
              Decline
            </button>

            <button
              v-if="!['RECEIVED', 'DECLINED', 'WRITTEN_OFF'].includes(caseData.status)"
              @click="openTransitionModal('WRITTEN_OFF')"
              class="btn-secondary text-xs py-1.5 px-3 text-gray-600"
            >
              Write Off
            </button>
          </div>
        </div>

        <!-- Financial KPI Grid -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-gray-50 p-4 rounded-lg border">
            <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Expected Recovery</p>
            <p class="text-xl font-bold font-mono text-gray-900 mt-1">{{ formatCents(caseData.expected_cents) }}</p>
          </div>

          <div class="bg-green-50 p-4 rounded-lg border border-green-200">
            <p class="text-xs font-semibold text-green-800 uppercase tracking-wider">Recovered to Date</p>
            <p class="text-xl font-bold font-mono text-green-700 mt-1">{{ formatCents(caseData.recovered_cents) }}</p>
          </div>

          <div class="bg-amber-50 p-4 rounded-lg border border-amber-200">
            <p class="text-xs font-semibold text-amber-800 uppercase tracking-wider">Outstanding Balance</p>
            <p class="text-xl font-bold font-mono text-amber-700 mt-1">{{ formatCents(caseData.outstanding_cents) }}</p>
          </div>
        </div>
      </div>

      <!-- Linked Claims Section -->
      <div class="card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-semibold text-gray-900">Linked Claims</h3>
            <p class="text-xs text-gray-500">Claims linked to this recovery case for reimbursement</p>
          </div>
          <button
            v-if="!['RECEIVED', 'DECLINED', 'WRITTEN_OFF'].includes(caseData.status)"
            @click="openLinkClaimModal"
            class="btn-secondary text-xs py-1.5 px-3 flex items-center"
          >
            <svg class="-ml-1 mr-1 h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            Link Claim
          </button>
        </div>

        <div v-if="!caseData.claim_links || !caseData.claim_links.length" class="p-6 text-center text-gray-400 text-xs bg-gray-50 rounded-lg">
          No claims linked to this case yet
        </div>

        <table v-else class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Link ID</th>
              <th class="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Claim ID</th>
              <th class="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Allocated</th>
              <th class="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Recovered</th>
              <th class="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Outstanding</th>
              <th class="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="link in caseData.claim_links" :key="link.id" class="hover:bg-gray-50">
              <td class="px-4 py-2 text-xs font-mono text-gray-700">#{{ link.id }}</td>
              <td class="px-4 py-2 text-xs font-mono font-medium text-primary-700">{{ link.claim_number || ('Claim #' + link.claim_id) }}</td>
              <td class="px-4 py-2 text-xs text-right font-mono text-gray-900">{{ formatCents(link.allocation_cents) }}</td>
              <td class="px-4 py-2 text-xs text-right font-mono text-green-700">{{ formatCents(link.recovered_cents) }}</td>
              <td class="px-4 py-2 text-xs text-right font-mono text-amber-700">{{ formatCents(link.allocation_cents - link.recovered_cents) }}</td>
              <td class="px-4 py-2 text-right text-xs">
                <button @click="router.push(`/claims/${link.claim_id}`)" class="text-primary-600 hover:underline">
                  View Claim
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Receipts History Section -->
      <div class="card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-semibold text-gray-900">Recovery Receipts</h3>
            <p class="text-xs text-gray-500">History of payments received from third party</p>
          </div>
        </div>

        <div v-if="!caseData.receipts || !caseData.receipts.length" class="p-6 text-center text-gray-400 text-xs bg-gray-50 rounded-lg">
          No receipts recorded yet
        </div>

        <table v-else class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Receipt ID</th>
              <th class="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
              <th class="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Received Date</th>
              <th class="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Recorded At</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="receipt in caseData.receipts" :key="receipt.id" class="hover:bg-gray-50">
              <td class="px-4 py-2 text-xs font-mono text-gray-700">#{{ receipt.id }}</td>
              <td class="px-4 py-2 text-xs text-right font-mono text-green-700 font-bold">{{ formatCents(receipt.amount_cents) }}</td>
              <td class="px-4 py-2 text-xs text-gray-700">{{ formatDate(receipt.received_on) }}</td>
              <td class="px-4 py-2 text-xs text-gray-500">{{ formatDate(receipt.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Link Claim Modal -->
    <div v-if="showLinkModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div class="flex justify-between items-center border-b pb-3">
          <h3 class="text-lg font-semibold text-gray-900">Link Claim to Recovery Case</h3>
          <button @click="showLinkModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form @submit.prevent="submitLinkClaim" class="space-y-4">
          <div>
            <label class="form-label">Claim ID / Number</label>
            <input v-model.trim="linkForm.claim_id" required type="text" placeholder="e.g. CLM-MDVH-202607-000009 or numeric ID" class="form-input w-full" />
          </div>

          <div>
            <label class="form-label">Allocation Amount (ZAR)</label>
            <input v-model.number="linkForm.allocation_rand" required type="number" step="0.01" min="0.01" placeholder="0.00" class="form-input w-full" />
          </div>

          <div v-if="linkError" class="text-xs text-red-600 bg-red-50 p-2.5 rounded border border-red-200">
            {{ linkError }}
          </div>

          <div class="flex justify-end space-x-3 pt-2">
            <button type="button" @click="showLinkModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="submittingLink" class="btn-primary">
              {{ submittingLink ? 'Linking...' : 'Link Claim' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Record Receipt Modal -->
    <div v-if="showReceiptModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div class="flex justify-between items-center border-b pb-3">
          <h3 class="text-lg font-semibold text-gray-900">Record Recovery Receipt</h3>
          <button @click="showReceiptModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form @submit.prevent="submitReceipt" class="space-y-4">
          <div>
            <label class="form-label">Receipt Amount (ZAR)</label>
            <input v-model.number="receiptForm.receipt_rand" required type="number" step="0.01" min="0.01" placeholder="0.00" class="form-input w-full" />
            <p class="text-xs text-gray-500 mt-1">Outstanding: {{ formatCents(caseData.outstanding_cents) }}</p>
          </div>

          <div>
            <label class="form-label">Date Received</label>
            <input v-model="receiptForm.received_on" required type="date" class="form-input w-full" />
          </div>

          <div>
            <label class="form-label">Notes / Reason (Optional)</label>
            <textarea v-model="receiptForm.reason" rows="2" class="form-input w-full" placeholder="Settlement reference or payment details..."></textarea>
          </div>

          <div v-if="receiptError" class="text-xs text-red-600 bg-red-50 p-2.5 rounded border border-red-200">
            {{ receiptError }}
          </div>

          <div class="flex justify-end space-x-3 pt-2">
            <button type="button" @click="showReceiptModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="submittingReceipt" class="btn-primary">
              {{ submittingReceipt ? 'Recording...' : 'Record Receipt' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Transition Modal -->
    <div v-if="showTransitionModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div class="flex justify-between items-center border-b pb-3">
          <h3 class="text-lg font-semibold text-gray-900">
            Transition Status to {{ targetStatus.replace(/_/g, ' ') }}
          </h3>
          <button @click="showTransitionModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form @submit.prevent="submitTransition" class="space-y-4">
          <div>
            <label class="form-label">Reason / Notes</label>
            <textarea v-model="transitionReason" rows="3" class="form-input w-full" placeholder="Enter reason for status change..."></textarea>
          </div>

          <div v-if="transitionError" class="text-xs text-red-600 bg-red-50 p-2.5 rounded border border-red-200">
            {{ transitionError }}
          </div>

          <div class="flex justify-end space-x-3 pt-2">
            <button type="button" @click="showTransitionModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="submittingTransition" class="btn-primary">
              {{ submittingTransition ? 'Updating...' : 'Confirm Transition' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api, { formatCents, formatDate, statusBadgeClass } from '@/utils/api'

const route = useRoute()
const router = useRouter()

const caseId = route.params.id
const caseData = ref(null)
const loading = ref(true)
const fetchError = ref('')

// Link Claim Modal
const showLinkModal = ref(false)
const submittingLink = ref(false)
const linkError = ref('')
const linkForm = ref({ claim_id: '', allocation_rand: null })

// Receipt Modal
const showReceiptModal = ref(false)
const submittingReceipt = ref(false)
const receiptError = ref('')
const receiptForm = ref({ receipt_rand: null, received_on: new Date().toISOString().substring(0, 10), reason: '' })

// Transition Modal
const showTransitionModal = ref(false)
const targetStatus = ref('')
const transitionReason = ref('')
const submittingTransition = ref(false)
const transitionError = ref('')

async function fetchDetail() {
  loading.value = true
  fetchError.value = ''
  try {
    const res = await api.get(`/recovery-cases/${caseId}`)
    caseData.value = res.data
  } catch (err) {
    fetchError.value = err.response?.data?.detail || 'Failed to load recovery case details'
  } finally {
    loading.value = false
  }
}

function openLinkClaimModal() {
  linkForm.value = { claim_id: '', allocation_rand: null }
  linkError.value = ''
  showLinkModal.value = true
}

async function submitLinkClaim() {
  linkError.value = ''
  if (!linkForm.value.claim_id || !linkForm.value.allocation_rand || linkForm.value.allocation_rand <= 0) {
    linkError.value = 'Valid Claim ID or Number and allocation amount are required'
    return
  }

  submittingLink.value = true
  try {
    const payload = {
      claim_id: linkForm.value.claim_id,
      allocation_cents: Math.round(linkForm.value.allocation_rand * 100),
    }
    await api.post(`/recovery-cases/${caseId}/claims`, payload)
    showLinkModal.value = false
    await fetchDetail()
  } catch (err) {
    linkError.value = err.response?.data?.detail || 'Failed to link claim'
  } finally {
    submittingLink.value = false
  }
}

function openReceiptModal() {
  receiptForm.value = {
    receipt_rand: null,
    received_on: new Date().toISOString().substring(0, 10),
    reason: '',
  }
  receiptError.value = ''
  showReceiptModal.value = true
}

async function submitReceipt() {
  receiptError.value = ''
  if (!receiptForm.value.receipt_rand || receiptForm.value.receipt_rand <= 0) {
    receiptError.value = 'Valid receipt amount is required'
    return
  }

  submittingReceipt.value = true
  try {
    const receiptCents = Math.round(receiptForm.value.receipt_rand * 100)
    const isFullSettlement = (caseData.value.recovered_cents + receiptCents) >= caseData.value.expected_cents
    const newStatus = isFullSettlement ? 'RECEIVED' : 'PARTIALLY_RECEIVED'

    const payload = {
      status: newStatus,
      receipt_cents: receiptCents,
      received_on: receiptForm.value.received_on,
      reason: receiptForm.value.reason || null,
    }

    await api.post(`/recovery-cases/${caseId}/transitions`, payload)
    showReceiptModal.value = false
    await fetchDetail()
  } catch (err) {
    receiptError.value = err.response?.data?.detail || 'Failed to record receipt'
  } finally {
    submittingReceipt.value = false
  }
}

function openTransitionModal(status) {
  targetStatus.value = status
  transitionReason.value = ''
  transitionError.value = ''
  showTransitionModal.value = true
}

async function submitTransition() {
  submittingTransition.value = true
  transitionError.value = ''
  try {
    const payload = {
      status: targetStatus.value,
      reason: transitionReason.value || null,
    }
    await api.post(`/recovery-cases/${caseId}/transitions`, payload)
    showTransitionModal.value = false
    await fetchDetail()
  } catch (err) {
    transitionError.value = err.response?.data?.detail || 'Failed to transition status'
  } finally {
    submittingTransition.value = false
  }
}

onMounted(() => {
  fetchDetail()
})
</script>
