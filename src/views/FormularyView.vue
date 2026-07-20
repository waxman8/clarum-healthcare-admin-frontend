<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Plan Config', to: '/plan-config' }, { label: 'Formulary' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Formulary</h2>
        <p class="text-sm text-gray-500">{{ total }} formulary entries</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="formulary" title="Formulary Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Entry
        </button>
      </div>
    </div>

    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <select v-model="filterPlan" class="form-input" @change="load">
          <option value="">All Plans</option>
          <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <select v-model="filterType" class="form-input" @change="load">
          <option value="">All Types</option>
          <option value="CHRONIC">Chronic</option>
          <option value="ACUTE">Acute</option>
          <option value="ONCOLOGY">Oncology</option>
          <option value="RADIOLOGY">Radiology</option>
          <option value="PATHOLOGY">Pathology</option>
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
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No formulary entries found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">NAPPI / Tariff</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CDL Condition</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Covered</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Preferred</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm text-gray-700">{{ planName(item.plan_option_id) }}</td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" :class="typeClass(item.formulary_type)">{{ item.formulary_type }}</span>
            </td>
            <td class="px-5 py-3 text-sm font-mono text-gray-700">{{ item.nappi_code_id ? `NAPPI #${item.nappi_code_id}` : (item.tariff_code_id ? `Tariff #${item.tariff_code_id}` : '-') }}</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.cdl_condition || '-' }}</td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" :class="item.is_covered ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'">{{ item.is_covered ? 'Yes' : 'No' }}</span>
            </td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" :class="item.is_preferred ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'">{{ item.is_preferred ? 'Preferred' : 'Generic' }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.effective_year }}</td>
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
      <div class="bg-white rounded-lg shadow-xl w-full max-w-lg">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Formulary Entry' : 'Add Formulary Entry' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div v-if="!editing" class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Plan *</label>
              <select v-model="form.plan_option_id" class="form-input">
                <option value="">Select plan</option>
                <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Type *</label>
              <select v-model="form.formulary_type" class="form-input">
                <option value="">Select</option>
                <option value="CHRONIC">Chronic</option>
                <option value="ACUTE">Acute</option>
                <option value="ONCOLOGY">Oncology</option>
                <option value="RADIOLOGY">Radiology</option>
                <option value="PATHOLOGY">Pathology</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">NAPPI Code ID</label>
              <input v-model.number="form.nappi_code_id" type="number" class="form-input" placeholder="Optional" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Tariff Code ID</label>
              <input v-model.number="form.tariff_code_id" type="number" class="form-input" placeholder="Optional" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">CDL Condition</label>
            <input v-model="form.cdl_condition" type="text" class="form-input" placeholder="e.g. HYPERTENSION" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Reference Price (cents)</label>
              <input v-model.number="form.reference_price_cents" type="number" class="form-input" placeholder="0" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Non-formulary copay %</label>
              <input v-model.number="form.copayment_if_non_formulary_pct" type="number" class="form-input" placeholder="20" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Effective Year *</label>
            <select v-model.number="form.effective_year" class="form-input">
              <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>
          <div class="flex items-center space-x-6">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.is_covered" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">Covered</span>
            </label>
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.is_preferred" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">Preferred (vs generic)</span>
            </label>
          </div>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Entry') }}</button>
        </div>
      </div>
    </div>

    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Formulary Entry</h3>
        <p class="text-sm text-gray-600">Delete this formulary entry for {{ planName(deleteTarget.plan_option_id) }}?</p>
        <div class="mt-4 flex justify-end space-x-3">
          <button @click="deleteTarget = null" class="btn-secondary">Cancel</button>
          <button @click="deleteEntry" class="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700">Delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import AuditLogButton from '@/components/AuditLogButton.vue'

const items = ref([])
const plans = ref([])
const total = ref(0)
const page = ref(1)
const pages = ref(1)
const loading = ref(false)
const filterPlan = ref('')
const filterType = ref('')
const filterYear = ref('')
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)
const years = [2024, 2025, 2026, 2027]

const planName = (id) => plans.value.find(p => p.id === id)?.name || `Plan ${id}`
const typeClass = (t) => {
  const map = { CHRONIC: 'bg-purple-100 text-purple-800', ACUTE: 'bg-blue-100 text-blue-800', ONCOLOGY: 'bg-red-100 text-red-800', RADIOLOGY: 'bg-yellow-100 text-yellow-800', PATHOLOGY: 'bg-green-100 text-green-800' }
  return map[t] || 'bg-gray-100 text-gray-600'
}

const defaultForm = () => ({ plan_option_id: '', formulary_type: '', nappi_code_id: null, tariff_code_id: null, cdl_condition: '', is_covered: true, is_preferred: true, reference_price_cents: null, copayment_if_non_formulary_pct: 20, effective_year: 2026 })
const form = ref(defaultForm())

async function loadPlans() { const { data } = await api.get('/plan-config/plans'); plans.value = data }

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, page_size: 20 }
    if (filterPlan.value) params.plan_option_id = filterPlan.value
    if (filterType.value) params.formulary_type = filterType.value
    if (filterYear.value) params.effective_year = filterYear.value
    const { data } = await api.get('/plan-config/formulary', { params })
    items.value = data.items; total.value = data.total; pages.value = data.pages
  } finally { loading.value = false }
}

function openCreate() { editing.value = null; form.value = defaultForm(); formError.value = ''; showModal.value = true }
function openEdit(item) {
  editing.value = item
  form.value = { plan_option_id: item.plan_option_id, formulary_type: item.formulary_type, nappi_code_id: item.nappi_code_id, tariff_code_id: item.tariff_code_id, cdl_condition: item.cdl_condition || '', is_covered: item.is_covered, is_preferred: item.is_preferred, reference_price_cents: item.reference_price_cents, copayment_if_non_formulary_pct: item.copayment_if_non_formulary_pct, effective_year: item.effective_year }
  formError.value = ''; showModal.value = true
}

async function save() {
  if (!editing.value && (!form.value.plan_option_id || !form.value.formulary_type)) { formError.value = 'Plan and type are required'; return }
  saving.value = true; formError.value = ''
  try {
    const payload = { ...form.value }
    if (!payload.cdl_condition) payload.cdl_condition = null
    if (!payload.nappi_code_id) payload.nappi_code_id = null
    if (!payload.tariff_code_id) payload.tariff_code_id = null
    if (editing.value) { await api.put(`/plan-config/formulary/${editing.value.id}`, payload) }
    else { await api.post('/plan-config/formulary', payload) }
    showModal.value = false; await load()
  } catch (e) { formError.value = e.response?.data?.detail || 'Save failed' }
  finally { saving.value = false }
}

function confirmDelete(item) { deleteTarget.value = item }
async function deleteEntry() {
  try { await api.delete(`/plan-config/formulary/${deleteTarget.value.id}`); deleteTarget.value = null; await load() }
  catch (e) { alert(e.response?.data?.detail || 'Delete failed') }
}

onMounted(async () => { await loadPlans(); await load() })
</script>
