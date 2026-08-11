<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Users' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">User Management</h2>
        <p class="text-sm text-gray-500">{{ total }} records</p>
      </div>
      <button @click="openCreate" class="btn-primary">
        <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Add User
      </button>
    </div>

    <!-- Filters & Search -->
    <div class="card p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div>
        <label class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Search</label>
        <input
          v-model="search"
          type="text"
          placeholder="Search by name or email..."
          class="form-input w-full"
          @input="debounceSearch"
        />
      </div>
      <div>
        <label class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Filter by Role</label>
        <select v-model="filterRole" class="form-input w-full" @change="handleFilterChange">
          <option value="">All Roles</option>
          <option value="super_admin">Super Admin</option>
          <option value="scheme_admin">Scheme Admin</option>
          <option value="claims_processor">Claims Processor</option>
          <option value="authorisation_officer">Auth Officer</option>
          <option value="finance_officer">Finance Officer</option>
          <option value="call_centre_agent">Call Centre Agent</option>
          <option value="information_officer">Information Officer</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Filter by Status</label>
        <select v-model="filterStatus" class="form-input w-full" @change="handleFilterChange">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="deactivated">Deactivated</option>
        </select>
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
      <div v-else-if="!items.length" class="p-12 text-center text-gray-400 text-sm">No records found</div>
      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Full Name</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role(s)</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Login</th>
              <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
              <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ item.full_name }}</td>
              <td class="px-5 py-3 text-sm text-gray-700">{{ item.email }}</td>
              <td class="px-5 py-3 text-sm text-gray-700">
                <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                  {{ formatRole(item.role) }}
                </span>
              </td>
              <td class="px-5 py-3 text-sm">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" :class="statusBadgeClass(item.status)">
                  {{ item.status.toUpperCase() }}
                </span>
              </td>
              <td class="px-5 py-3 text-sm text-gray-700">
                {{ item.last_login_at ? formatDate(item.last_login_at) : 'Never' }}
              </td>
              <td class="px-5 py-3 text-right">
                <router-link :to="'/users/' + item.id" class="text-primary-600 hover:text-primary-800 text-sm font-medium">
                  View
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="px-5 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
        <div class="flex-1 flex justify-between sm:hidden">
          <button @click="prevPage" :disabled="page === 1" class="btn-secondary text-xs disabled:opacity-50">Previous</button>
          <button @click="nextPage" :disabled="page === totalPages" class="btn-secondary text-xs disabled:opacity-50">Next</button>
        </div>
        <div class="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
          <div>
            <p class="text-sm text-gray-700">
              Showing <span class="font-medium">{{ skip + 1 }}</span> to <span class="font-medium">{{ Math.min(skip + limit, total) }}</span> of <span class="font-medium">{{ total }}</span> results
            </p>
          </div>
          <div>
            <nav class="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
              <button @click="prevPage" :disabled="page === 1" class="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50">
                <span class="sr-only">Previous</span>
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                v-for="p in totalPages"
                :key="p"
                @click="setPage(p)"
                class="relative inline-flex items-center px-4 py-2 border text-sm font-medium"
                :class="p === page
                  ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                  : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'"
              >
                {{ p }}
              </button>
              <button @click="nextPage" :disabled="page === totalPages" class="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50">
                <span class="sr-only">Next</span>
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Modal -->
    <div v-if="showModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md flex flex-col">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-base font-semibold text-gray-900">Add New User</h3>
        </div>
        <form @submit.prevent="save" class="flex flex-col">
          <div class="px-6 py-4 space-y-4 overflow-y-auto">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input v-model="form.full_name" type="text" class="form-input w-full" placeholder="John Doe" required />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
              <input v-model="form.email" type="email" class="form-input w-full" placeholder="john.doe@scheme.co.za" required />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Role *</label>
              <select v-model="form.role" class="form-input w-full" required>
                <option value="">Select a role</option>
                <option value="super_admin">Super Admin</option>
                <option value="scheme_admin">Scheme Admin</option>
                <option value="claims_processor">Claims Processor</option>
                <option value="authorisation_officer">Auth Officer</option>
                <option value="finance_officer">Finance Officer</option>
                <option value="call_centre_agent">Call Centre Agent</option>
                <option value="information_officer">Information Officer</option>
              </select>
            </div>
            <div class="p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
              On creation, a welcome email containing a temporary password will be sent automatically.
            </div>
            <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
          </div>
          <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
            <button type="button" @click="showModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="saving" class="btn-primary disabled:opacity-60">
              {{ saving ? 'Saving...' : 'Create' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import api, { formatDate, statusBadgeClass } from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'

const items = ref([])
const total = ref(0)
const loading = ref(false)
const search = ref('')
const filterRole = ref('')
const filterStatus = ref('')
const showModal = ref(false)
const saving = ref(false)
const formError = ref('')

const limit = ref(10)
const page = ref(1)

const skip = computed(() => (page.value - 1) * limit.value)
const totalPages = computed(() => Math.ceil(total.value / limit.value))

const defaultForm = () => ({
  full_name: '',
  email: '',
  role: ''
})
const form = ref(defaultForm())

let searchTimeout = null
function debounceSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    page.value = 1
    load()
  }, 300)
}

function handleFilterChange() {
  page.value = 1
  load()
}

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/users', {
      params: {
        skip: skip.value,
        limit: limit.value,
        search: search.value || undefined,
        role: filterRole.value || undefined,
        status: filterStatus.value || undefined
      }
    })
    items.value = data.items
    total.value = data.total
  } catch (e) {
    console.error('Failed to load users:', e)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  form.value = defaultForm()
  formError.value = ''
  showModal.value = true
}

async function save() {
  saving.value = true
  formError.value = ''
  try {
    await api.post('/users', form.value)
    showModal.value = false
    await load()
  } catch (e) {
    formError.value = e.response?.data?.detail || 'Save failed'
  } finally {
    saving.value = false
  }
}

function formatRole(role) {
  const map = {
    super_admin: 'Super Admin',
    scheme_admin: 'Scheme Admin',
    claims_processor: 'Claims Processor',
    authorisation_officer: 'Auth Officer',
    finance_officer: 'Finance Officer',
    call_centre_agent: 'Call Centre Agent',
    information_officer: 'Information Officer'
  }
  return map[role] || role
}

function prevPage() {
  if (page.value > 1) {
    page.value--
    load()
  }
}

function nextPage() {
  if (page.value < totalPages.value) {
    page.value++
    load()
  }
}

function setPage(p) {
  page.value = p
  load()
}

onMounted(load)
</script>
