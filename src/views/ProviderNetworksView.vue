<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Plan Config', to: '/plan-config' }, { label: 'Provider Networks' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Provider Networks</h2>
        <p class="text-sm text-gray-500">{{ total }} DSP and network designations</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="provider_network" title="Provider Networks Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Designation
        </button>
      </div>
    </div>

    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select v-model="filterNetworkType" class="form-input" @change="load">
          <option value="">All Network Types</option>
          <option v-for="t in networkTypes" :key="t" :value="t">{{ t }}</option>
        </select>
        <label class="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" v-model="activeOnly" @change="load" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
          <span>Active designations only</span>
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
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No provider network designations found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Provider ID</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Network Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Effective From</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Effective To</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 font-mono text-sm text-gray-700">Provider #{{ item.provider_id }}</td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800">{{ item.network_type }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.effective_from }}</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.effective_to || 'Ongoing' }}</td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" :class="!item.effective_to ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'">
                {{ !item.effective_to ? 'Active' : 'Ended' }}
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
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Network Designation' : 'Add Network Designation' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div v-if="!editing">
            <label class="block text-sm font-medium text-gray-700 mb-1">Provider ID *</label>
            <input v-model.number="form.provider_id" type="number" class="form-input" placeholder="Enter provider ID" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Network Type *</label>
            <select v-model="form.network_type" class="form-input">
              <option value="">Select</option>
              <option v-for="t in networkTypes" :key="t" :value="t">{{ t }}</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Effective From *</label>
              <input v-model="form.effective_from" type="date" class="form-input" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Effective To</label>
              <input v-model="form.effective_to" type="date" class="form-input" />
              <p class="text-xs text-gray-400 mt-1">Leave blank for ongoing</p>
            </div>
          </div>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Designation') }}</button>
        </div>
      </div>
    </div>

    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Network Designation</h3>
        <p class="text-sm text-gray-600">Remove Provider #{{ deleteTarget.provider_id }} from <strong>{{ deleteTarget.network_type }}</strong>?</p>
        <div class="mt-4 flex justify-end space-x-3">
          <button @click="deleteTarget = null" class="btn-secondary">Cancel</button>
          <button @click="deleteDesignation" class="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700">Delete</button>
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
const total = ref(0)
const page = ref(1)
const pages = ref(1)
const loading = ref(false)
const filterNetworkType = ref('')
const activeOnly = ref(true)
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)

const networkTypes = [
  'PRIME_HOSPITAL', 'COMPACT_HOSPITAL', 'GP_MEDIPHILA', 'GP_MEDIVALUE', 'GP_MEDIPLUS',
  'GP_MEDICURVE', 'PHARMACY_DIRECT', 'PHARMACY_CHRONIC_DSP', 'DENTAL_DENIS',
  'OPTICAL_ISOLESO', 'ONCOLOGY_ICON', 'HIV_DSP', 'DIALYSIS_DSP',
  'PROSTHESIS_MJ4L', 'PROSTHESIS_ICPS', 'APPLIANCE_PREFERRED', 'SMARTCARE',
]

const defaultForm = () => ({ provider_id: null, network_type: '', effective_from: new Date().toISOString().split('T')[0], effective_to: '' })
const form = ref(defaultForm())

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, page_size: 20, active_only: activeOnly.value }
    if (filterNetworkType.value) params.network_type = filterNetworkType.value
    const { data } = await api.get('/plan-config/provider-networks', { params })
    items.value = data.items; total.value = data.total; pages.value = data.pages
  } finally { loading.value = false }
}

function openCreate() { editing.value = null; form.value = defaultForm(); formError.value = ''; showModal.value = true }
function openEdit(item) {
  editing.value = item
  form.value = { provider_id: item.provider_id, network_type: item.network_type, effective_from: item.effective_from, effective_to: item.effective_to || '' }
  formError.value = ''; showModal.value = true
}

async function save() {
  if (!form.value.network_type || !form.value.effective_from) { formError.value = 'Network type and effective from date are required'; return }
  if (!editing.value && !form.value.provider_id) { formError.value = 'Provider ID is required'; return }
  saving.value = true; formError.value = ''
  try {
    const payload = { ...form.value }
    if (!payload.effective_to) payload.effective_to = null
    if (editing.value) { await api.put(`/plan-config/provider-networks/${editing.value.id}`, payload) }
    else { await api.post('/plan-config/provider-networks', payload) }
    showModal.value = false; await load()
  } catch (e) { formError.value = e.response?.data?.detail || 'Save failed' }
  finally { saving.value = false }
}

function confirmDelete(item) { deleteTarget.value = item }
async function deleteDesignation() {
  try { await api.delete(`/plan-config/provider-networks/${deleteTarget.value.id}`); deleteTarget.value = null; await load() }
  catch (e) { alert(e.response?.data?.detail || 'Delete failed') }
}

onMounted(load)
</script>
