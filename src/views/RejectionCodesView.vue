<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Reference Data', to: '/reference-data' }, { label: 'Rejection Codes' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Rejection Codes</h2>
        <p class="text-sm text-gray-500">{{ total }} claim rejection codes</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="rejection_code" title="Rejection Code Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Code
        </button>
      </div>
    </div>

    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="sm:col-span-2">
          <input v-model="search" type="text" placeholder="Search code or description..." class="form-input" @input="debounceSearch" />
        </div>
        <select v-model="filterCategory" class="form-input" @change="load">
          <option value="">All Categories</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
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
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No rejection codes found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 font-mono text-sm font-medium text-gray-900">{{ item.code }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.description }}</td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">{{ item.category }}</span>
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
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Rejection Code' : 'Add Rejection Code' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Code *</label>
            <input v-model="form.code" type="text" class="form-input" :disabled="!!editing" placeholder="e.g. ADM001" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <input v-model="form.description" type="text" class="form-input" placeholder="Member not active at date of service" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Category *</label>
            <select v-model="form.category" class="form-input">
              <option value="">Select category</option>
              <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
              <option value="OTHER">OTHER</option>
            </select>
          </div>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Code') }}</button>
        </div>
      </div>
    </div>

    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Rejection Code</h3>
        <p class="text-sm text-gray-600">Delete <strong>{{ deleteTarget.code }}</strong>?</p>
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
const filterCategory = ref('')
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)
const categories = ['ADMIN', 'ELIGIBILITY', 'BENEFIT', 'CLINICAL', 'NETWORK', 'FRAUD', 'PMB', 'SCHEME']

const defaultForm = () => ({ code: '', description: '', category: '' })
const form = ref(defaultForm())

let searchTimeout = null
function debounceSearch() { clearTimeout(searchTimeout); searchTimeout = setTimeout(() => { page.value = 1; load() }, 350) }

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, page_size: 20 }
    if (search.value) params.search = search.value
    if (filterCategory.value) params.category = filterCategory.value
    const { data } = await api.get('/reference/rejection-codes', { params })
    items.value = data.items; total.value = data.total; pages.value = data.pages
  } finally { loading.value = false }
}

function openCreate() { editing.value = null; form.value = defaultForm(); formError.value = ''; showModal.value = true }
function openEdit(item) { editing.value = item; form.value = { code: item.code, description: item.description, category: item.category }; formError.value = ''; showModal.value = true }

async function save() {
  if (!form.value.code.trim() || !form.value.description.trim() || !form.value.category) { formError.value = 'All fields are required'; return }
  saving.value = true; formError.value = ''
  try {
    if (editing.value) { await api.put(`/reference/rejection-codes/${editing.value.id}`, form.value) }
    else { await api.post('/reference/rejection-codes', form.value) }
    showModal.value = false; await load()
  } catch (e) { formError.value = e.response?.data?.detail || 'Save failed' }
  finally { saving.value = false }
}

function confirmDelete(item) { deleteTarget.value = item }
async function deleteCode() {
  try { await api.delete(`/reference/rejection-codes/${deleteTarget.value.id}`); deleteTarget.value = null; await load() }
  catch (e) { alert(e.response?.data?.detail || 'Delete failed') }
}

onMounted(load)
</script>
