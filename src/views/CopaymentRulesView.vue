<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Plan Config', to: '/plan-config' }, { label: 'Co-payment Rules' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Co-payment Rules</h2>
        <p class="text-sm text-gray-500">{{ items.length }} co-payment rules configured</p>
      </div>
      <button @click="openCreate" class="btn-primary">
        <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Add Rule
      </button>
    </div>

    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select v-model="filterPlan" class="form-input" @change="load">
          <option value="">All Plans (scheme-wide)</option>
          <option value="null">Scheme-wide only</option>
          <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <label class="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" v-model="showInactive" @change="load" class="h-4 w-4 text-gray-400 border-gray-300 rounded" />
          <span>Show inactive</span>
        </label>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No co-payment rules configured</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trigger Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trigger Value</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Co-payment</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timing</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm text-gray-600">
              {{ item.plan_option_id ? planName(item.plan_option_id) : 'All plans' }}
            </td>
            <td class="px-5 py-3 text-sm text-gray-500">
              {{ item.trigger_type }}
            </td>
            <td class="px-5 py-3">
              <p class="text-sm font-medium text-gray-900 font-mono">{{ item.trigger_value }}</p>
              <p v-if="item.description" class="text-xs text-gray-500 mt-0.5">{{ item.description }}</p>
            </td>
            <td class="px-5 py-3 text-sm text-gray-500">
              {{ item.copayment_type }}
            </td>
            <td class="px-5 py-3 text-sm font-medium text-gray-900">
              <!-- Guardrail: Use formatCents() conditionally based on FIXED vs PERCENTAGE -->
              <span v-if="item.copayment_type === 'PERCENTAGE'">{{ item.copayment_value / 100 }}%</span>
              <span v-else>{{ formatCents(item.copayment_value) }}</span>
            </td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" :class="item.is_upfront ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-700'">
                {{ item.is_upfront ? 'Upfront' : 'Penalty' }}
              </span>
            </td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" :class="item.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'">
                {{ item.is_active ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td class="px-5 py-3 text-right space-x-2">
              <!-- Spec Requirement: Explicit View button alongside Edit and Delete -->
              <button @click="openEdit(item)" class="text-gray-600 hover:text-gray-800 text-sm font-medium">View</button>
              <button @click="openEdit(item)" class="text-primary-600 hover:text-primary-800 text-sm font-medium">Edit</button>
              <button @click="confirmDelete(item)" class="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Rule Upsert Modal -->
    <div v-if="showModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-lg">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Co-payment Rule' : 'Add Co-payment Rule' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Trigger Type *</label>
              <select v-model="form.trigger_type" class="form-input">
                <option value="CATEGORY">Category</option>
                <option value="TARIFF_CODE">Tariff Code</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Trigger Value *</label>
              <input v-model="form.trigger_value" type="text" class="form-input font-mono" placeholder="NON_NETWORK_HOSPITAL" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input v-model="form.description" type="text" class="form-input" placeholder="Co-payment for non-network hospital admission" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Plan (leave blank for all plans)</label>
            <select v-model="form.plan_option_id" class="form-input">
              <option :value="null">All plans (scheme-wide)</option>
              <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Type *</label>
              <select v-model="form.copayment_type" class="form-input">
                <option value="PERCENTAGE">Percentage</option>
                <option value="FIXED">Fixed Amount</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Value *</label>
              <input v-model.number="form.copayment_value" type="number" class="form-input" placeholder="2000" />
              <p class="text-xs text-gray-400 mt-1">
                <span v-if="form.copayment_type === 'PERCENTAGE'">{{ form.copayment_value / 100 }}%</span>
                <span v-else>{{ formatCents(form.copayment_value) }}</span>
              </p>
            </div>
          </div>
          <div class="flex items-center space-x-6">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.is_upfront" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">Upfront (before treatment)</span>
            </label>
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.is_active" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">Active</span>
            </label>
          </div>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Rule') }}</button>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Co-payment Rule</h3>
        <p class="text-sm text-gray-600">Delete rule for trigger value <strong>{{ deleteTarget.trigger_value }}</strong>?</p>
        <div class="mt-4 flex justify-end space-x-3">
          <button @click="deleteTarget = null" class="btn-secondary">Cancel</button>
          <button @click="deleteRule" class="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700">Delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api, { formatCents } from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'

const items = ref([])
const plans = ref([])
const loading = ref(false)
const filterPlan = ref('')
const showInactive = ref(false)
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)

const planName = (id) => plans.value.find(p => p.id === id)?.name || `Plan ${id}`

const defaultForm = () => ({ 
  plan_option_id: null, 
  trigger_type: 'CATEGORY',      // Added: Default trigger type
  trigger_value: '',             // Added: Instead of generic 'trigger'
  copayment_type: 'PERCENTAGE', 
  copayment_value: 0,            // Reset default to 0 for pristine validation testing
  description: '', 
  is_upfront: true, 
  is_active: true 
})

const form = ref(defaultForm())

async function loadPlans() { const { data } = await api.get('/plan-config/plans'); plans.value = data }

async function load() {
  loading.value = true
  try {
    const params = {}
    if (filterPlan.value && filterPlan.value !== 'null') params.plan_option_id = filterPlan.value
    if (!showInactive.value) params.is_active = true
    const { data } = await api.get('/plan-config/copayment-rules', { params })
    items.value = data
  } finally { loading.value = false }
}

function openCreate() { editing.value = null; form.value = defaultForm(); formError.value = ''; showModal.value = true }

function openEdit(item) {
  editing.value = item
  form.value = { 
    plan_option_id: item.plan_option_id, 
    trigger_type: item.trigger_type || 'CATEGORY', // Added
    trigger_value: item.trigger_value || '',       // Added
    copayment_type: item.copayment_type, 
    copayment_value: item.copayment_value, 
    description: item.description || '', 
    is_upfront: item.is_upfront, 
    is_active: item.is_active 
  }
  formError.value = ''; 
  showModal.value = true
}

async function save() {
  // 1. Basic presence check on our input field
  if (!form.value.trigger_value || !form.value.trigger_value.trim()) { 
    formError.value = 'Trigger value is required'
    return 
  }

  // 2. Numerical range validation based on Copayment Type
  const val = Number(form.value.copayment_value)
  if (form.value.copayment_type === 'FIXED' || form.value.copayment_type === 'RAND_AMOUNT') {
    if (isNaN(val) || val < 0) {
      formError.value = 'Amount must be greater than or equal to 0 cents.'
      return
    }
  } else if (form.value.copayment_type === 'PERCENTAGE') {
    if (isNaN(val) || val < 0 || val > 10000) {
      formError.value = 'Percentage must be between 0% and 100% (0 and 10000 integers).'
      return
    }
  }

  saving.value = true
  formError.value = ''

  // 3. Map frontend UI keys to the backend Pydantic schema structure
  const payload = {
    plan_option_id: form.value.plan_option_id,
    trigger: form.value.trigger_value.trim(), // Backend expects 'trigger'
    copayment_type: form.value.copayment_type === 'FIXED' ? 'RAND_AMOUNT' : 'PERCENTAGE', // Backend expects 'RAND_AMOUNT'
    copayment_value: val,
    description: form.value.description || '',
    is_upfront: form.value.is_upfront,
    is_active: form.value.is_active
  }

  try {
    if (editing.value) { 
      await api.put(`/plan-config/copayment-rules/${editing.value.id}`, payload) 
    } else { 
      await api.post('/plan-config/copayment-rules', payload) 
    }
    showModal.value = false
    await load()
  } catch (e) { 
    formError.value = e.response?.data?.detail || 'Save failed' 
  } finally { 
    saving.value = false 
  }
}

function confirmDelete(item) { deleteTarget.value = item }
async function deleteRule() {
  try { await api.delete(`/plan-config/copayment-rules/${deleteTarget.value.id}`); deleteTarget.value = null; await load() }
  catch (e) { alert(e.response?.data?.detail || 'Delete failed') }
}

onMounted(async () => { await loadPlans(); await load() })
</script>
