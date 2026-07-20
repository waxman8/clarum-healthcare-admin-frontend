<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Intermediaries (Brokers)', to: '/intermediaries' }, { label: 'Broker Commission Scale' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Broker Commission Scale</h2>
        <p class="text-sm text-gray-500">{{ total }} records</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="broker_commission_scale" title="Broker Commission Scale Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Broker Commission Scale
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
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan Option Id</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Commission Amount Cents</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vat Inclusive</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Effective Date</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">End Date</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ item.plan_option_id }}</td>
            <td class="px-5 py-3"><span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">{{ item.member_type }}</span></td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.commission_amount_cents || '—' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.vat_inclusive ? 'Yes' : 'No' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.effective_date ? formatDate(item.effective_date) : '—' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ item.end_date ? formatDate(item.end_date) : '—' }}</td>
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
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Broker Commission Scale' : 'Add Broker Commission Scale' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4 overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Plan Option Id</label>
            <input v-model="form.plan_option_id" type="number" class="form-input" placeholder="Plan Option Id" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Member Type *</label>
            <select v-model="form.member_type" class="form-input">
              <option value="">Select member type</option>
              <option value="PRINCIPAL">Principal</option>
              <option value="ADULT_DEPENDANT">Adult Dependant</option>
              <option value="CHILD_DEPENDANT">Child Dependant</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Commission Amount Cents *</label>
            <input v-model="form.commission_amount_cents" type="number" class="form-input" placeholder="Commission Amount Cents" />
          </div>
          <div class="flex items-center">
            <input v-model="form.vat_inclusive" type="checkbox" class="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500" />
            <label class="ml-2 text-sm text-gray-700">Vat Inclusive</label>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Effective Date *</label>
            <input v-model="form.effective_date" type="date" class="form-input" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input v-model="form.end_date" type="date" class="form-input" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Regulatory Max Cents</label>
            <input v-model="form.regulatory_max_cents" type="number" class="form-input" placeholder="Regulatory Max Cents" />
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
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Broker Commission Scale</h3>
        <p class="text-sm text-gray-600">Delete <strong>{{ deleteTarget.id }}</strong>? This action cannot be undone.</p>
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
    plan_option_id: '',
    member_type: '',
    commission_amount_cents: '',
    vat_inclusive: true,
    effective_date: '',
    end_date: '',
    regulatory_max_cents: '',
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
    const { data } = await api.get('/broker-commission-scale')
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
    plan_option_id: item.plan_option_id || '',
    member_type: item.member_type || '',
    commission_amount_cents: item.commission_amount_cents || '',
    vat_inclusive: item.vat_inclusive || '',
    effective_date: item.effective_date || '',
    end_date: item.end_date || '',
    regulatory_max_cents: item.regulatory_max_cents || '',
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
      await api.patch(`/broker-commission-scale/${editing.value.id}`, form.value)
    } else {
      await api.post('/broker-commission-scale', form.value)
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
    await api.delete(`/broker-commission-scale/${deleteTarget.value.id}`)
    deleteTarget.value = null
    await load()
  } catch (e) {
    alert(e.response?.data?.detail || 'Delete failed')
  }
}

onMounted(load)
</script>
