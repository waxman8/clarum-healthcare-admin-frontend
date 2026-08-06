<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Admin', to: '/governance' }, { label: 'Audit Log' }]" />

    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Audit Log</h2>
        <p class="text-sm text-gray-500">Traceability for state-changing events</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="card p-4 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-end">
      <div class="lg:col-span-1">
        <label class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Date From</label>
        <input v-model="filterDateFrom" type="date" class="form-input w-full" @change="handleFilterChange" />
      </div>
      <div class="lg:col-span-1">
        <label class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Date To</label>
        <input v-model="filterDateTo" type="date" class="form-input w-full" @change="handleFilterChange" />
      </div>
      <div class="lg:col-span-1">
        <label class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Actor</label>
        <select v-model="filterActor" class="form-input w-full" @change="handleFilterChange">
          <option value="">All Actors</option>
          <option v-for="user in users" :key="user.id" :value="user.id">{{ user.full_name }}</option>
        </select>
      </div>
      <div class="lg:col-span-1">
        <label class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Action</label>
        <select v-model="filterAction" class="form-input w-full" @change="handleFilterChange">
          <option value="">All Actions</option>
          <option v-for="action in actions" :key="action" :value="action">{{ action }}</option>
        </select>
      </div>
      <div class="lg:col-span-1">
        <label class="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Entity Type</label>
        <select v-model="filterEntityType" class="form-input w-full" @change="handleFilterChange">
          <option value="">All Types</option>
          <option v-for="type in entityTypes" :key="type" :value="type">{{ formatEntityType(type) }}</option>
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
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp (UTC)</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actor</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entity Type</th>
              <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Field(s) Changed</th>
              <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50">
              <td class="px-5 py-3 text-sm text-gray-700 font-mono">{{ formatDateTime(item.timestamp) }}</td>
              <td class="px-5 py-3 text-sm font-medium text-gray-900">{{ item.actor_name || 'System' }}</td>
              <td class="px-5 py-3">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" :class="statusBadgeClass(item.action)">
                  {{ item.action }}
                </span>
              </td>
              <td class="px-5 py-3 text-sm text-gray-600">{{ formatEntityType(item.entity_type) }}</td>
              <td class="px-5 py-3 text-sm text-gray-600 italic">{{ getChangedFields(item) }}</td>
              <td class="px-5 py-3 text-right">
                <button @click="viewDetail(item)" class="text-primary-600 hover:text-primary-800 text-sm font-medium">
                  View
                </button>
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
              Showing <span class="font-medium">{{ (page - 1) * pageSize + 1 }}</span> to <span class="font-medium">{{ Math.min(page * pageSize, total) }}</span> of <span class="font-medium">{{ total }}</span> results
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
              <span class="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                Page {{ page }} of {{ totalPages }}
              </span>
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

    <!-- Detail Modal -->
    <div v-if="selectedItem" class="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 class="text-base font-semibold text-gray-900">Audit Event Detail #{{ selectedItem.id }}</h3>
          <button @click="selectedItem = null" class="text-gray-400 hover:text-gray-600">
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div class="px-6 py-4 overflow-y-auto space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Timestamp</p>
              <p class="text-sm text-gray-900">{{ formatDateTime(selectedItem.timestamp) }}</p>
            </div>
            <div>
              <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Actor</p>
              <p class="text-sm text-gray-900">{{ selectedItem.actor_name || 'System' }}</p>
            </div>
            <div>
              <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</p>
              <p class="text-sm text-gray-900">{{ selectedItem.action }}</p>
            </div>
            <div>
              <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">IP Address</p>
              <p class="text-sm text-gray-900">{{ selectedItem.ip_address || '—' }}</p>
            </div>
          </div>

          <div v-if="selectedItem.reason" class="p-3 bg-yellow-50 border border-yellow-100 rounded-md">
            <p class="text-xs font-semibold text-yellow-800 uppercase tracking-wider mb-1">Reason / Note</p>
            <p class="text-sm text-yellow-900">{{ selectedItem.reason }}</p>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Before State</p>
                <button v-if="selectedItem.old_value" @click="copy(selectedItem.old_value)" class="text-xs text-primary-600 hover:text-primary-800 font-medium">Copy JSON</button>
              </div>
              <div class="bg-gray-900 rounded-lg p-4 overflow-x-auto max-h-96">
                <pre class="text-xs text-green-400 whitespace-pre-wrap font-mono">{{ prettyJson(selectedItem.old_value) }}</pre>
              </div>
            </div>
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">After State</p>
                <button v-if="selectedItem.new_value" @click="copy(selectedItem.new_value)" class="text-xs text-primary-600 hover:text-primary-800 font-medium">Copy JSON</button>
              </div>
              <div class="bg-gray-900 rounded-lg p-4 overflow-x-auto max-h-96">
                <pre class="text-xs text-green-400 whitespace-pre-wrap font-mono">{{ prettyJson(selectedItem.new_value) }}</pre>
              </div>
            </div>
          </div>
        </div>

        <div class="px-6 py-4 border-t border-gray-200 flex justify-end">
          <button @click="selectedItem = null" class="btn-secondary px-6">Close</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import api, { statusBadgeClass } from '@/utils/api'
