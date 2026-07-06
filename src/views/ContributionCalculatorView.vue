<template>
  <div class="max-w-4xl mx-auto space-y-5">
    <div>
      <h2 class="text-lg font-semibold text-gray-900">Contribution Calculator</h2>
      <p class="text-sm text-gray-500">Calculate monthly contributions for any family composition across all plan options</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Input Form -->
      <div class="card p-6 space-y-5">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Family Composition</h3>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Plan Option</label>
          <select v-model="form.plan_option_id" class="form-input w-full" @change="calculate">
            <option value="">Select a plan...</option>
            <option v-for="plan in plans" :key="plan.id" :value="plan.id">
              {{ plan.name }}
            </option>
          </select>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Benefit Year</label>
          <select v-model="form.benefit_year" class="form-input w-full" @change="calculate">
            <option :value="2026">2026</option>
            <option :value="2025">2025</option>
          </select>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Adult Dependants (spouse / life partner / adult child 21+)</label>
          <div class="flex items-center space-x-3">
            <button @click="decrement('adult_dependants')" class="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100">-</button>
            <span class="w-8 text-center font-semibold text-gray-900">{{ form.adult_dependants }}</span>
            <button @click="increment('adult_dependants')" class="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100">+</button>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Children (under 21, or students under 28 full-time)</label>
          <div class="flex items-center space-x-3">
            <button @click="decrement('children')" class="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100">-</button>
            <span class="w-8 text-center font-semibold text-gray-900">{{ form.children }}</span>
            <button @click="increment('children')" class="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100">+</button>
          </div>
        </div>

        <button @click="calculate" :disabled="!form.plan_option_id || calculating" class="btn-primary w-full">
          <svg v-if="calculating" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Calculate
        </button>
      </div>

      <!-- Results -->
      <div class="card p-6">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Monthly Breakdown</h3>

        <div v-if="!result" class="text-center text-gray-400 text-sm py-12">
          Select a plan and click Calculate to see the breakdown.
        </div>

        <div v-else-if="result.error" class="text-sm text-red-600 p-4 bg-red-50 rounded-lg">
          {{ result.error }}
        </div>

        <div v-else class="space-y-4">
          <!-- Line items -->
          <table class="w-full">
            <thead>
              <tr class="text-xs text-gray-500 uppercase border-b border-gray-200">
                <th class="text-left pb-2">Member type</th>
                <th class="text-center pb-2">Count</th>
                <th class="text-right pb-2">Rate</th>
                <th class="text-right pb-2">Subtotal</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-for="line in result.lines" :key="line.member_type" class="text-sm">
                <td class="py-2 text-gray-700">
                  <span v-if="line.member_type === 'PRINCIPAL'">Principal Member</span>
                  <span v-else-if="line.member_type === 'ADULT_DEPENDANT'">Adult Dependant(s)</span>
                  <span v-else-if="line.member_type === 'CHILD'">Child(ren)</span>
                  <span v-else-if="line.member_type === 'CHILD_FREE'" class="text-gray-400 italic">Child(ren) — free (child cap)</span>
                </td>
                <td class="py-2 text-center text-gray-600">{{ line.count }}</td>
                <td class="py-2 text-right text-gray-600">{{ formatCents(line.rate_cents) }}</td>
                <td class="py-2 text-right font-medium text-gray-900">
                  <span v-if="line.member_type === 'CHILD_FREE'" class="text-gray-400">R0.00</span>
                  <span v-else>{{ formatCents(line.subtotal_cents) }}</span>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Child cap notice -->
          <div v-if="result.child_cap_applied" class="flex items-start space-x-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm">
            <svg class="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p class="text-amber-700">
              MSA 3-child cap applied. {{ result.children_billed }} children billed at child rate;
              {{ result.children_free }} covered at no additional cost.
            </p>
          </div>

          <!-- Total -->
          <div class="border-t-2 border-gray-900 pt-3 flex justify-between items-center">
            <span class="text-base font-semibold text-gray-900">Total Monthly</span>
            <span class="text-2xl font-bold text-primary-700">{{ formatCents(result.total_monthly_cents) }}</span>
          </div>
          <p class="text-xs text-gray-400">Annual: {{ formatCents(result.total_monthly_cents * 12) }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api, { formatCents } from '@/utils/api'

const plans = ref([])
const calculating = ref(false)
const result = ref(null)

const form = ref({
  plan_option_id: '',
  adult_dependants: 0,
  children: 0,
  benefit_year: 2026,
})

function increment(field) {
  form.value[field]++
  if (form.value.plan_option_id) calculate()
}

function decrement(field) {
  if (form.value[field] > 0) {
    form.value[field]--
    if (form.value.plan_option_id) calculate()
  }
}

async function calculate() {
  if (!form.value.plan_option_id) return
  calculating.value = true
  try {
    const res = await api.post('/billing/calculate-contribution', form.value)
    result.value = res.data
  } catch (e) {
    result.value = { error: e.response?.data?.detail || 'Calculation failed' }
  } finally {
    calculating.value = false
  }
}

onMounted(async () => {
  try {
    const res = await api.get('/plan-config/plans')
    plans.value = res.data
  } catch {
    console.error('Could not load plans')
  }
})
</script>
