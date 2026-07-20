<template>
  <div
    class="card p-5 transition-shadow"
    :class="to ? 'cursor-pointer hover:shadow-md focus-within:ring-2 focus-within:ring-primary-500' : ''"
    :role="to ? 'link' : undefined"
    :tabindex="to ? 0 : undefined"
    @click="navigate"
    @keydown.enter.prevent="navigate"
    @keydown.space.prevent="navigate"
  >
    <div class="flex items-center">
      <div :class="`flex-shrink-0 h-12 w-12 rounded-lg flex items-center justify-center ${bg}`">
        <component :is="icon" :class="`h-6 w-6 ${color}`" />
      </div>
      <div class="ml-4 min-w-0 flex-1">
        <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">{{ label }}</p>

        <!-- Loading skeleton -->
        <div v-if="loading" class="mt-1 h-7 w-20 bg-gray-200 rounded animate-pulse" aria-hidden="true"></div>

        <!-- Error state -->
        <div v-else-if="error" class="mt-1 flex items-center gap-2 flex-wrap">
          <p class="text-sm text-red-600">Could not load</p>
          <button
            type="button"
            class="text-xs font-medium text-primary-600 hover:text-primary-800 underline"
            @click.stop="load"
          >
            Retry
          </button>
        </div>

        <!-- Value -->
        <p v-else class="mt-1 text-2xl font-bold text-gray-900 truncate">{{ displayValue }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  label: { type: String, required: true },
  icon: { type: [Object, Function], required: true },
  bg: { type: String, default: 'bg-gray-50' },
  color: { type: String, default: 'text-gray-600' },
  /** async () => raw value */
  fetcher: { type: Function, required: true },
  /** (raw) => display string */
  formatter: { type: Function, default: (v) => (v == null ? '0' : Number(v).toLocaleString()) },
  /** router location: { path, query? } */
  to: { type: Object, default: null },
})

const router = useRouter()
const loading = ref(true)
const error = ref(false)
const displayValue = ref('')

async function load() {
  loading.value = true
  error.value = false
  try {
    const raw = await props.fetcher()
    displayValue.value = props.formatter(raw)
  } catch {
    error.value = true
    displayValue.value = ''
  } finally {
    loading.value = false
  }
}

function navigate() {
  if (!props.to) return
  router.push(props.to)
}

onMounted(load)

</script>
