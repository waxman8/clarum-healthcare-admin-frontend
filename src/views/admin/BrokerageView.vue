<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Intermediaries (Brokers)', to: '/intermediaries' }, { label: 'Brokerage (FSP)' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Brokerage (FSP)</h2>
        <p class="text-sm text-gray-500">{{ total }} records</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="brokerage" title="Brokerage Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Brokerage (FSP)
        </button>
      </div>
    </div>

    <div class="card p-4">
      <input v-model="search" type="text" placeholder="Search..." class="form-input sm:max-w-xs" @input="debounceSearch" />
    </div>

    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No records found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company Name</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fsp Number</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact Person</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fsp Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ item.company_name }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.fsp_number || '—' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.contact_person || '—' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.email || '—' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.phone || '—' }}</td>
            <td class="px-5 py-3"><span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">{{ item.fsp_status }}</span></td>
            <td class="px-5 py-3 text-right">
              <button @click="openEdit(item)" class="text-primary-600 hover:text-primary-800 text-sm font-medium mr-3">Edit</button>
              <button @click="confirmDelete(item)" class="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create / Edit Modal -->
    <div v-if="showModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Brokerage (FSP)' : 'Add Brokerage (FSP)' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4 overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
            <input v-model="form.company_name" type="text" class="form-input" placeholder="Company Name" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Fsp Number *</label>
            <input v-model="form.fsp_number" type="text" class="form-input" placeholder="Fsp Number" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Contact Person</label>
            <input v-model="form.contact_person" type="text" class="form-input" placeholder="Contact Person" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input v-model="form.email" type="text" class="form-input" placeholder="Email" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input v-model="form.phone" type="text" class="form-input" placeholder="Phone" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-sm font-medium text-gray-700 mb-1">Physical Address</label>
            <textarea v-model="form.physical_address" rows="3" class="form-input" placeholder="Physical Address"></textarea>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Fsp Status</label>
            <select v-model="form.fsp_status" class="form-input">
              <option value="">Select fsp status</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DEREGISTERED">Deregistered</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Fais Category</label>
            <input v-model="form.fais_category" type="text" class="form-input" placeholder="Fais Category" />
          </div>
          <div class="flex items-center">
            <input v-model="form.is_active" type="checkbox" class="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500" />
            <label class="ml-2 text-sm text-gray-700">Is Active</label>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea v-model="form.notes" rows="3" class="form-input" placeholder="Notes"></textarea>
          </div>
          </div>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Create') }}</button>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Brokerage (FSP)</h3>
        <p class="text-sm text-gray-600">Delete <strong>{{ deleteTarget.company_name }}</strong>? This action cannot be undone.</p>
        <div class="mt-4 flex justify-end space-x-3">
          <button @click="deleteTarget = null" class="btn-secondary">Cancel</button>
          <button @click="doDelete" class="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700">Delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api, { formatDate } from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import AuditLogButton from '@/components/AuditLogButton.vue'

const items = ref([])
const total = ref(0)
const loading = ref(false)
const search = ref('')
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)

const defaultForm = () => ({
    company_name: '',
    fsp_number: '',
    contact_person: '',
    email: '',
    phone: '',
    physical_address: '',
    fsp_status: 'ACTIVE',
    fais_category: '',
    is_active: true,
    notes: ''
})
const form = ref(defaultForm())

let searchTimeout = null
function debounceSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => load(), 350)
}

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/brokerage-fsp')
    let filtered = data
    if (search.value) {
      const q = search.value.toLowerCase()
      filtered = data.filter(item =>
        Object.values(item).some(v => v && String(v).toLowerCase().includes(q))
      )
    }
    items.value = filtered
    total.value = filtered.length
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
    company_name: item.company_name || '',
    fsp_number: item.fsp_number || '',
    contact_person: item.contact_person || '',
    email: item.email || '',
    phone: item.phone || '',
    physical_address: item.physical_address || '',
    fsp_status: item.fsp_status || '',
    fais_category: item.fais_category || '',
    is_active: item.is_active || '',
    notes: item.notes || ''
  }
  formError.value = ''
  showModal.value = true
}

async function save() {
  saving.value = true
  formError.value = ''
  try {
    if (editing.value) {
      await api.patch(`/brokerage-fsp/${editing.value.id}`, form.value)
    } else {
      await api.post('/brokerage-fsp', form.value)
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

async function doDelete() {
  try {
    await api.delete(`/brokerage-fsp/${deleteTarget.value.id}`)
    deleteTarget.value = null
    await load()
  } catch (e) {
    alert(e.response?.data?.detail || 'Delete failed')
  }
}

onMounted(load)
</script>
