<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Intermediaries (Brokers)', to: '/intermediaries' }, { label: 'Broker Commission Scale' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Broker Commission Scale</h2>
        <p class="text-sm text-gray-500">{{ total }} records</p>
      </div>
      <button @click="openCreate" class="btn-primary">
        <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Add Broker Commission Scale
      </button>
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
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Broker</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Effective Range</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PMPM Cap</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ item.broker_id || 'Default' }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">
              {{ item.effective_from ? formatDate(item.effective_from) : '—' }} to {{ item.effective_to ? formatDate(item.effective_to) : 'Present' }}
            </td>
            <td class="px-5 py-3 text-sm text-gray-700">{{ formatCents(item.max_pmpm_cents) }}</td>
            <td class="px-5 py-3 text-sm text-gray-700">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium" :class="isActive(item) ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'">
                {{ isActive(item) ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td class="px-5 py-3 text-right">
              <button @click="openEdit(item)" class="text-primary-600 hover:text-primary-800 text-sm font-medium mr-3">View</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create / Edit Modal -->
    <div v-if="showModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Broker Commission Scale' : 'Add Broker Commission Scale' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4 overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Broker Id</label>
            <input v-model="form.broker_id" type="number" class="form-input" placeholder="Broker Id (Empty for default)" />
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
            <label class="block text-sm font-medium text-gray-700 mb-1">Effective From *</label>
            <input v-model="form.effective_from" type="date" class="form-input" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Effective To</label>
            <input v-model="form.effective_to" type="date" class="form-input" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Max PMPM Cents *</label>
            <input v-model="form.max_pmpm_cents" type="number" class="form-input" placeholder="Regulatory Max Cents" />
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
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api, { formatDate, formatCents } from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'

const items = ref([])
const total = ref(0)
const loading = ref(false)
const search = ref('')
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')

const defaultForm = () => ({
    broker_id: '',
    member_type: '',
    commission_amount_cents: '',
    vat_inclusive: true,
    effective_from: '',
    effective_to: '',
    max_pmpm_cents: '',
    notes: ''
})
const form = ref(defaultForm())

let searchTimeout = null
function debounceSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => load(), 350)
}

function isActive(item) {
  const now = new Date()
  const start = item.effective_from ? new Date(item.effective_from) : null
  const end = item.effective_to ? new Date(item.effective_to) : null
  if (start && start > now) return false
  if (end && end < now) return false
  return true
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
    broker_id: item.broker_id || '',
    member_type: item.member_type || '',
    commission_amount_cents: item.commission_amount_cents || '',
    vat_inclusive: item.vat_inclusive,
    effective_from: item.effective_from || '',
    effective_to: item.effective_to || '',
    max_pmpm_cents: item.max_pmpm_cents || '',
    notes: item.notes || ''
  }
  if (form.value.broker_id === '') form.value.broker_id = null
  formError.value = ''
  showModal.value = true
}

async function save() {
  saving.value = true
  formError.value = ''
  
  const payload = { ...form.value }
  if (payload.broker_id === '') payload.broker_id = null
  if (payload.effective_to === '') payload.effective_to = null
  if (payload.commission_amount_cents === '') payload.commission_amount_cents = 0
  if (payload.max_pmpm_cents === '') payload.max_pmpm_cents = 0
  
  try {
    if (editing.value) {
      await api.patch(`/broker-commission-scale/${editing.value.id}`, payload)
    } else {
      await api.post('/broker-commission-scale', payload)
    }
    showModal.value = false
    await load()
  } catch (e) {
    if (e.response?.data?.detail && Array.isArray(e.response.data.detail)) {
      formError.value = e.response.data.detail.map(d => `${d.loc.slice(-1)[0]}: ${d.msg}`).join(', ')
    } else {
      formError.value = e.response?.data?.detail || 'Save failed'
    }
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
