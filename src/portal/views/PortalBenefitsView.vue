<script setup>
import { ref, onMounted } from 'vue'
import portalApi from '@/utils/portalApi'
import { formatCents } from '@/utils/api'

const benefits = ref([])
const loading = ref(true)

async function loadBenefits() {
  loading.value = true
  try {
    const res = await portalApi.get('/benefits')
    benefits.value = res.data
  } catch (err) {
    console.error('Failed to load benefits:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadBenefits()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <div>
        <h2 class="text-2xl font-bold text-slate-900 tracking-tight">My Benefit Limits</h2>
        <p class="text-xs text-slate-500 mt-1">
          Annual cover limits, used balances, and remaining cover for the 2026 benefit year.
        </p>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
      <div v-for="i in 4" :key="i" class="h-10 bg-slate-100 rounded-lg animate-pulse"></div>
    </div>

    <!-- Empty State -->
    <div v-else-if="benefits.length === 0" class="bg-white rounded-xl border border-slate-200 p-12 text-center">
      <svg class="w-12 h-12 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
      <h3 class="text-sm font-semibold text-slate-800">No Benefit Limits Configured</h3>
      <p class="text-xs text-slate-500 mt-1">There are no specific limit rows configured for your current plan option.</p>
    </div>

    <!-- Benefits Table -->
    <div v-else class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-slate-700">
          <thead class="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th class="px-5 py-3">Benefit Category</th>
              <th class="px-5 py-3">Limit Type</th>
              <th class="px-5 py-3">Annual Limit</th>
              <th class="px-5 py-3">Used To Date</th>
              <th class="px-5 py-3">Remaining Cover</th>
              <th class="px-5 py-3">Usage Progress</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="b in benefits" :key="b.id" class="hover:bg-slate-50/80 transition-colors">
              <td class="px-5 py-4 font-bold text-slate-900">
                {{ b.category.replace('_', ' ') }}
              </td>
              <td class="px-5 py-4">
                <span class="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
                  {{ b.limit_type }}
                </span>
              </td>
              <td class="px-5 py-4 font-medium text-slate-900">
                {{ formatCents(b.limit_value) }}
              </td>
              <td class="px-5 py-4 font-medium text-amber-700">
                {{ formatCents(b.applied_value) }}
              </td>
              <td class="px-5 py-4 font-extrabold text-emerald-700 text-sm">
                {{ formatCents(b.remaining_value) }}
              </td>
              <td class="px-5 py-4 w-40">
                <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    class="bg-indigo-600 h-2 rounded-full"
                    :style="{ width: `${Math.min(100, (b.applied_value / (b.limit_value || 1)) * 100)}%` }"
                  ></div>
                </div>
                <div class="text-[10px] text-slate-400 mt-1 text-right">
                  {{ Math.round((b.applied_value / (b.limit_value || 1)) * 100) }}% Used
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
