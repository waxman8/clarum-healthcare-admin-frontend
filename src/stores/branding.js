import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/utils/api'

// Each palette is defined as RGB triplets (space-separated) matching Tailwind's CSS var format.
// Shade scale: 50 (lightest) → 900 (darkest)
export const PALETTES = {
  sapphire: {
    label: 'Sapphire',
    description: 'Classic blue — professional and trusted',
    preview: '#2563eb',
    shades: {
      50:  '239 246 255',
      100: '219 234 254',
      200: '191 219 254',
      300: '147 197 253',
      400: '96  165 250',
      500: '59  130 246',
      600: '37  99  235',
      700: '29  78  216',
      800: '30  64  175',
      900: '30  58  138',
    },
  },
  teal: {
    label: 'Teal',
    description: 'Ocean teal — fresh and modern',
    preview: '#0d9488',
    shades: {
      50:  '240 253 250',
      100: '204 251 241',
      200: '153 246 228',
      300: '94  234 212',
      400: '45  212 191',
      500: '20  184 166',
      600: '13  148 136',
      700: '15  118 110',
      800: '17  94  89',
      900: '19  78  74',
    },
  },
  forest: {
    label: 'Forest',
    description: 'Deep green — calm and reliable',
    preview: '#16a34a',
    shades: {
      50:  '240 253 244',
      100: '220 252 231',
      200: '187 247 208',
      300: '134 239 172',
      400: '74  222 128',
      500: '34  197 94',
      600: '22  163 74',
      700: '21  128 61',
      800: '22  101 52',
      900: '20  83  45',
    },
  },
  crimson: {
    label: 'Crimson',
    description: 'Bold red — strong and decisive',
    preview: '#e11d48',
    shades: {
      50:  '255 241 242',
      100: '255 228 230',
      200: '254 205 211',
      300: '253 164 175',
      400: '251 113 133',
      500: '244 63  94',
      600: '225 29  72',
      700: '190 18  60',
      800: '159 18  57',
      900: '136 19  55',
    },
  },
  plum: {
    label: 'Plum',
    description: 'Rich purple — distinctive and premium',
    preview: '#9333ea',
    shades: {
      50:  '250 245 255',
      100: '243 232 255',
      200: '233 213 255',
      300: '216 180 254',
      400: '192 132 252',
      500: '168 85  247',
      600: '147 51  234',
      700: '126 34  206',
      800: '107 33  168',
      900: '88  28  135',
    },
  },
  indigo: {
    label: 'Indigo',
    description: 'Deep indigo — authoritative and precise',
    preview: '#4338ca',
    shades: {
      50:  '238 242 255',
      100: '224 231 255',
      200: '199 210 254',
      300: '165 180 252',
      400: '129 140 248',
      500: '99  102 241',
      600: '79  70  229',
      700: '67  56  202',
      800: '55  48  163',
      900: '49  46  129',
    },
  },
  midnight: {
    label: 'Midnight',
    description: 'Slate grey — sharp and executive',
    preview: '#334155',
    shades: {
      50:  '248 250 252',
      100: '241 245 249',
      200: '226 232 240',
      300: '203 213 225',
      400: '148 163 184',
      500: '100 116 139',
      600: '71  85  105',
      700: '51  65  85',
      800: '30  41  59',
      900: '15  23  42',
    },
  },
  amber: {
    label: 'Amber',
    description: 'Warm gold — energetic and approachable',
    preview: '#d97706',
    shades: {
      50:  '255 251 235',
      100: '254 243 199',
      200: '253 230 138',
      300: '252 211 77',
      400: '251 191 36',
      500: '245 158 11',
      600: '217 119 6',
      700: '180 83  9',
      800: '146 64  14',
      900: '120 53  15',
    },
  },
}

export const useBrandingStore = defineStore('branding', () => {
  const palette = ref('sapphire')       // persisted / committed palette name
  const activePalette = ref('sapphire') // what's currently rendered (may be a preview)

  // Inject (or update) CSS variables on documentElement.style for maximum specificity.
  function _setCssVars(name) {
    const p = PALETTES[name]
    if (!p) return
    const root = document.documentElement
    for (const [shade, val] of Object.entries(p.shades)) {
      // Normalize spaces and wrap in rgb()
      const cleanVal = val.trim().split(/\s+/).join(' ')
      root.style.setProperty(`--c-${shade}`, `rgb(${cleanVal})`)
    }
  }

  // Inject (or update) a <style> element as a fallback/persistent mechanism.
  function _injectStyleVars(name) {
    const p = PALETTES[name]
    if (!p) return
    const vars = Object.entries(p.shades)
      .map(([shade, val]) => {
        const cleanVal = val.trim().split(/\s+/).join(' ')
        return `  --c-${shade}: rgb(${cleanVal}) !important;`
      })
      .join('\n')
    let el = document.getElementById('ha-palette')
    if (!el) {
      el = document.createElement('style')
      el.id = 'ha-palette'
    }
    el.textContent = `:root {\n${vars}\n} body {\n${vars}\n}`
    document.head.appendChild(el)
  }

  // Preview only: update visual without committing the palette name to the store.
  function previewPalette(name) {
    if (!PALETTES[name]) return
    activePalette.value = name
    _setCssVars(name)
    _injectStyleVars(name)
  }

  // Commit: record the palette AND update the visual.
  function applyPalette(name) {
    if (!PALETTES[name]) return
    palette.value = name
    activePalette.value = name
    _setCssVars(name)
    _injectStyleVars(name)
  }

  // Revert a live preview back to the saved palette.
  function cancelPreview() {
    activePalette.value = palette.value
    _setCssVars(palette.value)
    _injectStyleVars(palette.value)
  }

  async function loadFromScheme() {
    try {
      const res = await api.get('/schemes/me')
      applyPalette(res.data.palette || 'sapphire')
    } catch {
      // Not logged in or no scheme — leave default
    }
  }

  async function savePalette(name) {
    applyPalette(name)  // apply immediately; UI updates regardless of whether PATCH succeeds
    await api.patch('/schemes/me/theme', { palette: name })
  }

  return { palette, activePalette, applyPalette, previewPalette, cancelPreview, loadFromScheme, savePalette }
})
