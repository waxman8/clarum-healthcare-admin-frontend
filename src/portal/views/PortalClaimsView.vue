<script setup>
import { ref, onMounted } from 'vue'
import portalApi from '@/utils/portalApi'
import { formatCents, formatDate, statusBadgeClass } from '@/utils/api'

const claims = ref([])
const loading = ref(true)
const page = ref(1)
const selectedClaim = ref(null)

async function loadClaims() {
  loading.value = true
  try {
    const res = await portalApi.get(`/claims?page=${page.value}&page_size=15`)
    claims.value = res.data
  } catch (err) {
    console.error('Failed to load claims:', err)
  } finally {
    loading.value = false
  }
}

function openClaimDetail(claim) {
  selectedClaim.value = claim
}

function closeClaimDetail() {
  selectedClaim.value = null
}

function nextPage() {
  page.value++
  loadClaims()
}

function prevPage() {
  if (page.value > 1) {
    page.value--
    loadClaims()
  }
}

onMounted(() => {
  loadClaims()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <div>
        <h2 class="text-2xl font-bold text-slate-900 tracking-tight">My Claims History</h2>
        <p class="text-xs text-slate-500 mt-1">
          Browse processing status, billed amounts, and scheme benefit outcomes for your claims.
        </p>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
      <div v-for="i in 5" :key="i" class="h-10 bg-slate-100 rounded-lg animate-pulse"></div>
    </div>

    <!-- Empty State -->
    <div v-else-if="claims.length === 0" class="bg-white rounded-xl border border-slate-200 p-12 text-center">
      <svg class="w-12 h-12 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
      <h3 class="text-sm font-semibold text-slate-800">No Claims Found</h3>
      <p class="text-xs text-slate-500 mt-1">There are no claims recorded for your account.</p>
    </div>

    <!-- Claims Table -->
    <div v-else class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-slate-700">
          <thead class="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th class="px-5 py-3">Claim Reference</th>
              <th class="px-5 py-3">Service Date</th>
              <th class="px-5 py-3">Total Billed</th>
              <th class="px-5 py-3">Scheme Paid</th>
              <th class="px-5 py-3">Your Liability</th>
              <th class="px-5 py-3">Status</th>
              <th class="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="c in claims" :key="c.id" class="hover:bg-slate-50/80 transition-colors">
              <td class="px-5 py-3.5 font-bold text-slate-900">
                {{ c.claim_number }}
              </td>
              <td class="px-5 py-3.5">
                {{ formatDate(c.service_date) }}
              </td>
              <td class="px-5 py-3.5 font-medium">
                {{ formatCents(c.total_billed_cents) }}
              </td>
              <td class="px-5 py-3.5 font-bold text-emerald-700">
                {{ formatCents(c.total_approved_cents) }}
              </td>
              <td class="px-5 py-3.5 font-semibold text-amber-700">
                {{ formatCents(c.member_liability_cents) }}
              </td>
              <td class="px-5 py-3.5">
                <span :class="statusBadgeClass(c.status)">
                  {{ c.status }}
                </span>
              </td>
              <td class="px-5 py-3.5 text-right">
                <button
                  @click="openClaimDetail(c)"
                  class="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded text-xs transition-colors border border-indigo-200"
                >
                  View
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-600">
        <div>Page {{ page }}</div>
        <div class="space-x-2">
          <button
            @click="prevPage"
            :disabled="page === 1"
            class="px-3 py-1 bg-white border border-slate-300 rounded font-medium disabled:opacity-40 hover:bg-slate-50"
          >
            Previous
          </button>
          <button
            @click="nextPage"
            :disabled="claims.length < 15"
            class="px-3 py-1 bg-white border border-slate-300 rounded font-medium disabled:opacity-40 hover:bg-slate-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Claim Detail Modal -->
    <div
      v-if="selectedClaim"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="bg-white rounded-xl shadow-xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-start border-b border-slate-200 pb-3">
          <div>
            <span :class="statusBadgeClass(selectedClaim.status)" class="mb-1 inline-block">
              {{ selectedClaim.status }}
            </span>
            <h3 class="text-lg font-bold text-slate-900">
              Claim {{ selectedClaim.claim_number }}
            </h3>
            <p class="text-xs text-slate-500">Service Date: {{ formatDate(selectedClaim.service_date) }}</p>
            <p v-if="selectedClaim.provider_name" class="text-xs text-slate-500 mt-1">
              Healthcare Provider: {{ selectedClaim.provider_name }}
            </p>
          </div>
          <button
            @click="closeClaimDetail"
            class="text-slate-400 hover:text-slate-600 font-bold text-lg p-1"
          >
            &times;
          </button>
        </div>

        <!-- Financial Summary Grid -->
        <div class="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-center">
          <div>
            <div class="text-[10px] uppercase font-bold text-slate-500">Total Billed</div>
            <div class="text-sm font-bold text-slate-900">{{ formatCents(selectedClaim.total_billed_cents) }}</div>
          </div>
          <div>
            <div class="text-[10px] uppercase font-bold text-slate-500">Scheme Paid</div>
            <div class="text-sm font-bold text-emerald-700">{{ formatCents(selectedClaim.total_approved_cents) }}</div>
          </div>
          <div>
            <div class="text-[10px] uppercase font-bold text-slate-500">Your Liability</div>
            <div class="text-sm font-bold text-amber-700">{{ formatCents(selectedClaim.member_liability_cents) }}</div>
          </div>
        </div>

        <!-- Claim Lines -->
        <div>
          <h4 class="text-xs font-bold uppercase text-slate-500 mb-2 tracking-wider">Line Items</h4>
          <div v-if="!selectedClaim.lines || selectedClaim.lines.length === 0" class="text-xs text-slate-500 italic py-2">
            No individual line items listed.
          </div>
          <div v-else class="border border-slate-200 rounded-lg overflow-hidden">
            <table class="w-full text-left text-xs text-slate-700">
              <thead class="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th class="px-3 py-2">Tariff Code</th>
                  <th class="px-3 py-2">Description</th>
                  <th class="px-3 py-2">Billed</th>
                  <th class="px-3 py-2">Approved</th>
                  <th class="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="line in selectedClaim.lines" :key="line.id">
                  <td class="px-3 py-2 font-mono font-medium">{{ line.tariff_code }}</td>
                  <td class="px-3 py-2">{{ line.description || '—' }}</td>
                  <td class="px-3 py-2">{{ formatCents(line.amount_cents) }}</td>
                  <td class="px-3 py-2 text-emerald-700 font-medium">{{ formatCents(line.approved_cents) }}</td>
                  <td class="px-3 py-2">
                    <span :class="statusBadgeClass(line.status)">
                      {{ line.status }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Modal Close Button -->
        <div class="pt-3 border-t border-slate-200 text-right">
          <button
            @click="closeClaimDetail"
            class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
