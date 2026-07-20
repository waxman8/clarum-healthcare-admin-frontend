<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Scheme Governance & Operating', to: '/scheme-governance' }, { label: 'Board of Trustees' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Board of Trustees</h2>
        <p class="text-sm text-gray-500">{{ total }} records</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="trustee" title="Trustee Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Board of Trustees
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
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Full Name</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID Number</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cell Number</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role On Board</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Appointment Date</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ item.full_name }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.id_number || '—' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.email || '—' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.cell_number || '—' }}</td>
            <td class="px-5 py-3"><span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">{{ item.role_on_board }}</span></td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.appointment_date ? formatDate(item.appointment_date) : '—' }}</td>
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
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Board of Trustees' : 'Add Board of Trustees' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4 overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <input v-model="form.full_name" type="text" class="form-input" placeholder="Full Name" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">ID Number</label>
            <input v-model="form.id_number" type="text" class="form-input" placeholder="ID Number" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input v-model="form.email" type="text" class="form-input" placeholder="Email" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Cell Number</label>
            <input v-model="form.cell_number" type="text" class="form-input" placeholder="Cell Number" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Role On Board *</label>
            <select v-model="form.role_on_board" class="form-input">
              <option value="">Select role on board</option>
              <option value="CHAIRPERSON">Chairperson</option>
              <option value="DEPUTY_CHAIR">Deputy Chair</option>
              <option value="MEMBER_ELECTED">Member Elected</option>
              <option value="MEMBER_APPOINTED">Member Appointed</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Appointment Date *</label>
            <input v-model="form.appointment_date" type="date" class="form-input" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Term End Date</label>
            <input v-model="form.term_end_date" type="date" class="form-input" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Vetting Status</label>
            <select v-model="form.vetting_status" class="form-input">
              <option value="">Select vetting status</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Vetting Date</label>
            <input v-model="form.vetting_date" type="date" class="form-input" />
          </div>
          <div class="flex items-center">
            <input v-model="form.conflict_disclosed" type="checkbox" class="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500" />
            <label class="ml-2 text-sm text-gray-700">Conflict Disclosed</label>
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
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Board of Trustees</h3>
        <p class="text-sm text-gray-600">Delete <strong>{{ deleteTarget.full_name }}</strong>? This action cannot be undone.</p>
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
    full_name: '',
    id_number: '',
    email: '',
    cell_number: '',
    role_on_board: '',
    appointment_date: '',
    term_end_date: '',
    vetting_status: 'PENDING',
    vetting_date: '',
    conflict_disclosed: false,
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
    const { data } = await api.get('/trustee')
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
    full_name: item.full_name || '',
    id_number: item.id_number || '',
    email: item.email || '',
    cell_number: item.cell_number || '',
    role_on_board: item.role_on_board || '',
    appointment_date: item.appointment_date || '',
    term_end_date: item.term_end_date || '',
    vetting_status: item.vetting_status || '',
    vetting_date: item.vetting_date || '',
    conflict_disclosed: item.conflict_disclosed || '',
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
      await api.patch(`/trustee/${editing.value.id}`, form.value)
    } else {
      await api.post('/trustee', form.value)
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
    await api.delete(`/trustee/${deleteTarget.value.id}`)
    deleteTarget.value = null
    await load()
  } catch (e) {
    alert(e.response?.data?.detail || 'Delete failed')
  }
}

onMounted(load)
</script>
