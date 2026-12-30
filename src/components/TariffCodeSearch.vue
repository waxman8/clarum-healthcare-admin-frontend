<template>
  <div data-testid="tariff-code-search">
    <!-- Selected code badge -->
    <div
      v-if="selected"
      class="form-input flex items-center gap-2 border border-green-500 px-2 py-1"
      :class="disabled ? 'bg-gray-50' : ''"
      :title="selectedLabel"
      data-testid="code-search-selected"
    >
      <span class="flex-1 min-w-0 truncate text-sm">
        <span class="font-mono font-medium text-green-700">{{ selected.code }}</span><span v-if="selected.description" class="text-gray-600"> — {{ selected.description }}</span>
      </span>
      <button
        type="button"
        @click="clear"
        :disabled="disabled"
        aria-label="Clear Tariff code"
        class="shrink-0 text-gray-400 hover:text-red-500 text-sm leading-none disabled:cursor-not-allowed"
      >×</button>
    </div>

    <template v-else>
      <input
        ref="inputRef"
        v-model="searchText"
        type="text"
        class="form-input"
        role="combobox"
        aria-label="Tariff code"
        aria-autocomplete="list"
        :aria-expanded="isOpen"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        autocomplete="off"
        @input="onInput"
        @focus="onFocus"
        @blur="close"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter.prevent="onEnter"
        @keydown.esc.prevent="close"
        @keydown.tab="onTab"
      />
      <!-- Search results dropdown -->
      <div
        v-if="isOpen"
        ref="listRef"
        role="listbox"
        class="mt-1 border border-gray-200 rounded-lg shadow-sm max-h-40 overflow-y-auto bg-white z-10"
      >
        <button
          v-for="(item, i) in results"
          :key="item.id ?? item.code"
          type="button"
          role="option"
          tabindex="-1"
          :aria-selected="i === highlightIndex"
          :title="item.description"
          @mousedown.prevent="pick(item)"
          @mouseenter="highlightIndex = i"
          :class="[
            'w-full flex items-center gap-2 text-left px-3 py-2 text-sm border-b border-gray-100 last:border-0',
            i === highlightIndex ? 'bg-primary-50' : 'hover:bg-gray-50',
          ]"
        >
          <span class="font-mono font-medium text-gray-900 shrink-0">{{ item.code }}</span>
          <span class="text-gray-500 text-xs truncate">{{ item.description }}</span>
        </button>
      </div>
      <p v-if="noResults" class="mt-1 text-xs text-gray-500">No results — check code</p>
      <p v-else-if="searchFailed" class="mt-1 text-xs text-red-600">Search failed — try again</p>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import api from '@/utils/api'

const props = defineProps({
  modelValue: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  placeholder: { type: String, default: 'Search tariff code or description...' },
  // Accepted for a later refinement; results are not filtered by discipline yet.
  discipline: { type: String, default: null },
})

const emit = defineEmits(['update:modelValue'])

const inputRef = ref(null)
const listRef = ref(null)
const searchText = ref('')
const results = ref([])
const selected = ref(null)
const open = ref(false)
const noResults = ref(false)
const searchFailed = ref(false)
const highlightIndex = ref(-1)
let searchTimer = null
let requestId = 0

const isOpen = computed(() => open.value && results.value.length > 0)
const selectedLabel = computed(() => {
  if (!selected.value) return ''
  return selected.value.description ? `${selected.value.code} — ${selected.value.description}` : selected.value.code
})

function cancelSearch() {
  clearTimeout(searchTimer)
  requestId++
}

function resetSearch() {
  cancelSearch()
  searchText.value = ''
  results.value = []
  open.value = false
  noResults.value = false
  searchFailed.value = false
  highlightIndex.value = -1
}

async function search(q) {
  const r = await api.get('/reference/tariffs', { params: { search: q, page_size: 20 } })
  return (r.data.items || []).slice(0, 20)
}

function onInput() {
  cancelSearch()
  results.value = []
  open.value = false
  noResults.value = false
  searchFailed.value = false
  highlightIndex.value = -1

  const q = searchText.value.trim()
  if (!q) return
  const id = requestId
  searchTimer = setTimeout(async () => {
    try {
      const items = await search(q)
      if (id !== requestId) return
      results.value = items
      noResults.value = items.length === 0
      open.value = true
    } catch {
      if (id !== requestId) return
      searchFailed.value = true
    }
  }, 300)
}

function onFocus() {
  if (results.value.length) open.value = true
}

function close() {
  open.value = false
}

function move(step) {
  if (!results.value.length) return
  open.value = true
  const n = results.value.length
  if (highlightIndex.value < 0) {
    highlightIndex.value = step > 0 ? 0 : n - 1
  } else {
    highlightIndex.value = (highlightIndex.value + step + n) % n
  }
  nextTick(() => {
    listRef.value?.children[highlightIndex.value]?.scrollIntoView({ block: 'nearest' })
  })
}

function onEnter() {
  if (isOpen.value && highlightIndex.value >= 0) pick(results.value[highlightIndex.value])
}

function onTab(event) {
  if (event.shiftKey || !isOpen.value || highlightIndex.value < 0) return
  event.preventDefault()
  pick(results.value[highlightIndex.value])
}

function pick(item) {
  resetSearch()
  selected.value = { code: item.code, description: item.description }
  emit('update:modelValue', item.code)
}

function clear() {
  if (props.disabled) return
  resetSearch()
  selected.value = null
  emit('update:modelValue', '')
  nextTick(() => inputRef.value?.focus())
}

// Keep the badge in step with changes made by the parent.
watch(
  () => props.modelValue,
  async (value) => {
    if ((value || '') === (selected.value?.code || '')) return
    resetSearch()
    if (!value) {
      selected.value = null
      return
    }
    selected.value = { code: value, description: '' }
    const id = requestId
    try {
      const match = (await search(value)).find((item) => item.code === value)
      if (id === requestId && match) selected.value = { code: match.code, description: match.description }
    } catch { /* the code alone is still shown */ }
  },
  { immediate: true },
)

onBeforeUnmount(cancelSearch)
</script>
