<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Reference Data', to: '/reference-data' }, { label: 'ICD-10 Codes' }]" />

    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">ICD-10 Codes</h2>
        <p class="text-sm text-gray-500">{{ total }} diagnosis codes</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="icd10_code" title="ICD-10 Audit Log" />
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

    <!-- Import result banner -->
    <div v-if="importResult" class="card p-4 border-l-4" :class="importResult.errors.length ? 'border-yellow-400 bg-yellow-50' : 'border-green-400 bg-green-50'">
      <p class="text-sm font-medium">Import complete: {{ importResult.imported }} imported, {{ importResult.skipped }} skipped</p>
      <p v-for="err in importResult.errors" :key="err" class="text-xs text-red-600 mt-1">{{ err }}</p>
      <button @click="importResult = null" class="text-xs text-gray-500 underline mt-1">Dismiss</button>
    </div>

    <!-- Filters -->
    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div class="sm:col-span-2">
          <input v-model="search" type="text" placeholder="Search code or description..." class="form-input" @input="debounceSearch" />
        </div>
        <select v-model="filterPmb" class="form-input" @change="load">
          <option value="">All PMB Status</option>
          <option value="true">PMB only</option>
          <option value="false">Non-PMB only</option>
        </select>
        <select v-model="filterCdl" class="form-input" @change="load">
          <option value="">All CDL Status</option>
          <option value="true">CDL only</option>
          <option value="false">Non-CDL only</option>
        </select>
      </div>
      <div class="flex items-center mt-3">
        <label class="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" v-model="showInactive" @change="load" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
          <span>Show inactive</span>
        </label>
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
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No ICD-10 codes found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Flags</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CDL Condition</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 font-mono text-sm font-medium text-gray-900">{{ item.code }}</td>
            <td class="px-5 py-3 text-sm text-gray-700 max-w-xs truncate">{{ item.description }}</td>
            <td class="px-5 py-3">
              <div class="flex items-center space-x-1">
                <span v-if="item.is_pmb" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">PMB</span>
                <span v-if="item.is_cdl" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">CDL</span>
              </div>
            </td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.cdl_condition_name || '-' }}</td>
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

    <!-- Pagination -->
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
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit ICD-10 Code' : 'Add ICD-10 Code' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Code *</label>
            <input v-model="form.code" type="text" class="form-input" :disabled="!!editing" placeholder="e.g. I10" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <input v-model="form.description" type="text" class="form-input" placeholder="Essential (primary) hypertension" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.is_pmb" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">PMB condition</span>
            </label>
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.is_cdl" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
              <span class="text-sm text-gray-700">CDL condition</span>
            </label>
          </div>
          <div v-if="form.is_cdl">
            <label class="block text-sm font-medium text-gray-700 mb-1">CDL Condition Name</label>
            <input v-model="form.cdl_condition_name" type="text" class="form-input" placeholder="e.g. HYPERTENSION" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Gender Restriction</label>
              <select v-model="form.gender_restriction" class="form-input">
                <option value="">None (both)</option>
                <option value="M">Male only</option>
                <option value="F">Female only</option>
              </select>
            </div>
            <div class="flex items-end pb-1">
              <label class="flex items-center space-x-2 cursor-pointer">
                <input type="checkbox" v-model="form.is_active" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
                <span class="text-sm text-gray-700">Active</span>
              </label>
            </div>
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

    <!-- Delete confirm modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete ICD-10 Code</h3>
        <p class="text-sm text-gray-600">Are you sure you want to delete <strong>{{ deleteTarget.code }}</strong> — {{ deleteTarget.description }}? This cannot be undone.</p>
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
import api from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import AuditLogButton from '@/components/AuditLogButton.vue'

const items = ref([])
const total = ref(0)
const page = ref(1)
const pages = ref(1)
const loading = ref(false)
const search = ref('')
const filterPmb = ref('')
const filterCdl = ref('')
const showInactive = ref(false)
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)
const importResult = ref(null)

const defaultForm = () => ({
  code: '',
  description: '',
  is_pmb: false,
  is_cdl: false,
  cdl_condition_name: '',
  gender_restriction: '',
  is_billable: true,
  is_active: true,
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
    if (filterPmb.value !== '') params.is_pmb = filterPmb.value === 'true'
    if (filterCdl.value !== '') params.is_cdl = filterCdl.value === 'true'
    if (!showInactive.value) params.is_active = true
    const { data } = await api.get('/reference/icd10', { params })
    items.value = data.items
    total.value = data.total
    pages.value = data.pages
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  form.value = defaultForm()
  formError.value = ''
  showModal.value = true
}

function openEdit(item) {
  editing.value = item
  form.value = {
    code: item.code,
    description: item.description,
    is_pmb: item.is_pmb,
    is_cdl: item.is_cdl,
    cdl_condition_name: item.cdl_condition_name || '',
    gender_restriction: item.gender_restriction || '',
    is_billable: item.is_billable,
    is_active: item.is_active,
  }
  formError.value = ''
  showModal.value = true
}

async function save() {
  if (!form.value.code.trim() || !form.value.description.trim()) {
    formError.value = 'Code and description are required'
    return
  }
  saving.value = true
  formError.value = ''
  try {
    const payload = { ...form.value }
    if (!payload.cdl_condition_name) payload.cdl_condition_name = null
    if (!payload.gender_restriction) payload.gender_restriction = null
    if (editing.value) {
      await api.put(`/reference/icd10/${editing.value.id}`, payload)
    } else {
      await api.post('/reference/icd10', payload)
    }
    showModal.value = false
    await load()
  } catch (e) {
    formError.value = e.response?.data?.detail || 'Save failed'
  } finally {
    saving.value = false
  }
}

function confirmDelete(item) {
  deleteTarget.value = item
}

async function deleteCode() {
  try {
    await api.delete(`/reference/icd10/${deleteTarget.value.id}`)
    deleteTarget.value = null
    await load()
  } catch (e) {
    alert(e.response?.data?.detail || 'Delete failed')
  }
}

async function handleImport(event) {
  const file = event.target.files[0]
  if (!file) return
  const fd = new FormData()
  fd.append('file', file)
  try {
    const { data } = await api.post('/reference/icd10/import', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    importResult.value = data
    await load()
  } catch (e) {
    alert(e.response?.data?.detail || 'Import failed')
  }
  event.target.value = ''
}

onMounted(load)
</script>
