<script setup>
import { ref, computed, onMounted } from 'vue'
import portalApi from '@/utils/portalApi'
import { formatCents, formatDate, statusBadgeClass } from '@/utils/api'
import { usePortalAuthStore } from '@/stores/portalAuth'

const portalAuth = usePortalAuthStore()
const member = computed(() => portalAuth.member)

const benefits = ref([])
const claims = ref([])
const loading = ref(true)

async function loadDashboardData() {
  loading.value = true
  try {
    const [bRes, cRes] = await Promise.all([
      portalApi.get('/benefits'),
      portalApi.get('/claims?page=1&page_size=5'),
    ])
    benefits.value = bRes.data
    claims.value = cRes.data
  } catch (err) {
    console.error('Failed to load dashboard data:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDashboardData()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Greeting & Member Banner -->
    <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <div class="inline-flex items-center space-x-2 mb-2">
          <span class="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
            {{ member?.scheme_name }}
          </span>
          <span :class="statusBadgeClass(member?.status)">
            {{ member?.status }}
          </span>
        </div>
        <h2 class="text-2xl font-bold text-slate-900">
          Welcome back, {{ member?.first_name }} {{ member?.surname }}
        </h2>
        <div class="mt-2 text-sm text-slate-600 flex flex-wrap gap-x-6 gap-y-1">
          <div><strong class="text-slate-700">Membership No:</strong> {{ member?.membership_number }}</div>
          <div><strong class="text-slate-700">ID Number:</strong> {{ member?.masked_id_number }}</div>
          <div><strong class="text-slate-700">Plan Option:</strong> {{ member?.plan_option_name }}</div>
          <div><strong class="text-slate-700">Member Since:</strong> {{ formatDate(member?.join_date) }}</div>
        </div>
      </div>
    </div>

    <!-- Benefit Summary Cards -->
    <div>
      <div class="flex justify-between items-center mb-3">
        <h3 class="text-lg font-bold text-slate-900">Benefit Summary (2026)</h3>
        <router-link to="/portal/benefits" class="text-xs font-semibold text-indigo-700 hover:text-indigo-900">
          View All Benefits &rarr;
        </router-link>
      </div>

      <div v-if="loading" class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div v-for="i in 3" :key="i" class="h-28 bg-white rounded-xl animate-pulse border border-slate-200"></div>
      </div>

      <div v-else-if="benefits.length === 0" class="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
        No active benefit limits configured for your plan option.
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          v-for="b in benefits.slice(0, 3)"
          :key="b.id"
          class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
        >
          <div class="flex justify-between items-start">
            <span class="text-xs font-bold uppercase tracking-wider text-slate-500">
              {{ b.category.replace('_', ' ') }}
            </span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {{ b.limit_type }}
            </span>
          </div>

          <div>
            <div class="text-2xl font-extrabold text-slate-900">
              {{ formatCents(b.remaining_value) }}
            </div>
            <div class="text-xs text-slate-500 mt-0.5">
              Remaining out of {{ formatCents(b.limit_value) }}
            </div>
          </div>

          <!-- Progress bar -->
          <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              class="bg-indigo-600 h-2 rounded-full transition-all duration-300"
              :style="{ width: `${Math.min(100, (b.applied_value / (b.limit_value || 1)) * 100)}%` }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Claims Overview -->
    <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-lg font-bold text-slate-900">Recent Claims</h3>
        <router-link to="/portal/claims" class="text-xs font-semibold text-indigo-700 hover:text-indigo-900">
          View All Claims History &rarr;
        </router-link>
      </div>

      <div v-if="loading" class="space-y-3">
        <div v-for="i in 3" :key="i" class="h-12 bg-slate-100 rounded-lg animate-pulse"></div>
      </div>

      <div v-else-if="claims.length === 0" class="text-center py-8 text-sm text-slate-500">
        No claims recorded on your account yet.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-xs text-slate-700">
          <thead class="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th class="px-4 py-2.5">Claim Ref</th>
              <th class="px-4 py-2.5">Service Date</th>
              <th class="px-4 py-2.5">Billed</th>
              <th class="px-4 py-2.5">Approved</th>
              <th class="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="c in claims" :key="c.id" class="hover:bg-slate-50 transition-colors">
              <td class="px-4 py-3 font-semibold text-slate-900">{{ c.claim_number }}</td>
              <td class="px-4 py-3">{{ formatDate(c.service_date) }}</td>
              <td class="px-4 py-3 font-medium">{{ formatCents(c.total_billed_cents) }}</td>
              <td class="px-4 py-3 font-medium text-emerald-700">{{ formatCents(c.total_approved_cents) }}</td>
              <td class="px-4 py-3">
                <span :class="statusBadgeClass(c.status)">
                  {{ c.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
