<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex items-center space-x-3">
      <button @click="$router.push('/chronic')" class="btn-secondary text-sm">
        <svg class="-ml-1 mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back
      </button>
      <h2 class="text-lg font-semibold text-gray-900">Chronic Registration #{{ regId }}</h2>
      <span v-if="reg" :class="`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium ${statusClass(reg.status)}`">
        {{ reg.status }}
      </span>
    </div>

    <div v-if="loading" class="p-12 text-center">
      <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    </div>

    <div v-else-if="reg" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Main info -->
      <div class="lg:col-span-2 space-y-5">
        <!-- Details card -->
        <div class="card p-6 space-y-4">
          <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Registration Details</h3>
          <dl class="grid grid-cols-2 gap-4">
            <div>
              <dt class="text-xs text-gray-500">Member</dt>
              <dd class="text-sm font-medium text-gray-900">
                <router-link v-if="reg.member" :to="`/members/${reg.member.id}`" class="text-primary-600 hover:underline">
                  {{ reg.member.first_name }} {{ reg.member.surname }}
                </router-link>
                <span v-else>Member #{{ reg.member_id }}</span>
              </dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">ICD-10 Code</dt>
              <dd class="text-sm font-mono text-gray-900">{{ reg.icd10?.code || '-' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">CDL Condition</dt>
              <dd class="text-sm font-medium text-gray-900">{{ reg.icd10?.cdl_condition_name?.replace(/_/g, ' ') || '-' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">PMB Benefit</dt>
              <dd class="text-sm font-medium text-gray-900">
                <span :class="reg.is_pmb ? 'text-blue-700' : 'text-gray-500'">{{ reg.is_pmb ? 'Yes' : 'No' }}</span>
              </dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">Application Date</dt>
              <dd class="text-sm text-gray-900">{{ reg.application_date }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">Decision Date</dt>
              <dd class="text-sm text-gray-900">{{ reg.decision_date || 'Pending' }}</dd>
            </div>
            <div v-if="reg.expiry_date">
              <dt class="text-xs text-gray-500">Expiry Date</dt>
              <dd class="text-sm text-gray-900">{{ reg.expiry_date }}</dd>
            </div>
          </dl>
          <div v-if="reg.notes">
            <dt class="text-xs text-gray-500 mb-1">Notes</dt>
            <dd class="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{{ reg.notes }}</dd>
          </div>
        </div>

        <!-- Approved medicines (if approved) -->
        <div v-if="reg.status === 'APPROVED' && approvedMedicines.length" class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Approved Medicines</h3>
          <ul class="space-y-2">
            <li v-for="med in approvedMedicines" :key="med" class="flex items-center space-x-2 text-sm text-gray-700">
              <svg class="h-4 w-4 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
              </svg>
              <span>NAPPI #{{ med }}</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- Decision panel (right column) -->
      <div class="space-y-5">
        <div v-if="canDecide && reg.status === 'PENDING'" class="card p-6 border-2 border-primary-100">
          <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Decision</h3>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Decision</label>
              <select v-model="decision.status" class="form-input w-full">
                <option value="APPROVED">Approve</option>
                <option value="DECLINED">Decline</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea v-model="decision.notes" class="form-input w-full" rows="3" placeholder="Decision notes..."></textarea>
            </div>
            <div v-if="decisionError" class="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{{ decisionError }}</div>
            <button @click="submitDecision" :disabled="deciding" class="btn-primary w-full">
              {{ deciding ? 'Saving...' : `${decision.status === 'APPROVED' ? 'Approve' : 'Decline'} Registration` }}
            </button>
          </div>
        </div>

        <div v-else-if="reg.status !== 'PENDING'" class="card p-6 bg-gray-50">
          <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Decision Summary</h3>
          <dl class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-500">Status</span>
              <span :class="`font-medium ${reg.status === 'APPROVED' ? 'text-green-700' : 'text-red-700'}`">{{ reg.status }}</span>
            </div>
            <div v-if="reg.decision_date" class="flex justify-between">
              <span class="text-gray-500">Date</span>
              <span class="font-medium text-gray-900">{{ reg.decision_date }}</span>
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
import api from '@/utils/api'

const route = useRoute()
const authStore = useAuthStore()
const regId = route.params.id
const reg = ref(null)
const loading = ref(false)
const deciding = ref(false)
const decisionError = ref('')

const decision = ref({ status: 'APPROVED', notes: '' })

const canDecide = computed(() => {
  return ['super_admin', 'scheme_admin', 'claims_processor'].includes(authStore.user?.role)
})

const approvedMedicines = computed(() => {
  if (!reg.value?.approved_medicines) return []
  try {
    return JSON.parse(reg.value.approved_medicines)
  } catch {
    return []
  }
})

function statusClass(status) {
  return {
    PENDING:  'bg-yellow-100 text-yellow-800',
    APPROVED: 'bg-green-100 text-green-800',
    DECLINED: 'bg-red-100 text-red-800',
    EXPIRED:  'bg-gray-100 text-gray-600',
  }[status] || 'bg-gray-100 text-gray-600'
}

async function submitDecision() {
  decisionError.value = ''
  deciding.value = true
  try {
    const res = await api.patch(`/chronic-registrations/${regId}`, decision.value)
    reg.value = res.data
  } catch (e) {
    decisionError.value = e.response?.data?.detail || 'Decision failed'
  } finally {
    deciding.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const res = await api.get(`/chronic-registrations/${regId}`)
    reg.value = res.data
  } finally {
    loading.value = false
  }
})
</script>
