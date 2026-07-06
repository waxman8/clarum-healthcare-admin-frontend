<template>
  <!-- Backdrop -->
  <Teleport to="body">
    <Transition name="backdrop">
      <div v-if="open" class="fixed inset-0 bg-black/40 z-40" @click="cancel" />
    </Transition>

    <!-- Panel -->
    <Transition name="panel">
      <div
        v-if="open"
        class="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-50 flex flex-col"
      >
        <!-- Header -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-gray-200"
             :style="{ backgroundColor: currentPreviewColor, color: '#fff' }">
          <div>
            <h2 class="text-base font-semibold">Scheme Branding</h2>
            <p class="text-xs opacity-80 mt-0.5">Choose a colour palette for {{ schemeName }}</p>
          </div>
          <button @click="cancel" class="text-white/80 hover:text-white transition-colors">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Palette grid -->
        <div class="flex-1 overflow-y-auto p-6">
          <p class="text-xs font-medium text-gray-500 uppercase tracking-wide mb-4">Select palette</p>

          <div class="space-y-3">
            <button
              v-for="(p, key) in PALETTES"
              :key="key"
              @click="selectPalette(key)"
              class="w-full flex items-center gap-4 p-3 rounded-xl border-2 transition-all text-left"
              :class="selected === key
                ? 'border-current shadow-md scale-[1.01]'
                : 'border-gray-100 hover:border-gray-300 hover:shadow-sm'"
              :style="selected === key ? { borderColor: p.preview } : {}"
            >
              <!-- Swatch strip -->
              <div class="flex-shrink-0 flex rounded-lg overflow-hidden h-10 w-20 shadow-sm">
                <div v-for="shade in swatchShades" :key="shade"
                     class="flex-1 h-full"
                     :style="{ backgroundColor: rgbToHex(p.shades[shade]) }" />
              </div>

              <!-- Label -->
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-gray-900">{{ p.label }}</span>
                  <span v-if="selected === key"
                        class="text-xs font-medium px-2 py-0.5 rounded-full text-white"
                        :style="{ backgroundColor: p.preview }">Active</span>
                </div>
                <p class="text-xs text-gray-500 mt-0.5 truncate">{{ p.description }}</p>
              </div>

              <!-- Check -->
              <div v-if="selected === key" class="flex-shrink-0 h-5 w-5 rounded-full flex items-center justify-center" :style="{ backgroundColor: p.preview }">
                <svg class="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                </svg>
              </div>
            </button>
          </div>
        </div>

        <!-- Preview strip + footer -->
        <div class="border-t border-gray-200 p-6 space-y-4">
          <!-- Live preview bar -->
          <div class="rounded-xl overflow-hidden shadow-sm">
            <div class="flex h-2">
              <div v-for="shade in previewShades" :key="shade" class="flex-1 h-full"
                   :style="{ backgroundColor: rgbToHex(PALETTES[selected].shades[shade]) }" />
            </div>
            <div class="p-3 flex items-center gap-3"
                 :style="{ backgroundColor: rgbToHex(PALETTES[selected].shades['900']) }">
              <div class="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                   :style="{ backgroundColor: PALETTES[selected].preview }">
                {{ schemeCode }}
              </div>
              <div>
                <p class="text-xs font-semibold text-white">{{ schemeName }}</p>
                <p class="text-xs" :style="{ color: rgbToHex(PALETTES[selected].shades['300']) }">Administration Platform</p>
              </div>
            </div>
          </div>

          <!-- Buttons -->
          <div class="flex gap-3">
            <button @click="cancel" class="flex-1 px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button
              @click="apply"
              :disabled="saving || selected === brandingStore.palette"
              class="flex-1 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              :style="{ backgroundColor: PALETTES[selected].preview }"
            >
              <span v-if="saving">Saving…</span>
              <span v-else-if="selected === brandingStore.palette">Applied</span>
              <span v-else>Apply Palette</span>
            </button>
          </div>
          <p class="text-xs text-gray-400 text-center">Changes apply immediately and persist for all users of this scheme.</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { PALETTES, useBrandingStore } from '@/stores/branding'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({ open: Boolean })
const emit = defineEmits(['close', 'saved'])

const brandingStore = useBrandingStore()
const authStore = useAuthStore()

const selected = ref(brandingStore.palette)
const saving = ref(false)

// Keep local selection in sync when panel opens
watch(() => props.open, (v) => {
  if (v) selected.value = brandingStore.palette
})

const schemeName = computed(() => {
  const name = authStore.user?.scheme_name || ''
  return name.replace(/ Medical Scheme$/i, '') || 'Scheme'
})
const schemeCode = computed(() => authStore.user?.scheme_code?.slice(0, 2) || 'HA')

// Shades shown in swatch strip (light → dark progression)
const swatchShades = ['200', '400', '600', '800']
const previewShades = ['100', '200', '300', '400', '500', '600', '700', '800', '900']

const currentPreviewColor = computed(() => {
  // Use selected (local ref) if the panel is open to show live preview of selection,
  // falling back to activePalette from store.
  return PALETTES[selected.value]?.preview || PALETTES[brandingStore.activePalette]?.preview || '#2563eb'
})

function rgbToHex(rgb) {
  // Convert "R G B" triplet to #rrggbb
  const parts = rgb.trim().split(/\s+/).map(Number)
  return '#' + parts.map(n => n.toString(16).padStart(2, '0')).join('')
}

function selectPalette(key) {
  selected.value = key
  // Live preview: update CSS vars immediately without committing to the store.
  // The Apply button compares selected vs brandingStore.palette (saved), so it
  // stays enabled until the user explicitly saves.
  brandingStore.previewPalette(key)
}

function cancel() {
  // Revert any live preview back to the last saved palette, then close
  brandingStore.cancelPreview()
  emit('close')
}

async function apply() {
  saving.value = true
  try {
    await brandingStore.savePalette(selected.value)
    emit('saved', selected.value)
  } catch (e) {
    // savePalette already applied locally — the visual change is live.
    // Log the failure but don't block the user; it just won't persist on refresh.
    console.error('Failed to persist palette to server:', e?.response?.data || e)
  } finally {
    saving.value = false
    emit('close')
  }
}
</script>

<style scoped>
.backdrop-enter-active, .backdrop-leave-active { transition: opacity 0.2s ease; }
.backdrop-enter-from, .backdrop-leave-to { opacity: 0; }

.panel-enter-active, .panel-leave-active { transition: transform 0.25s ease; }
.panel-enter-from, .panel-leave-to { transform: translateX(100%); }
</style>
