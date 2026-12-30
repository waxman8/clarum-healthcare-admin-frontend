<template>
  <div class="card overflow-hidden" data-testid="trace-panel">
    <div class="px-6 py-4 bg-gray-50 flex items-center justify-between" :class="open ? 'border-b border-gray-200' : ''">
      <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Why this outcome?</h3>
      <div class="flex items-center gap-3">
        <button v-if="open && stages.length" type="button" @click="copyTrace" class="text-xs text-primary-600 hover:underline">
          {{ copied ? 'Copied' : 'Copy trace' }}
        </button>
        <button type="button" @click="open = !open" :aria-expanded="open" class="btn-secondary text-xs">{{ open ? 'Hide' : 'View' }}</button>
      </div>
    </div>

    <div v-if="open">
      <p v-if="error" class="p-6 text-sm text-red-600">{{ error }}</p>
      <p v-else-if="!stages.length" class="p-6 text-sm text-gray-500 text-center">No adjudication trace is available for this claim.</p>
      <div v-else class="divide-y divide-gray-100">
        <div
          v-for="stage in stages"
          :key="stage.stage"
          class="p-4"
          :class="stage.is_decisive ? 'border-2 border-primary-500 rounded-md m-2' : ''"
          :data-testid="'trace-stage-' + stage.stage_name"
          :data-status="stage.status"
        >
          <div class="flex items-center gap-3">
            <span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold">{{ stage.stage }}</span>
            <span class="text-sm font-semibold text-gray-800">{{ stageLabel(stage.stage_name) }}</span>
            <span class="px-2 py-0.5 rounded text-xs font-bold uppercase" :class="statusClass(stage.status)">{{ stage.status }}</span>
            <span v-if="stage.is_decisive" class="text-xs text-primary-700 font-medium">Decisive stage</span>
            <span class="ml-auto text-xs text-gray-600">{{ formatCents(stage.amounts.before_cents) }} → {{ formatCents(stage.amounts.after_cents) }}</span>
            <button
              type="button"
              @click="toggle(stage.stage)"
              :aria-expanded="!!expanded[stage.stage]"
              class="text-xs text-primary-600 hover:underline"
            >{{ expanded[stage.stage] ? 'Collapse' : 'Expand' }}</button>
          </div>

          <div v-if="expanded[stage.stage]" class="mt-3 ml-9 space-y-3">
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div class="bg-gray-50 rounded p-2"><p class="text-gray-500">Before</p><p class="font-semibold">{{ formatCents(stage.amounts.before_cents) }}</p></div>
              <div class="bg-gray-50 rounded p-2"><p class="text-gray-500">After</p><p class="font-semibold">{{ formatCents(stage.amounts.after_cents) }}</p></div>
              <div class="bg-gray-50 rounded p-2"><p class="text-gray-500">Change</p><p class="font-semibold">{{ formatCents(stage.amounts.delta_cents) }}</p></div>
              <div v-if="stage.amounts.member_liability_cents" class="bg-gray-50 rounded p-2"><p class="text-gray-500">Member liability</p><p class="font-semibold">{{ formatCents(stage.amounts.member_liability_cents) }}</p></div>
              <div v-if="stage.amounts.copayment_cents" class="bg-gray-50 rounded p-2"><p class="text-gray-500">Co-payment</p><p class="font-semibold">{{ formatCents(stage.amounts.copayment_cents) }}</p></div>
              <div v-for="(amount, bucket) in stage.amounts.buckets" :key="bucket" class="bg-gray-50 rounded p-2">
                <p class="text-gray-500">{{ bucket }}</p><p class="font-semibold">{{ formatCents(amount) }}</p>
              </div>
            </div>
            <p v-if="!stage.matched_rules.length" class="text-xs text-gray-500">This stage did not run.</p>
            <div
              v-for="(rule, i) in stage.matched_rules"
              :key="i"
              class="flex items-start gap-2 text-xs p-2 rounded-md bg-gray-50"
            >
              <span class="shrink-0 px-1.5 py-0.5 rounded font-bold uppercase" :class="statusClass(rule.status)">{{ rule.result }}</span>
              <span class="font-mono text-gray-700">{{ rule.rule_code }}</span>
              <span v-if="rule.tariff_code" class="font-mono text-gray-500">[{{ rule.tariff_code }}]</span>
              <span class="text-gray-600 flex-1">{{ describe(rule.detail) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import api, { formatCents } from '@/utils/api'

const props = defineProps({
  claimId: { type: Number, required: true },
  claimNumber: { type: String, default: '' },
  claimStatus: { type: String, default: '' },
})

const STAGE_LABELS = {
  ADMIN: 'Admin checks',
  INDUSTRY: 'Industry rules',
  PMB: 'PMB eligibility',
  CLINICAL: 'Clinical rules',
  SCHEME: 'Scheme rules',
  PMB_OVERRIDE: 'PMB override',
  RATE_CALC: 'Rate calculation',
}
const MONEY_KEYS = ['nhrpl_rate', 'base_rate', 'approved_before_copay', 'copayment', 'scheme_pays', 'member_liability', 'available', 'billed']

const stages = ref([])
const open = ref(true)
const expanded = ref({})
const copied = ref(false)
const error = ref('')

const stageLabel = (name) => STAGE_LABELS[name] || name
const statusClass = (status) => ({
  pass: 'bg-green-100 text-green-800',
  partial: 'bg-yellow-100 text-yellow-800',
  reject: 'bg-red-100 text-red-800',
}[status] || 'bg-gray-100 text-gray-600')

function toggle(stage) {
  expanded.value = { ...expanded.value, [stage]: !expanded.value[stage] }
}

function describe(detail) {
  const text = detail.message || detail.reason || detail.note
  if (text) return text
  return Object.entries(detail)
    .filter(([, v]) => v !== null && v !== undefined)
    .map(([k, v]) => {
      const isMoney = typeof v === 'number' && (MONEY_KEYS.includes(k) || k.endsWith('_cents'))
      return `${k.replace(/_cents$/, '').replace(/_/g, ' ')}: ${isMoney ? formatCents(v) : v}`
    })
    .join(' · ')
}

function traceText() {
  const lines = [`Adjudication trace for claim ${props.claimNumber} (${props.claimStatus})`]
  for (const s of stages.value) {
    lines.push('', `${s.stage}. ${stageLabel(s.stage_name)} — ${s.status.toUpperCase()}${s.is_decisive ? ' (decisive)' : ''}`)
    lines.push(`   Amount: ${formatCents(s.amounts.before_cents)} → ${formatCents(s.amounts.after_cents)}`)
    for (const r of s.matched_rules) {
      lines.push(`   [${r.result}] ${r.rule_code}${r.tariff_code ? ' (' + r.tariff_code + ')' : ''} ${describe(r.detail)}`.trimEnd())
    }
  }
  return lines.join('\n')
}

async function copyTrace() {
  try {
    await navigator.clipboard.writeText(traceText())
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    error.value = 'Could not copy the trace to the clipboard'
  }
}

async function load() {
  error.value = ''
  try {
    const r = await api.get(`/claims/${props.claimId}/trace`)
    stages.value = r.data
  } catch {
    error.value = 'Could not load the adjudication trace'
  }
}

watch(() => [props.claimId, props.claimStatus], load, { immediate: true })
</script>
