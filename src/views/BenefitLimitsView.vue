<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Plan Config', to: '/plan-config' }, { label: 'Benefit Limits' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Benefit Limits</h2>
        <p class="text-sm text-gray-500">{{ total }} benefit limit{{ total !== 1 ? 's' : '' }}</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="benefit_limit" title="Benefit Limits Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Limit
        </button>
      </div>
    </div>

    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select v-model="filterPlan" class="form-input" @change="load">
          <option value="">All Plans</option>
          <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <select v-model="filterYear" class="form-input" @change="load">
          <option value="">All Years</option>
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No benefit limits found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Benefit Category</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Limit</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm text-gray-700">{{ planName(item.plan_option_id) }}</td>
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ item.benefit_category }}</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.limit_type }}</td>
            <td class="px-5 py-3 text-sm font-medium text-gray-900">
              <span v-if="item.limit_type === 'RAND'">{{ formatCents(item.limit_value) }}</span>
              <span v-else-if="item.limit_type === 'VISITS'">{{ item.limit_value }} visits</span>
              <span v-else>Unlimited</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.benefit_year }}</td>
            <td class="px-5 py-3 text-right">
              <button @click="openEdit(item)" class="text-primary-600 hover:text-primary-800 text-sm font-medium mr-3">Edit</button>
              <button @click="confirmDelete(item)" class="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="pages > 1" class="flex items-center justify-between">
      <p class="text-sm text-gray-500">Page {{ page }} of {{ pages }} ({{ total }} total)</p>
      <div class="flex space-x-2">
        <button @click="page--; load()" :disabled="page === 1" class="btn-secondary disabled:opacity-40">Previous</button>
        <button @click="page++; load()" :disabled="page >= pages" class="btn-secondary disabled:opacity-40">Next</button>
      </div>
    </div>

    <div v-if="showModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Benefit Limit' : 'Add Benefit Limit' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div v-if="!editing">
            <label class="block text-sm font-medium text-gray-700 mb-1">Plan Option *</label>
            <select v-model="form.plan_option_id" class="form-input">
              <option value="">Select plan</option>
              <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Benefit Category *</label>
            <select v-model="form.benefit_category" class="form-input">
              <option value="">Select</option>
              <option value="HOSPITAL">Hospital</option>
              <option value="DAY_TO_DAY">Day-to-Day</option>
              <option value="SAVINGS">Savings</option>
              <option value="CHRONIC">Chronic</option>
              <option value="ONCOLOGY">Oncology</option>
              <option value="WELLNESS">Wellness</option>
              <option value="PMB_RISK">PMB Risk</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Limit Type *</label>
              <select v-model="form.limit_type" class="form-input">
                <option value="RAND">Rand Amount</option>
                <option value="VISITS">Visits</option>
                <option value="UNLIMITED">Unlimited</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Limit Value *</label>
              <input v-model.number="form.limit_value" type="number" class="form-input" placeholder="0" />
              <p v-if="form.limit_type === 'RAND'" class="text-xs text-gray-400 mt-1">{{ formatCents(form.limit_value) }}</p>
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Benefit Year *</label>
            <select v-model.number="form.benefit_year" class="form-input">
              <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Limit') }}</button>
        </div>
      </div>
    </div>

    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Benefit Limit</h3>
        <p class="text-sm text-gray-600">Delete the <strong>{{ deleteTarget.benefit_category }}</strong> limit for {{ planName(deleteTarget.plan_option_id) }}?</p>
        <div class="mt-4 flex justify-end space-x-3">
          <button @click="deleteTarget = null" class="btn-secondary">Cancel</button>
          <button @click="deleteLimit" class="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700">Delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api, { formatCents } from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import AuditLogButton from '@/components/AuditLogButton.vue'

const items = ref([])
const plans = ref([])
const total = ref(0)
const page = ref(1)
const pages = ref(1)
const loading = ref(false)
const filterPlan = ref('')
const filterYear = ref('')
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)
const years = [2024, 2025, 2026, 2027]

const planName = (id) => plans.value.find(p => p.id === id)?.name || `Plan ${id}`

const defaultForm = () => ({ plan_option_id: '', benefit_category: '', limit_type: 'RAND', limit_value: 0, applied_value: 0, benefit_year: 2026 })
const form = ref(defaultForm())

async function loadPlans() {
  const { data } = await api.get('/plan-config/plans')
  plans.value = data
}

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, page_size: 50 }
    if (filterPlan.value) params.plan_option_id = filterPlan.value
    if (filterYear.value) params.benefit_year = filterYear.value
    const { data } = await api.get('/plan-config/benefit-limits', { params })
    items.value = data.items; total.value = data.total; pages.value = data.pages
  } finally { loading.value = false }
}

function openCreate() { editing.value = null; form.value = defaultForm(); formError.value = ''; showModal.value = true }
function openEdit(item) {
  editing.value = item
  form.value = { plan_option_id: item.plan_option_id, benefit_category: item.benefit_category, limit_type: item.limit_type, limit_value: item.limit_value, applied_value: item.applied_value, benefit_year: item.benefit_year }
  formError.value = ''; showModal.value = true
}

async function save() {
  if (!form.value.benefit_category) { formError.value = 'Benefit category is required'; return }
  if (!editing.value && !form.value.plan_option_id) { formError.value = 'Plan is required'; return }
  saving.value = true; formError.value = ''
  try {
    if (editing.value) { await api.put(`/plan-config/benefit-limits/${editing.value.id}`, form.value) }
    else { await api.post('/plan-config/benefit-limits', form.value) }
    showModal.value = false; await load()
  } catch (e) { formError.value = e.response?.data?.detail || 'Save failed' }
  finally { saving.value = false }
}

function confirmDelete(item) { deleteTarget.value = item }
async function deleteLimit() {
  try { await api.delete(`/plan-config/benefit-limits/${deleteTarget.value.id}`); deleteTarget.value = null; await load() }
  catch (e) { alert(e.response?.data?.detail || 'Delete failed') }
}

onMounted(async () => { await loadPlans(); await load() })
</script>
