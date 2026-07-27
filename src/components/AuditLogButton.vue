<template>
  <div class="inline-block">
    <button @click="openModal" class="btn-primary" v-bind="$attrs">
      <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      View Audits
    </button>

    <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div
        class="bg-white rounded-xl shadow-2xl flex flex-col resize overflow-hidden"
        style="width: 768px; height: 600px; min-width: 480px; min-height: 320px; max-width: 95vw; max-height: 95vh;"
      >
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

        <div class="flex-1 overflow-auto">
          <div v-if="loading" class="p-8 text-center text-sm text-gray-500">Loading audit log...</div>
          <div v-else-if="!logs.length" class="p-8 text-center text-sm text-gray-500">No audit entries found</div>
          <table v-else class="divide-y divide-gray-200" style="table-layout: fixed">
            <colgroup>
              <col v-for="col in columns" :key="col.key" :style="{ width: col.width + 'px' }" />
            </colgroup>
            <thead class="bg-gray-50 sticky top-0">
              <tr>
                <th
                  v-for="(col, i) in columns"
                  :key="col.key"
                  class="relative px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider select-none"
                >
                  {{ col.label }}
                  <span
                    v-if="i < columns.length - 1"
                    class="absolute top-0 right-0 z-10 h-full w-1.5 cursor-col-resize hover:bg-blue-400/50"
                    @mousedown="startResize(i, $event)"
                  ></span>
                </th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-100">
              <tr v-for="entry in logs" :key="entry.id">
                <td class="px-4 py-3 truncate text-xs text-gray-500">{{ formatDateTime(entry.timestamp) }}</td>
                <td class="px-4 py-3 truncate text-sm text-gray-900">{{ entry.entity_label || '—' }}</td>
                <td class="px-4 py-3 truncate">
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">{{ entry.action }}</span>
                </td>
                <td class="px-4 py-3 truncate text-sm text-gray-700">{{ entry.user_name || '—' }}</td>
                <td class="px-4 py-3 truncate text-xs text-gray-500">
                  <span v-if="entry.old_value" class="block truncate" :title="entry.old_value">old: {{ entry.old_value }}</span>
                  <span v-if="entry.new_value" class="block truncate" :title="entry.new_value">new: {{ entry.new_value }}</span>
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

const columns = ref([
  { key: 'when', label: 'When', width: 140 },
  { key: 'item', label: 'Item', width: 220 },
  { key: 'action', label: 'Action', width: 110 },
  { key: 'by', label: 'By', width: 150 },
  { key: 'details', label: 'Details', width: 260 },
])

function startResize(index, event) {
  event.preventDefault()
  const startX = event.clientX
  const startWidth = columns.value[index].width
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'

  function onMouseMove(moveEvent) {
    const delta = moveEvent.clientX - startX
    columns.value[index].width = Math.max(60, startWidth + delta)
  }

  function onMouseUp() {
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
  }

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
}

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
