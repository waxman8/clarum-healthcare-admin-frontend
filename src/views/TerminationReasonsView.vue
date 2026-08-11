<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Reference Data', to: '/reference-data' }, { label: 'Termination Reasons' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Termination Reasons</h2>
        <p class="text-sm text-gray-500">{{ total }} dependant termination reasons</p>
      </div>
      <button @click="openCreate" class="btn-primary">
        <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Add Reason
      </button>
    </div>

    <div class="card p-4">
      <div class="grid grid-cols-1 gap-3">
        <div>
          <input v-model="search" type="text" placeholder="Search code or description..." class="form-input" @input="debounceSearch" />
        </div>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No termination reasons found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Active</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 font-mono text-sm font-medium text-gray-900">{{ item.code }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.description }}</td>
            <td class="px-5 py-3">
              <span v-if="item.is_active" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">Yes</span>
              <span v-else class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">No</span>
            </td>
            <td class="px-5 py-3 text-right">
              <button @click="openEdit(item)" class="text-primary-600 hover:text-primary-800 text-sm font-medium mr-3">Edit</button>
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
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Termination Reason' : 'Add Termination Reason' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Code *</label>
            <input v-model="form.code" type="text" class="form-input" :disabled="!!editing" placeholder="e.g. EMIGRATION" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <input v-model="form.description" type="text" class="form-input" placeholder="Emigrated to another country" />
          </div>
          <div class="flex items-center mt-2">
            <input v-model="form.is_active" type="checkbox" id="is_active" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
            <label for="is_active" class="ml-2 block text-sm text-gray-900">Active</label>
          </div>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Reason') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Breadcrumb from '@/components/Breadcrumb.vue'
import api from '@/utils/api'

const loading = ref(true)
const items = ref([])
const total = ref(0)
const page = ref(1)
const pages = ref(1)

const search = ref('')

const showModal = ref(false)
const saving = ref(false)
const editing = ref(null)
const form = ref({ code: '', description: '', is_active: true })
const formError = ref('')

let searchTimeout

function debounceSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    page.value = 1
    load()
  }, 300)
}

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, page_size: 50 }
    const res = await api.get('/reference/dependant-termination-reasons', { params })
    let results = res.data.items || []
    if (search.value) {
      const s = search.value.toLowerCase()
      results = results.filter(i => 
        i.code.toLowerCase().includes(s) || 
        i.description.toLowerCase().includes(s)
      )
    }
    items.value = results
    total.value = res.data.total || results.length
    pages.value = res.data.pages || 1
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  form.value = { code: '', description: '', is_active: true }
  formError.value = ''
  showModal.value = true
}

function openEdit(item) {
  editing.value = item
  form.value = { code: item.code, description: item.description, is_active: item.is_active }
  formError.value = ''
  showModal.value = true
}

async function save() {
  if (!form.value.code || !form.value.description) {
    formError.value = 'Code and description are required'
    return
  }
  saving.value = true
  formError.value = ''
  try {
    if (editing.value) {
      await api.put(`/reference/dependant-termination-reasons/${editing.value.id}`, {
        description: form.value.description,
        is_active: form.value.is_active
      })
    } else {
      await api.post('/reference/dependant-termination-reasons', {
        code: form.value.code,
        description: form.value.description,
        is_active: form.value.is_active
      })
    }
    showModal.value = false
    load()
  } catch (err) {
    formError.value = err.response?.data?.detail || 'Failed to save'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
