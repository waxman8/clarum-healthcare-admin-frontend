<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold text-gray-900">Settings</h2>
      <button
        @click="brandingOpen = true"
        class="btn-primary flex items-center gap-2"
      >
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
        </svg>
        Customise Branding
      </button>
    </div>

    <BrandingPanel :open="brandingOpen" @close="brandingOpen = false" />

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Scheme Details -->
      <div class="card p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-4">Scheme Details</h3>
        <div v-if="loadingScheme" class="space-y-3">
          <div v-for="i in 5" :key="i" class="h-5 bg-gray-100 rounded animate-pulse"></div>
        </div>
        <dl v-else class="space-y-3">
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Scheme Name</dt>
            <dd class="text-sm font-medium text-gray-900">{{ scheme?.name ?? '—' }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Scheme Code</dt>
            <dd class="text-sm font-mono text-gray-900">{{ scheme?.code ?? '—' }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Registration Number</dt>
            <dd class="text-sm font-mono text-gray-900">{{ scheme?.registration_number ?? '—' }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">CMS Accreditation</dt>
            <dd class="text-sm font-mono text-gray-900">{{ scheme?.cms_accreditation_number ?? '—' }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Status</dt>
            <dd><span class="badge-active">Active</span></dd>
          </div>
        </dl>
      </div>

      <!-- User Account -->
      <div class="card p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-4">Your Account</h3>
        <dl class="space-y-3">
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Full Name</dt>
            <dd class="text-sm font-medium text-gray-900">{{ authStore.user?.full_name }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Email</dt>
            <dd class="text-sm text-gray-900">{{ authStore.user?.email }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Role</dt>
            <dd class="text-sm font-medium text-gray-900">{{ roleLabel }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Account Status</dt>
            <dd><span class="badge-active">Active</span></dd>
          </div>
        </dl>
      </div>

      <!-- Plan Options -->
      <div class="card p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-4">Plan Options</h3>
        <div v-if="loadingScheme" class="space-y-3">
          <div v-for="i in 3" :key="i" class="h-14 bg-gray-100 rounded animate-pulse"></div>
        </div>
        <div v-else-if="!plans.length" class="text-sm text-gray-400 text-center py-4">No plan options found</div>
        <div v-else class="space-y-3">
          <div v-for="plan in plans" :key="plan.id" class="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
            <div>
              <p class="text-sm font-medium text-gray-900">{{ plan.name }}</p>
              <p class="text-xs text-gray-500 font-mono">{{ plan.code }}</p>
            </div>
            <div class="text-right">
              <p class="text-sm font-bold text-gray-900">{{ formatCents(plan.monthly_premium) }}/mo</p>
              <span :class="plan.is_active ? 'badge-active' : 'badge-cancelled'" class="text-xs">
                {{ plan.is_active ? 'Active' : 'Inactive' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- System Info -->
      <div class="card p-6">
        <h3 class="text-base font-semibold text-gray-900 mb-4">System Information</h3>
        <dl class="space-y-3">
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Environment</dt>
            <dd class="text-sm font-medium text-green-700">Development / Demo</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">APP Version</dt>
            <dd class="text-sm font-mono text-gray-900">v0.0.2</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Backend</dt>
            <dd class="text-sm text-gray-900">FastAPI + SQLAlchemy + SQLite</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-sm text-gray-500">Frontend</dt>
            <dd class="text-sm text-gray-900">Vue 3 + Tailwind CSS</dd>
          </div>
        </dl>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import api, { formatCents } from '@/utils/api'
import BrandingPanel from '@/components/BrandingPanel.vue'

const authStore = useAuthStore()
const brandingOpen = ref(false)
const scheme = ref(null)
const plans = ref([])
const loadingScheme = ref(true)

const ROLE_LABELS = {
  super_admin: 'Super Administrator',
  scheme_admin: 'Scheme Administrator',
  claims_processor: 'Claims Processor',
  authorisation_officer: 'Authorisation Officer',
  finance_officer: 'Finance Officer',
  call_centre_agent: 'Call Centre Agent',
  information_officer: 'Information Officer',
}

const roleLabel = computed(() => ROLE_LABELS[authStore.user?.role] || authStore.user?.role)

onMounted(async () => {
  try {
    const r = await api.get('/schemes/me')
    scheme.value = r.data
    plans.value = r.data.plan_options || []
  } catch (e) {
    console.error('Failed to load scheme details', e)
  } finally {
    loadingScheme.value = false
  }
})
</script>