import Breadcrumb from '@/components/Breadcrumb.vue'

const items = ref([])
const total = ref(0)
const loading = ref(false)
const page = ref(1)
const pageSize = ref(25)
const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const users = ref([])
const actions = ['CREATE', 'UPDATE', 'DELETE', 'TRANSITION', 'LOGIN', 'LOGOUT']
const entityTypes = ref([])

const filterDateFrom = ref(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
const filterDateTo = ref(new Date().toISOString().split('T')[0])
const filterActor = ref('')
const filterAction = ref('')
const filterEntityType = ref('')

const selectedItem = ref(null)

function handleFilterChange() {
  page.value = 1
  load()
}

async function load() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      page_size: pageSize.value,
      date_from: filterDateFrom.value ? `${filterDateFrom.value}T00:00:00Z` : undefined,
      date_to: filterDateTo.value ? `${filterDateTo.value}T23:59:59Z` : undefined,
      actor_id: filterActor.value || undefined,
      action: filterAction.value || undefined,
      entity_type: filterEntityType.value || undefined
    }

    const { data } = await api.get('/audit-log', { params })
    items.value = data.items
    total.value = data.total
  } catch (e) {
    console.error('Failed to load audit logs:', e)
    if (e.response?.status === 400) {
        alert(e.response.data.detail || 'Invalid filter parameters')
    }
  } finally {
    loading.value = false
  }
}

async function fetchUsers() {
    try {
        const { data } = await api.get('/users', { params: { limit: 100 } })
        users.value = data.items
    } catch (e) {
        console.error('Failed to fetch users:', e)
    }
}

async function fetchEntityTypes() {
    try {
        const { data } = await api.get('/audit-log/entity-types')
        entityTypes.value = data
    } catch (e) {
        console.error('Failed to fetch entity types:', e)
    }
}

function viewDetail(item) {
    selectedItem.value = item
}

function formatDateTime(val) {
    if (!val) return '—'
    return new Date(val).toISOString().replace('T', ' ').split('.')[0]
}

function formatEntityType(val) {
    if (!val) return '—'
    return val.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

function getChangedFields(item) {
    if (item.action === 'CREATE') return 'All fields (Initial creation)'
    if (item.action === 'DELETE') return 'All fields (Deletion)'
    
    // For UPDATE and others, try to extract keys from JSON
    try {
        const val = item.new_value || item.old_value
        if (!val) return '—'
        const obj = typeof val === 'string' ? JSON.parse(val) : val
        const keys = Object.keys(obj).filter(k => !['id', 'created_at', 'updated_at', 'scheme_id'].includes(k))
        if (keys.length === 0) return '—'
        if (keys.length > 3) return `${keys.slice(0, 3).join(', ')} (+${keys.length - 3} more)`
        return keys.join(', ')
    } catch {
        // Fallback to manual descriptions for legacy logs
        if (item.action === 'NAME_CHANGE') return 'full_name'
        if (item.action === 'ROLE_CHANGE') return 'role'
        if (item.action === 'ACTIVATE' || item.action === 'DEACTIVATE') return 'is_active'
        if (item.action === 'RESET') return 'password'
        return '—'
    }
}

function prettyJson(val) {
    if (!val) return 'null'
    try {
        const obj = typeof val === 'string' ? JSON.parse(val) : val
        return JSON.stringify(obj, null, 2)
    } catch {
        return val
    }
}

async function copy(val) {
    if (!val) return
    const text = prettyJson(val)
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text)
            alert('JSON copied to clipboard')
        } else {
            throw new Error('Clipboard API not available')
        }
    } catch (err) {
        // Fallback for older browsers or non-secure contexts
        const textArea = document.createElement("textarea")
        textArea.value = text
        document.body.appendChild(textArea)
        textArea.select()
        try {
            document.execCommand('copy')
            alert('JSON copied to clipboard (fallback)')
        } catch (copyErr) {
            console.error('Fallback copy failed', copyErr)
            alert('Failed to copy JSON')
        }
        document.body.removeChild(textArea)
    }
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

onMounted(() => {
    fetchUsers()
    fetchEntityTypes()
    load()
})
</script>
