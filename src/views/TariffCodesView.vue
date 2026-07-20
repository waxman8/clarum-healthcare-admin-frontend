<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Reference Data', to: '/reference-data' }, { label: 'Tariff Codes' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Tariff Codes</h2>
        <p class="text-sm text-gray-500">{{ total }} NHRPL procedure codes</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="tariff_code" title="Tariff Code Audit Log" />
        <label class="btn-secondary cursor-pointer">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Import CSV
          <input type="file" accept=".csv" class="hidden" @change="handleImport" />
        </label>
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Code
        </button>
      </div>
    </div>

    <div v-if="importResult" class="card p-4 border-l-4" :class="importResult.errors.length ? 'border-yellow-400 bg-yellow-50' : 'border-green-400 bg-green-50'">
      <p class="text-sm font-medium">Import complete: {{ importResult.imported }} imported, {{ importResult.skipped }} skipped</p>
      <p v-for="err in importResult.errors.slice(0,5)" :key="err" class="text-xs text-red-600 mt-1">{{ err }}</p>
      <button @click="importResult = null" class="text-xs text-gray-500 underline mt-1">Dismiss</button>
    </div>

    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div class="sm:col-span-2">
          <input v-model="search" type="text" placeholder="Search code or description..." class="form-input" @input="debounceSearch" />
        </div>
        <select v-model="filterList" class="form-input" @change="load">
          <option value="">All Tariff Lists</option>
          <option value="NHRPL">NHRPL</option>
          <option value="DENTAL">Dental</option>
          <option value="OPTOMETRY">Optometry</option>
          <option value="PHARMACY">Pharmacy</option>
          <option value="PATHOLOGY">Pathology</option>
        </select>
        <select v-model="filterYear" class="form-input" @change="load">
          <option value="">All Years</option>
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>
      <div class="flex items-center space-x-4 mt-3">
        <label class="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" v-model="filterAuth" @change="load" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
          <span>Pre-auth required only</span>
        </label>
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
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No tariff codes found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">NHRPL Rate</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">List</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discipline</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pre-auth</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 font-mono text-sm font-medium text-gray-900">{{ item.code }}</td>
            <td class="px-5 py-3 text-sm text-gray-700 max-w-xs truncate">{{ item.description }}</td>
            <td class="px-5 py-3 text-sm text-gray-900 font-medium">{{ formatCents(item.nhrpl_rate) }}</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.tariff_list || '-' }}</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.discipline_code || '-' }}</td>
            <td class="px-5 py-3">
              <span v-if="item.requires_auth" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800">Required</span>
              <span v-else class="text-sm text-gray-400">-</span>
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

    <!-- Create/Edit Modal -->
    <div v-if="showModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-lg">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Tariff Code' : 'Add Tariff Code' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Code *</label>
              <input v-model="form.code" type="text" class="form-input" :disabled="!!editing" placeholder="e.g. 0190" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">NHRPL Rate (cents) *</label>
              <input v-model.number="form.nhrpl_rate" type="number" class="form-input" placeholder="55000" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <input v-model="form.description" type="text" class="form-input" placeholder="Office consultation" />
          </div>
          <div class="grid grid-cols-3 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Tariff List</label>
              <select v-model="form.tariff_list" class="form-input">
                <option value="">None</option>
                <option value="NHRPL">NHRPL</option>
                <option value="DENTAL">Dental</option>
                <option value="OPTOMETRY">Optometry</option>
                <option value="PHARMACY">Pharmacy</option>
                <option value="PATHOLOGY">Pathology</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Discipline Code</label>
              <input v-model="form.discipline_code" type="text" class="form-input" placeholder="00" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Eff. Year</label>
              <input v-model.number="form.effective_year" type="number" class="form-input" placeholder="2026" />
            </div>
          </div>
          <div class="flex items-center space-x-6">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.requires_auth" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">Pre-auth required</span>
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
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">
            {{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Code') }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Tariff Code</h3>
        <p class="text-sm text-gray-600">Delete <strong>{{ deleteTarget.code }}</strong>? This cannot be undone.</p>
        <div class="mt-4 flex justify-end space-x-3">
          <button @click="deleteTarget = null" class="btn-secondary">Cancel</button>
          <button @click="deleteCode" class="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700">Delete</button>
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
const total = ref(0)
const page = ref(1)
const pages = ref(1)
const loading = ref(false)
const search = ref('')
const filterList = ref('')
const filterYear = ref('')
const filterAuth = ref(false)
const showInactive = ref(false)
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)
const importResult = ref(null)
const years = [2024, 2025, 2026, 2027]

const defaultForm = () => ({
  code: '', description: '', nhrpl_rate: 0, discipline_code: '',
  tariff_list: '', requires_auth: false, effective_year: 2026, is_active: true,
})
const form = ref(defaultForm())

let searchTimeout = null
function debounceSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => { page.value = 1; load() }, 350)
}

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, page_size: 20 }
    if (search.value) params.search = search.value
    if (filterList.value) params.tariff_list = filterList.value
    if (filterYear.value) params.effective_year = filterYear.value
    if (filterAuth.value) params.requires_auth = true
    if (!showInactive.value) params.is_active = true
    const { data } = await api.get('/reference/tariffs', { params })
    items.value = data.items
    total.value = data.total
    pages.value = data.pages
  } finally {
    loading.value = false
  }
}

function openCreate() { editing.value = null; form.value = defaultForm(); formError.value = ''; showModal.value = true }
function openEdit(item) {
  editing.value = item
  form.value = {
    code: item.code, description: item.description, nhrpl_rate: item.nhrpl_rate,
    discipline_code: item.discipline_code || '', tariff_list: item.tariff_list || '',
    requires_auth: item.requires_auth, effective_year: item.effective_year || 2026, is_active: item.is_active,
  }
  formError.value = ''; showModal.value = true
}

async function save() {
  if (!form.value.code.trim() || !form.value.description.trim()) { formError.value = 'Code and description are required'; return }
  saving.value = true; formError.value = ''
  try {
    const payload = { ...form.value }
    if (!payload.discipline_code) payload.discipline_code = null
    if (!payload.tariff_list) payload.tariff_list = null
    if (editing.value) { await api.put(`/reference/tariffs/${editing.value.id}`, payload) }
    else { await api.post('/reference/tariffs', payload) }
    showModal.value = false; await load()
  } catch (e) { formError.value = e.response?.data?.detail || 'Save failed' }
  finally { saving.value = false }
}

function confirmDelete(item) { deleteTarget.value = item }
async function deleteCode() {
  try { await api.delete(`/reference/tariffs/${deleteTarget.value.id}`); deleteTarget.value = null; await load() }
  catch (e) { alert(e.response?.data?.detail || 'Delete failed') }
}

async function handleImport(event) {
  const file = event.target.files[0]; if (!file) return
  const fd = new FormData(); fd.append('file', file)
  try {
    const { data } = await api.post('/reference/tariffs/import', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    importResult.value = data; await load()
  } catch (e) { alert(e.response?.data?.detail || 'Import failed') }
  event.target.value = ''
}

onMounted(load)
</script>
