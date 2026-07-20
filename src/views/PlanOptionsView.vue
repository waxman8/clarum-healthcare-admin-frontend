<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Plan Config', to: '/plan-config' }, { label: 'Plan Options' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Plan Options</h2>
        <p class="text-sm text-gray-500">{{ items.length }} plan option{{ items.length !== 1 ? 's' : '' }} for this scheme</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="plan_option" title="Plan Options Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Plan
        </button>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No plan options configured</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Premium</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hospital</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Day-to-Day</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tariff %</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ item.name }}</td>
            <td class="px-5 py-3 font-mono text-sm text-gray-600">{{ item.code }}</td>
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ formatCents(item.monthly_premium) }}</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.hospital_network || '-' }}</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.day_to_day_type || '-' }}</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.tariff_multiplier }}%</td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" :class="item.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'">
                {{ item.is_active ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td class="px-5 py-3 text-right">
              <button @click="openEdit(item)" class="text-primary-600 hover:text-primary-800 text-sm font-medium mr-3">Edit</button>
              <button @click="confirmDelete(item)" class="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="showModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-lg">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Plan Option' : 'Add Plan Option' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Plan Name *</label>
              <input v-model="form.name" type="text" class="form-input" placeholder="Comprehensive Plus" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Code *</label>
              <input v-model="form.code" type="text" class="form-input" :disabled="!!editing" placeholder="COMP_PLUS" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Monthly Premium (cents) *</label>
            <input v-model.number="form.monthly_premium" type="number" class="form-input" placeholder="350000" />
            <p class="text-xs text-gray-400 mt-1">{{ formatCents(form.monthly_premium) }}</p>
          </div>
          <div class="grid grid-cols-3 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Hospital Network</label>
              <select v-model="form.hospital_network" class="form-input">
                <option value="OPEN">Open</option>
                <option value="PRIME">Prime</option>
                <option value="COMPACT">Compact</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Day-to-Day</label>
              <select v-model="form.day_to_day_type" class="form-input">
                <option value="NONE">None</option>
                <option value="LIMIT">Limit</option>
                <option value="SAVINGS">Savings</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Tariff % *</label>
              <input v-model.number="form.tariff_multiplier" type="number" class="form-input" placeholder="100" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Benefit Year</label>
            <input v-model.number="form.benefit_year" type="number" class="form-input" placeholder="2026" />
          </div>
          <div class="flex items-center space-x-6">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.care_coordination_required" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">Care coordination required</span>
            </label>
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.gp_referral_required" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">GP referral required</span>
            </label>
          </div>
          <label class="flex items-center space-x-2 cursor-pointer">
            <input type="checkbox" v-model="form.is_active" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
            <span class="text-sm text-gray-700">Active</span>
          </label>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Plan') }}</button>
        </div>
      </div>
    </div>

    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Plan Option</h3>
        <p class="text-sm text-gray-600">Delete plan <strong>{{ deleteTarget.name }}</strong>? This cannot be undone and may affect existing members.</p>
        <div class="mt-4 flex justify-end space-x-3">
          <button @click="deleteTarget = null" class="btn-secondary">Cancel</button>
          <button @click="deletePlan" class="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700">Delete</button>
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
const loading = ref(false)
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)

const defaultForm = () => ({
  name: '', code: '', monthly_premium: 0,
  hospital_network: 'OPEN', day_to_day_type: 'NONE',
  care_coordination_required: false, gp_referral_required: false,
  benefit_year: 2026, tariff_multiplier: 100, is_active: true,
})
const form = ref(defaultForm())

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/plan-config/plans')
    items.value = data
  } finally { loading.value = false }
}

function openCreate() { editing.value = null; form.value = defaultForm(); formError.value = ''; showModal.value = true }
function openEdit(item) {
  editing.value = item
  form.value = {
    name: item.name, code: item.code, monthly_premium: item.monthly_premium,
    hospital_network: item.hospital_network || 'OPEN', day_to_day_type: item.day_to_day_type || 'NONE',
    care_coordination_required: item.care_coordination_required, gp_referral_required: item.gp_referral_required,
    benefit_year: item.benefit_year || 2026, tariff_multiplier: item.tariff_multiplier, is_active: item.is_active,
  }
  formError.value = ''; showModal.value = true
}

async function save() {
  if (!form.value.name.trim() || !form.value.code.trim()) { formError.value = 'Name and code are required'; return }
  saving.value = true; formError.value = ''
  try {
    if (editing.value) { await api.put(`/plan-config/plans/${editing.value.id}`, form.value) }
    else { await api.post('/plan-config/plans', form.value) }
    showModal.value = false; await load()
  } catch (e) { formError.value = e.response?.data?.detail || 'Save failed' }
  finally { saving.value = false }
}

function confirmDelete(item) { deleteTarget.value = item }
async function deletePlan() {
  try { await api.delete(`/plan-config/plans/${deleteTarget.value.id}`); deleteTarget.value = null; await load() }
  catch (e) { alert(e.response?.data?.detail || 'Delete failed') }
}

onMounted(load)
</script>
