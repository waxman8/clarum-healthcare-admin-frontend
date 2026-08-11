<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Recovery Cases</h2>
        <p class="text-sm text-gray-500">{{ total }} cases found</p>
      </div>
      <button @click="openCreateModal" class="btn-primary flex items-center">
        <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        New Recovery Case
      </button>
    </div>

    <!-- Filters -->
    <div class="card p-4 space-y-3">
      <div class="flex flex-wrap items-center gap-4">
        <!-- Type Filter -->
        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Type:</label>
          <select v-model="typeFilter" @change="load(1)" class="form-input text-sm py-1.5">
            <option value="">All Types</option>
            <option value="COB">COB (Coordination of Benefits)</option>
            <option value="RAF">RAF (Road Accident Fund)</option>
            <option value="COIDA">COIDA (Compensation Fund)</option>
          </select>
        </div>

        <!-- Status Filter -->
        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Status:</label>
          <select v-model="statusFilter" @change="load(1)" class="form-input text-sm py-1.5">
            <option value="">All Statuses</option>
            <option value="IDENTIFIED">Identified</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="PARTIALLY_RECEIVED">Partially Received</option>
            <option value="RECEIVED">Received</option>
            <option value="DECLINED">Declined</option>
            <option value="WRITTEN_OFF">Written Off</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>

      <div v-else-if="!cases.length" class="p-12 text-center text-gray-400 text-sm">
        No recovery cases found
      </div>

      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case ID</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Third Party</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reference</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Expected</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Recovered</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Outstanding</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="c in cases" :key="c.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-mono text-gray-900">#{{ c.id }}</td>
            <td class="px-5 py-3 text-sm">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                {{ c.recovery_type }}
              </span>
            </td>
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ c.third_party_name }}</td>
            <td class="px-5 py-3 text-sm text-gray-500">{{ c.third_party_reference || '-' }}</td>
            <td class="px-5 py-3 text-sm text-right text-gray-900 font-mono">{{ formatCents(c.expected_cents) }}</td>
            <td class="px-5 py-3 text-sm text-right text-green-700 font-mono">{{ formatCents(c.recovered_cents) }}</td>
            <td class="px-5 py-3 text-sm text-right text-amber-700 font-mono">{{ formatCents(c.outstanding_cents) }}</td>
            <td class="px-5 py-3 text-sm">
              <span :class="statusBadgeClass(c.status)">
                {{ c.status.replace(/_/g, ' ') }}
              </span>
            </td>
            <td class="px-5 py-3 text-right text-sm">
              <button @click="router.push(`/recovery-cases/${c.id}`)" class="text-primary-600 hover:text-primary-900 font-medium">
                View
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div v-if="pages > 1" class="px-5 py-3 border-t border-gray-200 flex items-center justify-between">
        <p class="text-xs text-gray-500">Page {{ page }} of {{ pages }}</p>
        <div class="space-x-2">
          <button @click="load(page - 1)" :disabled="page <= 1" class="btn-secondary text-xs py-1 px-3 disabled:opacity-50">
            Previous
          </button>
          <button @click="load(page + 1)" :disabled="page >= pages" class="btn-secondary text-xs py-1 px-3 disabled:opacity-50">
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Create Case Modal -->
    <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div class="flex justify-between items-center border-b pb-3">
          <h3 class="text-lg font-semibold text-gray-900">New Recovery Case</h3>
          <button @click="showModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form @submit.prevent="submitCreate" class="space-y-4">
          <div>
            <label class="form-label">Recovery Type</label>
            <select v-model="form.recovery_type" required class="form-input w-full">
              <option value="COB">COB - Coordination of Benefits</option>
              <option value="RAF">RAF - Road Accident Fund</option>
              <option value="COIDA">COIDA - Compensation Fund</option>
            </select>
          </div>

          <div>
            <label class="form-label">Third Party Name</label>
            <input v-model="form.third_party_name" required type="text" placeholder="e.g. Discovery Health / RAF" class="form-input w-full" />
          </div>

          <div>
            <label class="form-label">Third Party Reference (Optional)</label>
            <input v-model="form.third_party_reference" type="text" placeholder="e.g. REF-2026-99" class="form-input w-full" />
          </div>

          <div>
            <label class="form-label">Expected Recovery Amount (ZAR)</label>
            <input v-model.number="form.expected_rand" required type="number" step="0.01" min="0.01" placeholder="0.00" class="form-input w-full" />
          </div>

          <div v-if="error" class="text-xs text-red-600 bg-red-50 p-2.5 rounded border border-red-200">
            {{ error }}
          </div>

          <div class="flex justify-end space-x-3 pt-2">
            <button type="button" @click="showModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="submitting" class="btn-primary">
              {{ submitting ? 'Creating...' : 'Create Case' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api, { formatCents, statusBadgeClass } from '@/utils/api'

const router = useRouter()

const cases = ref([])
const total = ref(0)
const page = ref(1)
const pages = ref(1)
const loading = ref(false)

const typeFilter = ref('')
const statusFilter = ref('')

const showModal = ref(false)
const submitting = ref(false)
const error = ref('')

const form = ref({
  recovery_type: 'COB',
  third_party_name: '',
  third_party_reference: '',
  expected_rand: null,
})

async function load(targetPage = 1) {
  page.value = targetPage
  loading.value = true
  try {
    const params = { page: page.value, page_size: 25 }
    if (typeFilter.value) params.recovery_type = typeFilter.value
    if (statusFilter.value) params.status = statusFilter.value

    const res = await api.get('/recovery-cases', { params })
    cases.value = res.data.items
    total.value = res.data.total
    pages.value = res.data.pages
  } catch (err) {
    console.error('Failed to load recovery cases', err)
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  form.value = {
    recovery_type: 'COB',
    third_party_name: '',
    third_party_reference: '',
    expected_rand: null,
  }
  error.value = ''
  showModal.value = true
}

async function submitCreate() {
  error.value = ''
  if (!form.value.expected_rand || form.value.expected_rand <= 0) {
    error.value = 'Valid expected recovery amount is required'
    return
  }

  submitting.value = true
  try {
    const payload = {
      recovery_type: form.value.recovery_type,
      third_party_name: form.value.third_party_name,
      third_party_reference: form.value.third_party_reference || null,
      expected_cents: Math.round(form.value.expected_rand * 100),
    }

    const res = await api.post('/recovery-cases', payload)
    showModal.value = false
    router.push(`/recovery-cases/${res.data.id}`)
  } catch (err) {
    error.value = err.response?.data?.detail || 'Failed to create recovery case'
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  load()
})
</script>
