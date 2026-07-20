<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Plan Config', to: '/plan-config' }, { label: 'Contribution Rates' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Contribution Rates</h2>
        <p class="text-sm text-gray-500">Monthly premiums per plan and member type</p>
      </div>
      <div class="flex items-center space-x-2">
        <AuditLogButton entity-type="contribution_rate" title="Contribution Rates Audit Log" />
        <button @click="openCreate" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Rate
        </button>
      </div>
    </div>

    <!-- Matrix view grouped by plan -->
    <div v-if="loading" class="card p-8 text-center">
      <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    </div>

    <div v-else-if="!items.length" class="card p-12 text-center text-gray-400 text-sm">No contribution rates configured</div>

    <div v-else v-for="(group, planId) in groupedByPlan" :key="planId" class="card overflow-hidden">
      <div class="px-5 py-3 bg-gray-50 border-b border-gray-200">
        <h3 class="text-sm font-semibold text-gray-800">{{ planName(parseInt(planId)) }}</h3>
      </div>
      <table class="min-w-full divide-y divide-gray-200">
        <thead>
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member Type</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly Rate</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="item in group" :key="item.id" class="hover:bg-gray-50">
            <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ memberTypeLabel(item.member_type) }}</td>
            <td class="px-5 py-3 text-sm font-semibold text-gray-900">{{ formatCents(item.monthly_rate_cents) }}/month</td>
            <td class="px-5 py-3 text-sm text-gray-600">{{ item.effective_year }}</td>
            <td class="px-5 py-3 text-right">
              <button @click="openEdit(item)" class="text-primary-600 hover:text-primary-800 text-sm font-medium mr-3">Edit</button>
              <button @click="confirmDelete(item)" class="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="showModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">{{ editing ? 'Edit Contribution Rate' : 'Add Contribution Rate' }}</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div v-if="!editing">
            <label class="block text-sm font-medium text-gray-700 mb-1">Plan Option *</label>
            <select v-model="form.plan_option_id" class="form-input">
              <option value="">Select plan</option>
              <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
          <div v-if="!editing">
            <label class="block text-sm font-medium text-gray-700 mb-1">Member Type *</label>
            <select v-model="form.member_type" class="form-input">
              <option value="">Select</option>
              <option value="PRINCIPAL">Principal Member</option>
              <option value="ADULT_DEPENDANT">Adult Dependant</option>
              <option value="CHILD">Child</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Monthly Rate (cents) *</label>
            <input v-model.number="form.monthly_rate_cents" type="number" class="form-input" placeholder="185000" />
            <p class="text-xs text-gray-400 mt-1">{{ formatCents(form.monthly_rate_cents) }} per month</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Effective Year *</label>
            <select v-model.number="form.effective_year" class="form-input">
              <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button @click="showModal = false" class="btn-secondary">Cancel</button>
          <button @click="save" :disabled="saving" class="btn-primary disabled:opacity-60">{{ saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Rate') }}</button>
        </div>
      </div>
    </div>

    <div v-if="deleteTarget" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-2">Delete Contribution Rate</h3>
        <p class="text-sm text-gray-600">Delete the <strong>{{ memberTypeLabel(deleteTarget.member_type) }}</strong> rate for {{ planName(deleteTarget.plan_option_id) }}?</p>
        <div class="mt-4 flex justify-end space-x-3">
          <button @click="deleteTarget = null" class="btn-secondary">Cancel</button>
          <button @click="deleteRate" class="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700">Delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api, { formatCents } from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'
import AuditLogButton from '@/components/AuditLogButton.vue'

const items = ref([])
const plans = ref([])
const loading = ref(false)
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const deleteTarget = ref(null)
const years = [2024, 2025, 2026, 2027]

const memberTypeLabel = (t) => ({ PRINCIPAL: 'Principal Member', ADULT_DEPENDANT: 'Adult Dependant', CHILD: 'Child' })[t] || t
const planName = (id) => plans.value.find(p => p.id === id)?.name || `Plan ${id}`

const groupedByPlan = computed(() => {
  const groups = {}
  for (const item of items.value) {
    if (!groups[item.plan_option_id]) groups[item.plan_option_id] = []
    groups[item.plan_option_id].push(item)
  }
  return groups
})

const defaultForm = () => ({ plan_option_id: '', member_type: '', monthly_rate_cents: 0, effective_year: 2026 })
const form = ref(defaultForm())

async function loadPlans() {
  const { data } = await api.get('/plan-config/plans')
  plans.value = data
}

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/plan-config/contribution-rates')
    items.value = data
  } finally { loading.value = false }
}

function openCreate() { editing.value = null; form.value = defaultForm(); formError.value = ''; showModal.value = true }
function openEdit(item) {
  editing.value = item
  form.value = { plan_option_id: item.plan_option_id, member_type: item.member_type, monthly_rate_cents: item.monthly_rate_cents, effective_year: item.effective_year }
  formError.value = ''; showModal.value = true
}

async function save() {
  if (!editing.value && (!form.value.plan_option_id || !form.value.member_type)) { formError.value = 'Plan and member type are required'; return }
  saving.value = true; formError.value = ''
  try {
    if (editing.value) { await api.put(`/plan-config/contribution-rates/${editing.value.id}`, { monthly_rate_cents: form.value.monthly_rate_cents, effective_year: form.value.effective_year }) }
    else { await api.post('/plan-config/contribution-rates', form.value) }
    showModal.value = false; await load()
  } catch (e) { formError.value = e.response?.data?.detail || 'Save failed' }
  finally { saving.value = false }
}

function confirmDelete(item) { deleteTarget.value = item }
async function deleteRate() {
  try { await api.delete(`/plan-config/contribution-rates/${deleteTarget.value.id}`); deleteTarget.value = null; await load() }
  catch (e) { alert(e.response?.data?.detail || 'Delete failed') }
}

onMounted(async () => { await loadPlans(); await load() })
</script>
