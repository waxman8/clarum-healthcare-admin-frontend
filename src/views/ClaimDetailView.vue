<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
  <div v-else-if="!claim" class="text-center py-16 text-gray-500">Claim not found.</div>
  <div v-else class="space-y-5">
    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/claims" class="hover:text-primary-600">Claims</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <span class="text-gray-900 font-medium">Claim {{ claim.claim_number }}</span>
    </nav>

    <!-- Claim Header -->
    <div class="card p-6">
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-4">
          <div class="h-16 w-16 rounded-full bg-primary-100 flex items-center justify-center">
            <svg class="h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <div class="flex items-center space-x-3">
              <h2 class="text-xl font-bold text-gray-900">Claim {{ claim.claim_number }}</h2>
              <span :class="`badge-${claim.status}`">{{ claim.status.replace(/_/g, ' ') }}</span>
              <span v-if="claim.is_pmb" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">PMB</span>
            </div>
            <p class="text-sm text-gray-500 mt-1">
              Submitted on {{ formatDate(claim.created_at) }} &bull; 
              Service Date: {{ formatDate(claim.date_of_service_from) }}
            </p>
          </div>
        </div>
        <div class="flex space-x-2">
          <button @click="loadRules" :disabled="actionLoading" class="btn-secondary text-sm">Run Rules Engine</button>
          <template v-if="canAdjudicate && claim.status === 'received'">
            <button @click="quickApprove" :disabled="actionLoading" class="btn-success text-sm">Quick Approve</button>
            <button @click="quickReject" :disabled="actionLoading" class="btn-danger text-sm">Reject All</button>
          </template>
          <template v-if="canOverride && ['rejected', 'partial'].includes(claim.status)">
            <button @click="overrideClaim" :disabled="actionLoading" class="btn-primary text-sm">Override to Approved</button>
          </template>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Left Column: Details -->
      <div class="lg:col-span-2 space-y-5">
        <!-- Financial Summary -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Financial Summary</h3>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div class="p-3 bg-gray-50 rounded-lg">
              <p class="text-xs text-gray-500">Total Billed</p>
              <p class="text-lg font-bold text-gray-900">{{ formatCents(claim.total_billed) }}</p>
            </div>
            <div class="p-3 bg-green-50 rounded-lg">
              <p class="text-xs text-green-600">Total Approved</p>
              <p class="text-lg font-bold text-green-700">{{ formatCents(claim.total_approved) }}</p>
            </div>
            <div class="p-3 bg-red-50 rounded-lg">
              <p class="text-xs text-red-600">Member Liability</p>
              <p class="text-lg font-bold text-red-700">{{ formatCents(claim.total_member_liability) }}</p>
            </div>
            <div class="p-3 bg-primary-50 rounded-lg">
              <p class="text-xs text-primary-600">Scheme Liability</p>
              <p class="text-lg font-bold text-primary-700">{{ formatCents(claim.total_scheme_liability) }}</p>
            </div>
          </div>
        </div>

        <!-- Claim Lines -->
        <div class="card overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-200">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Claim Lines</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tariff</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ICD-10</th>
                  <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Billed</th>
                  <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Approved</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rejection</th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-100">
                <tr v-for="line in claim.lines" :key="line.id" class="hover:bg-gray-50">
                  <td class="px-6 py-4 whitespace-nowrap font-mono text-xs text-gray-900">{{ line.tariff_code }}</td>
                  <td class="px-6 py-4 text-sm text-gray-700">{{ line.description || '-' }}</td>
                  <td class="px-6 py-4 whitespace-nowrap font-mono text-xs text-gray-600">{{ line.icd10_code || '-' }}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">{{ formatCents(line.billed_amount) }}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-right text-green-700 font-medium">{{ formatCents(line.approved_amount) }}</td>
                  <td class="px-6 py-4 text-xs text-red-600 max-w-xs truncate">
                    {{ line.rejection_reason_code ? `[${line.rejection_reason_code}] ${line.rejection_reason_text || ''}` : '-' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Rules Engine Results -->
        <div v-if="rulesResults.length" class="card overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Rules Engine Results</h3>
          </div>
          <div class="p-6 space-y-3">
            <div
              v-for="rule in rulesResults"
              :key="rule.rule"
              class="flex items-start space-x-3 p-4 rounded-lg border"
              :class="{
                'bg-green-50 border-green-100': rule.status === 'PASS',
                'bg-red-50 border-red-100': rule.status === 'FAIL',
                'bg-yellow-50 border-yellow-100': rule.status === 'FLAG',
              }"
            >
              <span
                class="flex-shrink-0 inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold uppercase"
                :class="{
                  'bg-green-100 text-green-800': rule.status === 'PASS',
                  'bg-red-100 text-red-800': rule.status === 'FAIL',
                  'bg-yellow-100 text-yellow-800': rule.status === 'FLAG',
                }"
              >{{ rule.status }}</span>
              <div>
                <p class="text-sm font-bold text-gray-900">{{ rule.rule }}</p>
                <p class="text-sm text-gray-600 mt-1">{{ rule.message }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- 7-Stage Adjudication Log -->
        <div v-if="adjLog.stages?.length" class="card overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Adjudication Log (7-Stage)</h3>
            <button @click="loadAdjLog" class="text-xs text-primary-600 hover:underline">Refresh</button>
          </div>
          <div class="divide-y divide-gray-100">
            <div v-for="stage in adjLog.stages" :key="stage.stage" class="p-4">
              <div class="flex items-center space-x-2 mb-3">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold">{{ stage.stage }}</span>
                <span class="text-sm font-semibold text-gray-800">{{ stage.stage_name }}</span>
              </div>
              <div class="space-y-2 ml-8">
                <div
                  v-for="entry in stage.entries"
                  :key="entry.id"
                  class="flex items-start space-x-2 text-xs p-2 rounded-md"
                  :class="{
                    'bg-green-50': entry.result === 'PASS' || entry.result === 'OVERRIDE',
                    'bg-red-50': entry.result === 'FAIL',
                    'bg-yellow-50': entry.result === 'FLAG',
                    'bg-blue-50': entry.result === 'INFO',
                  }"
                >
                  <span
                    class="flex-shrink-0 px-1.5 py-0.5 rounded font-bold uppercase"
                    :class="{
                      'bg-green-100 text-green-700': entry.result === 'PASS' || entry.result === 'OVERRIDE',
                      'bg-red-100 text-red-700': entry.result === 'FAIL',
                      'bg-yellow-100 text-yellow-700': entry.result === 'FLAG',
                      'bg-blue-100 text-blue-700': entry.result === 'INFO',
                    }"
                  >{{ entry.result }}</span>
                  <span class="font-mono text-gray-600">{{ entry.rule_code }}</span>
                  <span class="text-gray-600 flex-1">{{ entry.detail?.message || entry.detail?.reason || JSON.stringify(entry.detail) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-else-if="claim?.status !== 'received'" class="card p-4 text-center">
          <button @click="loadAdjLog" class="text-sm text-primary-600 hover:underline">Load adjudication log</button>
        </div>
      </div>

      <!-- Right Column: Associations -->
      <div class="space-y-5">
        <!-- Member / Beneficiary Card -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Member</h3>
          <div v-if="claim.member" class="flex items-center space-x-3">
            <div class="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">
              {{ claim.member.first_name[0] }}{{ claim.member.surname[0] }}
            </div>
            <div>
              <router-link :to="`/members/${claim.member.id}`" class="text-sm font-bold text-primary-600 hover:underline">
                {{ claim.member.first_name }} {{ claim.member.surname }}
              </router-link>
              <p class="text-xs text-gray-500 font-mono">{{ claim.member.membership_number }}</p>
            </div>
          </div>
          <p v-else class="text-sm text-gray-400">No member associated</p>

          <div class="mt-4 pt-4 border-t border-gray-100">
            <p class="text-xs text-gray-500 mb-2 font-semibold uppercase tracking-wider">Beneficiary</p>
            <div v-if="claim.dependant" class="flex items-center space-x-3">
              <div class="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs">
                {{ claim.dependant.first_name[0] }}{{ claim.dependant.surname[0] }}
              </div>
              <div>
                <router-link
                  :to="`/members/${claim.member_id}/dependants/${claim.dependant.id}`"
                  class="text-sm font-medium text-primary-600 hover:underline"
                >{{ claim.dependant.first_name }} {{ claim.dependant.surname }}</router-link>
                <p class="text-xs text-gray-500 capitalize">{{ claim.dependant.dependant_relationship?.replace(/_/g, ' ') }}</p>
              </div>
            </div>
            <p v-else class="text-sm text-gray-400">Principal member</p>
          </div>
        </div>

        <!-- Provider Card -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Healthcare Provider</h3>
          <div v-if="claim.provider" class="space-y-2">
            <p class="text-sm font-bold text-gray-900">{{ claim.provider.trading_name }}</p>
            <p class="text-xs text-gray-500">Practice No: <span class="font-mono">{{ claim.provider.practice_number }}</span></p>
            <p class="text-xs text-gray-500 capitalize">{{ claim.provider.provider_type }} &bull; {{ claim.provider.speciality }}</p>
          </div>
          <p v-else class="text-sm text-gray-400">No provider associated</p>
        </div>

        <!-- Meta Info -->
        <div class="card p-6 bg-gray-50 border-dashed border-2">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Metadata</h3>
          <dl class="space-y-3">
            <div>
              <dt class="text-xs text-gray-500">Claim Type</dt>
              <dd class="text-sm font-medium capitalize">{{ claim.claim_type }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">Source</dt>
              <dd class="text-sm font-medium">Electronic (EDI)</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">System ID</dt>
              <dd class="text-sm font-mono text-xs text-gray-400">#{{ claim.id }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api, { formatCents, formatDate } from '@/utils/api'

const route = useRoute()
const authStore = useAuthStore()
const claimId = route.params.id

const claim = ref(null)
const loading = ref(true)
const rulesResults = ref([])
const adjLog = ref({})
const actionLoading = ref(false)

const canAdjudicate = computed(() =>
  ['super_admin', 'scheme_admin', 'claims_processor'].includes(authStore.user?.role)
)
const canOverride = computed(() =>
  ['super_admin', 'scheme_admin'].includes(authStore.user?.role)
)

async function loadClaim() {
  try {
    const r = await api.get(`/claims/${claimId}`)
    claim.value = r.data
  } catch (e) {
    console.error(e)
  }
}

async function loadRules() {
  actionLoading.value = true
  try {
    const r = await api.get(`/claims/${claimId}/rules`)
    rulesResults.value = r.data
  } catch (e) {
    console.error(e)
  } finally {
    actionLoading.value = false
  }
}

async function quickApprove() {
  actionLoading.value = true
  try {
    const approvedLines = claim.value.lines.map(l => ({
      line_id: l.id,
      approved_amount: l.billed_amount,
    }))
    const r = await api.post(`/claims/${claimId}/adjudicate`, { approved_lines: approvedLines })
    claim.value = r.data
  } catch (e) {
    console.error(e)
  } finally {
    actionLoading.value = false
  }
}

async function quickReject() {
  actionLoading.value = true
  try {
    const approvedLines = claim.value.lines.map(l => ({
      line_id: l.id,
      approved_amount: 0,
      rejection_reason_code: 'NC01',
      rejection_reason_text: 'Service not covered under plan option',
    }))
    const r = await api.post(`/claims/${claimId}/adjudicate`, { approved_lines: approvedLines })
    claim.value = r.data
  } catch (e) {
    console.error(e)
  } finally {
    actionLoading.value = false
  }
}

async function overrideClaim() {
  actionLoading.value = true
  try {
    const r = await api.post(`/claims/${claimId}/override`, {
      reason: 'Manual override by scheme administrator',
      override_status: 'approved',
    })
    claim.value = r.data
  } catch (e) {
    console.error(e)
  } finally {
    actionLoading.value = false
  }
}

async function loadAdjLog() {
  try {
    const r = await api.get(`/claims/${claimId}/adjudication-log`)
    adjLog.value = r.data
  } catch (e) {
    console.error(e)
  }
}

onMounted(async () => {
  loading.value = true
  await loadClaim()
  await loadAdjLog()
  loading.value = false
})
</script>
