<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
  <div v-else-if="!auth" class="text-center py-16 text-gray-500">Authorisation not found.</div>
  <div v-else class="space-y-5">
    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/authorisations" class="hover:text-primary-600">Authorisations</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <span class="text-gray-900 font-medium">Auth {{ auth.auth_number }}</span>
    </nav>

    <!-- Auth Header -->
    <div class="card p-6">
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-4">
          <div class="h-16 w-16 rounded-full bg-primary-100 flex items-center justify-center">
            <svg class="h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <div class="flex items-center space-x-3">
              <h2 class="text-xl font-bold text-gray-900">{{ auth.auth_number }}</h2>
              <span :class="`badge-${auth.status}`">{{ auth.status }}</span>
              <span class="text-sm text-gray-500 capitalize">{{ auth.auth_type?.replace(/_/g, ' ') }}</span>
            </div>
            <p class="text-sm text-gray-500 mt-1">
              Created on {{ formatDate(auth.created_at) }}
            </p>
          </div>
        </div>
        <div class="flex space-x-2">
          <div v-if="auth.status === 'pending' && canApprove" class="flex space-x-3">
            <button @click="approveAuth" :disabled="actionLoading" class="btn-success text-sm">
              {{ actionLoading ? 'Processing...' : 'Approve' }}
            </button>
            <button @click="showDeclineModal = true" :disabled="actionLoading" class="btn-danger text-sm">Decline</button>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Left Column -->
      <div class="lg:col-span-2 space-y-5">
        <!-- Main Details -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Authorisation Details</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p class="text-xs text-gray-500">Auth Type</p>
              <p class="text-sm font-medium capitalize">{{ auth.auth_type?.replace(/_/g, ' ') }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Approved Days</p>
              <p class="text-sm font-medium">{{ auth.approved_days || '-' }}</p>
            </div>
            <div v-if="auth.icd10_codes?.length">
              <p class="text-xs text-gray-500">ICD-10 Codes</p>
              <div class="flex flex-wrap gap-1 mt-1">
                <span v-for="code in auth.icd10_codes" :key="code" class="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-mono">
                  {{ code }}
                </span>
              </div>
            </div>
          </div>
          
          <div v-if="auth.clinical_notes" class="mt-6 p-4 bg-gray-50 rounded-lg">
            <p class="text-xs text-gray-500 mb-1 font-semibold uppercase tracking-tight">Clinical Notes</p>
            <p class="text-sm text-gray-700 whitespace-pre-wrap">{{ auth.clinical_notes }}</p>
          </div>
        </div>

        <!-- Auth Lines -->
        <div class="card overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-200">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Requested Items / Services</h3>
          </div>
          <div v-if="!auth.lines?.length" class="p-6 text-center text-gray-400 text-sm">No items requested</div>
          <div v-else class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tariff Code</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                  <th class="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Requested</th>
                  <th class="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Approved</th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-100">
                <tr v-for="line in auth.lines" :key="line.id">
                  <td class="px-6 py-4 whitespace-nowrap font-mono text-sm text-gray-900">{{ line.tariff_code }}</td>
                  <td class="px-6 py-4 text-sm text-gray-700">{{ line.description || '-' }}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-center font-medium text-gray-900">{{ line.quantity_requested }}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-center">
                    <span v-if="line.quantity_approved !== null" class="font-bold text-green-700">{{ line.quantity_approved }}</span>
                    <span v-else class="text-gray-400">-</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Right Column -->
      <div class="space-y-5">
        <!-- Member / Beneficiary Card -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Member</h3>
          <div v-if="auth.member" class="flex items-center space-x-3">
            <div class="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">
              {{ auth.member.first_name[0] }}{{ auth.member.surname[0] }}
            </div>
            <div>
              <router-link :to="`/members/${auth.member.id}`" class="text-sm font-bold text-primary-600 hover:underline">
                {{ auth.member.first_name }} {{ auth.member.surname }}
              </router-link>
              <p class="text-xs text-gray-500 font-mono">{{ auth.member.membership_number }}</p>
            </div>
          </div>
          <p v-else class="text-sm text-gray-400">No member associated</p>

          <div class="mt-4 pt-4 border-t border-gray-100">
            <p class="text-xs text-gray-500 mb-2 font-semibold uppercase tracking-wider">Beneficiary</p>
            <div v-if="auth.dependant" class="flex items-center space-x-3">
              <div class="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs">
                {{ auth.dependant.first_name[0] }}{{ auth.dependant.surname[0] }}
              </div>
              <div>
                <router-link
                  :to="`/members/${auth.member_id}/dependants/${auth.dependant.id}`"
                  class="text-sm font-medium text-primary-600 hover:underline"
                >{{ auth.dependant.first_name }} {{ auth.dependant.surname }}</router-link>
                <p class="text-xs text-gray-500 capitalize">{{ auth.dependant.dependant_relationship?.replace(/_/g, ' ') }}</p>
              </div>
            </div>
            <p v-else class="text-sm text-gray-400">Principal member</p>
          </div>
        </div>

        <!-- Provider Card -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Requesting Provider</h3>
          <div v-if="auth.requesting_provider" class="space-y-2">
            <p class="text-sm font-bold text-gray-900">{{ auth.requesting_provider.trading_name }}</p>
            <p class="text-xs text-gray-500">Practice No: <span class="font-mono">{{ auth.requesting_provider.practice_number }}</span></p>
            <p class="text-xs text-gray-500 capitalize">{{ auth.requesting_provider.provider_type }}</p>
          </div>
          <p v-else class="text-sm text-gray-400">No provider associated</p>
        </div>

        <!-- History/Audit -->
        <div class="card p-6 bg-gray-50 border-dashed border-2">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Metadata</h3>
          <dl class="space-y-3">
            <div>
              <dt class="text-xs text-gray-500">Auth Status</dt>
              <dd class="mt-1"><span :class="`badge-${auth.status}`">{{ auth.status }}</span></dd>
            </div>
            <div v-if="auth.declined_reason">
              <dt class="text-xs text-gray-500 text-red-600">Decline Reason</dt>
              <dd class="text-sm text-red-700 font-medium">{{ auth.declined_reason }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">System ID</dt>
              <dd class="text-sm font-mono text-xs text-gray-400">#{{ auth.id }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>

    <!-- Decline Modal -->
    <div v-if="showDeclineModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Decline Authorisation</h3>
        <div class="space-y-4">
          <div>
            <label class="form-label">Reason *</label>
            <textarea v-model="declineReason" rows="3" required class="form-input" placeholder="Reason for declining..."></textarea>
          </div>
          <div class="flex justify-end space-x-3">
            <button @click="showDeclineModal = false" class="btn-secondary">Cancel</button>
            <button @click="declineAuth" :disabled="!declineReason || actionLoading" class="btn-danger">Decline</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api, { formatDate } from '@/utils/api'

const route = useRoute()
const authStore = useAuthStore()
const authId = route.params.id

const auth = ref(null)
const loading = ref(true)
const actionLoading = ref(false)
const showDeclineModal = ref(false)
const declineReason = ref('')

const canApprove = computed(() =>
  ['super_admin', 'scheme_admin', 'authorisation_officer'].includes(authStore.user?.role)
)

async function loadAuth() {
  try {
    const r = await api.get(`/authorisations/${authId}`)
    auth.value = r.data
  } catch (e) {
    console.error(e)
  }
}

async function approveAuth() {
  actionLoading.value = true
  try {
    const r = await api.post(`/authorisations/${authId}/approve`, { approved_days: 3 })
    auth.value = r.data
  } catch (e) {
    console.error(e)
  } finally {
    actionLoading.value = false
  }
}

async function declineAuth() {
  actionLoading.value = true
  try {
    const r = await api.post(`/authorisations/${authId}/decline`, { reason: declineReason.value })
    auth.value = r.data
    showDeclineModal.value = false
    declineReason.value = ''
  } catch (e) {
    console.error(e)
  } finally {
    actionLoading.value = false
  }
}

onMounted(async () => {
  loading.value = true
  await loadAuth()
  loading.value = false
})
</script>
