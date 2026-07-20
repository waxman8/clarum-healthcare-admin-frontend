<template>
  <div class="inline-block">
    <button @click="openModal" class="btn-secondary" v-bind="$attrs">
      <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      View Audits
    </button>

    <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">
        <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 class="text-lg font-semibold text-gray-900">{{ title }}</h3>
          <button @click="showModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="px-6 py-3 border-b border-gray-200">
          <div class="relative">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
            </svg>
            <input
              v-model="search"
              type="text"
              placeholder="Search item, action, user, or details..."
              class="form-input pl-9"
              @input="debounceSearch"
            />
          </div>
        </div>

        <div class="flex-1 overflow-y-auto">
          <div v-if="loading" class="p-8 text-center text-sm text-gray-500">Loading audit log...</div>
          <div v-else-if="!logs.length" class="p-8 text-center text-sm text-gray-500">No audit entries found</div>
          <table v-else class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50 sticky top-0">
              <tr>
                <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">When</th>
                <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">By</th>
                <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-100">
              <tr v-for="entry in logs" :key="entry.id">
                <td class="px-4 py-3 whitespace-nowrap text-xs text-gray-500">{{ formatDateTime(entry.timestamp) }}</td>
                <td class="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{{ entry.entity_label || '—' }}</td>
                <td class="px-4 py-3 whitespace-nowrap">
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">{{ entry.action }}</span>
                </td>
                <td class="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{{ entry.user_name || '—' }}</td>
                <td class="px-4 py-3 text-xs text-gray-500">
                  <span v-if="entry.old_value" class="block truncate max-w-xs" :title="entry.old_value">old: {{ entry.old_value }}</span>
                  <span v-if="entry.new_value" class="block truncate max-w-xs" :title="entry.new_value">new: {{ entry.new_value }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="pages > 1" class="px-6 py-3 border-t border-gray-200 flex items-center justify-between bg-gray-50">
          <p class="text-sm text-gray-700">Page {{ page }} of {{ pages }} &bull; {{ total }} total</p>
          <div class="flex space-x-2">
            <button
              @click="changePage(page - 1)"
              :disabled="page <= 1"
              class="px-3 py-1.5 text-sm border border-gray-300 rounded-md disabled:opacity-50 hover:bg-white transition-colors"
            >Previous</button>
            <button
              @click="changePage(page + 1)"
              :disabled="page >= pages"
              class="px-3 py-1.5 text-sm border border-gray-300 rounded-md disabled:opacity-50 hover:bg-white transition-colors"
            >Next</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import api from '@/utils/api'

const props = defineProps({
  entityType: { type: String, required: true },
  title: { type: String, default: 'Audit Log' },
})

defineOptions({ inheritAttrs: false })

const showModal = ref(false)
const logs = ref([])
const loading = ref(false)
const page = ref(1)
const pages = ref(1)
const total = ref(0)
const search = ref('')
let searchTimer = null

function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString('en-ZA', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

async function loadLog() {
  loading.value = true
  try {
    const response = await api.get('/audit-log', {
      params: {
        entity_type: props.entityType,
        search: search.value || undefined,
        page: page.value,
        page_size: 20,
      },
    })
    logs.value = response.data.items
    total.value = response.data.total
    pages.value = response.data.pages
  } catch (e) {
    console.error('Failed to load audit log:', e)
  } finally {
    loading.value = false
  }
}

function openModal() {
  showModal.value = true
  page.value = 1
  search.value = ''
  loadLog()
}

function changePage(newPage) {
  if (newPage < 1 || newPage > pages.value) return
  page.value = newPage
  loadLog()
}

function debounceSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    loadLog()
  }, 350)
}
</script>
