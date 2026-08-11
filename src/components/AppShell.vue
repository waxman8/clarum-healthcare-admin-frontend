<template>
  <div class="flex h-screen bg-gray-50">
    <!-- Sidebar -->
    <aside class="w-64 bg-primary-900 flex flex-col shadow-xl">
      <!-- Logo / Scheme header -->
      <div class="relative flex items-center h-16 px-4 bg-primary-800">
        <div class="flex-shrink-0 h-8 w-8 bg-white rounded-full flex items-center justify-center">
          <svg class="h-5 w-5 text-primary-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </div>
        <!-- Scheme name — clickable dropdown for multi-scheme users -->
        <button
          v-if="authStore.isMultiScheme"
          @click="schemeSwitcherOpen = !schemeSwitcherOpen"
          class="ml-3 flex-1 flex items-center min-w-0 group text-left"
          title="Switch scheme"
        >
          <div class="min-w-0 flex-1">
            <p class="text-white text-sm font-bold leading-tight truncate">{{ schemeName }}</p>
            <p class="text-primary-300 text-xs">Click to switch scheme</p>
          </div>
          <svg class="ml-1 h-4 w-4 text-primary-300 group-hover:text-white flex-shrink-0 transition-transform" :class="schemeSwitcherOpen ? 'rotate-180' : ''" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div v-else class="ml-3">
          <p class="text-white text-sm font-bold leading-tight">{{ schemeName }}</p>
          <p class="text-primary-300 text-xs">Medical Scheme</p>
        </div>

        <!-- Scheme switcher dropdown -->
        <div
          v-if="schemeSwitcherOpen && authStore.isMultiScheme"
          class="absolute top-16 left-0 right-0 z-50 bg-white shadow-lg rounded-b-lg border-t border-gray-200"
        >
          <p class="px-4 pt-3 pb-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">Switch to</p>
          <div class="pb-2">
            <button
              v-for="scheme in authStore.user.available_schemes"
              :key="scheme.id"
              @click="handleSwitchScheme(scheme.id)"
              :disabled="authStore.loading || scheme.id === authStore.user.scheme_id"
              class="w-full flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-800 disabled:opacity-50 disabled:cursor-default transition-colors"
            >
              <span class="flex-1 text-left font-medium">{{ scheme.name }}</span>
              <span v-if="scheme.id === authStore.user.scheme_id" class="text-xs text-primary-600 font-medium">Active</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 px-2 py-4 overflow-y-auto">
        <div class="space-y-1">
          <template v-for="item in visibleNavItems" :key="item.name">
            <!-- Section divider -->
            <div v-if="item.type === 'section'" class="pt-3 pb-1 px-3">
              <p class="text-xs font-semibold text-primary-400 uppercase tracking-wider">{{ item.name }}</p>
            </div>
            <!-- Nav link -->
            <router-link
              v-else
              :to="item.href"
              class="group flex items-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors"
              :class="isActive(item.href)
                ? 'bg-primary-700 text-white'
                : 'text-primary-200 hover:bg-primary-800 hover:text-white'"
            >
              <component :is="item.icon" class="mr-3 h-5 w-5 flex-shrink-0" />
              {{ item.name }}
            </router-link>
          </template>
        </div>
      </nav>

      <!-- User info at bottom -->
      <div class="border-t border-primary-700 p-4">
        <div class="flex items-center">
          <div class="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center">
            <span class="text-white text-sm font-medium">{{ userInitials }}</span>
          </div>
          <div class="ml-3 flex-1 min-w-0">
            <p class="text-sm font-medium text-white truncate">{{ authStore.user?.full_name }}</p>
            <p class="text-xs text-primary-300 truncate">{{ roleLabel }}</p>
          </div>
          <button @click="handleLogout" class="ml-2 text-primary-400 hover:text-white transition-colors" title="Sign out">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </aside>

    <!-- Main content -->
    <div class="flex-1 flex flex-col overflow-hidden">
      <!-- Top bar -->
      <header class="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm">
        <div class="flex items-center">
          <h1 class="text-lg font-semibold text-gray-800">{{ currentPageTitle }}</h1>
        </div>
        <div class="flex items-center space-x-4">
          <!-- Notifications bell -->
          <button class="relative text-gray-500 hover:text-gray-700 transition-colors">
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <span class="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
          </button>

          <!-- Role badge -->
          <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
            {{ roleLabel }}
          </span>

          <!-- User avatar -->
          <div class="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center">
            <span class="text-white text-sm font-medium">{{ userInitials }}</span>
          </div>
        </div>
      </header>

      <!-- Page content -->
      <main class="flex-1 overflow-y-auto p-6">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const schemeSwitcherOpen = ref(false)

async function handleSwitchScheme(schemeId) {
  schemeSwitcherOpen.value = false
  await authStore.switchScheme(schemeId)
}

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  scheme_admin: 'Scheme Admin',
  claims_processor: 'Claims Processor',
  authorisation_officer: 'Auth Officer',
  finance_officer: 'Finance Officer',
  call_centre_agent: 'Call Centre Agent',
  information_officer: 'Information Officer',
}

const roleLabel = computed(() => ROLE_LABELS[authStore.user?.role] || authStore.user?.role)

const schemeName = computed(() => {
  const name = authStore.user?.scheme_name || ''
  // Strip " Medical Scheme" suffix to keep it short in the sidebar
  return name.replace(/ Medical Scheme$/i, '') || 'Healthcare Admin'
})

const userInitials = computed(() => {
  const name = authStore.user?.full_name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})

// Simple icon components (inline SVG)
const DashboardIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>` }
const MembersIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>` }
const AuthIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>` }
const ClaimsIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" /></svg>` }
const ProvidersIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>` }
const CallIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>` }
const FinanceIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>` }
const ReportsIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>` }
const SettingsIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>` }
const ChronicIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>` }
const DisputesIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" /></svg>` }
const UnderwritingIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>` }
const CalculatorIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>` }
const RefDataIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>` }
const PlanConfigIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>` }
const GovernanceIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" /></svg>` }
const EmployersIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>` }
const IntermediariesIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>` }
const UsersIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>` }
const AuditIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01m-.01 4h.01" /></svg>` }
const RecoveryIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.001 0 01-15.357-2m15.357 2H15" /></svg>` }
const ShieldIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>` }

const ALL_NAV_ITEMS = [
  { name: 'Dashboard', href: '/', icon: DashboardIcon, roles: [] },
  { name: 'Members', href: '/members', icon: MembersIcon, roles: [] },
  { name: 'Authorisations', href: '/authorisations', icon: AuthIcon, roles: ['super_admin', 'scheme_admin', 'authorisation_officer', 'call_centre_agent'] },
  { name: 'Underwriting', href: '/underwriting', icon: UnderwritingIcon, roles: ['super_admin', 'scheme_admin', 'authorisation_officer', 'call_centre_agent'] },
  { name: 'Claims', href: '/claims', icon: ClaimsIcon, roles: ['super_admin', 'scheme_admin', 'claims_processor'] },
  { name: 'Chronic', href: '/chronic', icon: ChronicIcon, roles: ['super_admin', 'scheme_admin', 'claims_processor', 'call_centre_agent'] },
  { name: 'Disputes', href: '/disputes', icon: DisputesIcon, roles: ['super_admin', 'scheme_admin', 'call_centre_agent'] },
  { name: 'Recovery Cases', href: '/recovery-cases', icon: RecoveryIcon, roles: ['super_admin', 'scheme_admin', 'claims_processor', 'finance_officer'] },
  { name: 'Providers', href: '/providers', icon: ProvidersIcon, roles: ['super_admin', 'scheme_admin', 'claims_processor'] },
  { name: 'Call Centre', href: '/call-centre', icon: CallIcon, roles: ['super_admin', 'scheme_admin', 'call_centre_agent'] },
  { name: 'Finance', href: '/finance', icon: FinanceIcon, roles: ['super_admin', 'scheme_admin', 'finance_officer'] },
  { name: 'Reports', href: '/reports', icon: ReportsIcon, roles: ['super_admin', 'scheme_admin', 'finance_officer'] },
  { name: 'Calculator', href: '/contribution-calculator', icon: CalculatorIcon, roles: [] },
  { name: 'Users', href: '/users', icon: UsersIcon, roles: ['super_admin'] },
  { name: 'Audit Log', href: '/audit-log', icon: AuditIcon, roles: ['super_admin', 'scheme_admin'] },
  { name: 'Settings', href: '/settings', icon: SettingsIcon, roles: ['super_admin', 'scheme_admin'] },
  { name: 'Account Security', href: '/account-security', icon: ShieldIcon, roles: [] },
  // ── Admin sections ──────────────────────────────────────────────────────
  { name: 'Admin', type: 'section', roles: ['super_admin', 'scheme_admin'] },
  { name: 'Governance', href: '/governance', icon: GovernanceIcon, roles: ['super_admin', 'scheme_admin'] },
  { name: 'Employers', href: '/employers', icon: EmployersIcon, roles: ['super_admin', 'scheme_admin'] },
  { name: 'Intermediaries', href: '/intermediaries', icon: IntermediariesIcon, roles: ['super_admin', 'scheme_admin'] },
  { name: 'Reference Data', href: '/reference-data', icon: RefDataIcon, roles: ['super_admin', 'scheme_admin'] },
  { name: 'Plan Config', href: '/plan-config', icon: PlanConfigIcon, roles: ['super_admin', 'scheme_admin'] },
]

const visibleNavItems = computed(() => {
  const role = authStore.user?.role
  return ALL_NAV_ITEMS.filter(item => !item.roles.length || item.roles.includes(role))
})

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/users': 'Users',
  '/members': 'Members',
  '/authorisations': 'Authorisations',
  '/claims': 'Claims',
  '/chronic': 'Chronic Registrations',
  '/disputes': 'Disputes',
  '/recovery-cases': 'Recovery Cases',
  '/underwriting': 'Underwriting',
  '/underwriting/new': 'New Underwriting Decision',
  '/underwriting/questionnaire': 'Enrollment Questionnaire',
  '/audit-log': 'Audit Log',
  '/providers': 'Providers',
  '/call-centre': 'Call Centre',
  '/finance': 'Finance',
  '/reports': 'Reports',
  '/contribution-calculator': 'Contribution Calculator',
  '/settings': 'Settings',
  '/reference-data': 'Reference Data',
  '/reference-data/icd10': 'ICD-10 Codes',
  '/reference-data/tariffs': 'Tariff Codes',
  '/reference-data/nappi': 'NAPPI Codes',
  '/reference-data/rejection-codes': 'Rejection Codes',
  '/reference-data/discipline-codes': 'Discipline Codes',
  '/governance': 'Scheme Governance',
  '/governance/trustees': 'Board of Trustees',
  '/governance/principal-officer': 'Principal Officer',
  '/governance/administrator': 'Administrator',
  '/governance/mco': 'Managed Care Organisation',
  '/governance/external-auditor': 'External Auditor',
  '/governance/actuary': 'Statutory Actuary',
  '/governance/compliance-officer': 'Compliance Officer',
  '/governance/information-officer': 'Information Officer',
  '/employers': 'Employers & Groups',
  '/employers/groups': 'Employer Groups',
  '/intermediaries': 'Intermediaries (Brokers)',
  '/intermediaries/brokerages': 'Brokerages',
  '/intermediaries/brokers': 'Brokers',
  '/intermediaries/commission-scales': 'Commission Scales',
  '/intermediaries/appointments': 'Broker Appointments',
  '/plan-config': 'Plan Configuration',
  '/plan-config/plans': 'Plan Options',
  '/plan-config/benefit-limits': 'Benefit Limits',
  '/plan-config/contribution-rates': 'Contribution Rates',
  '/plan-config/copayment-rules': 'Co-payment Rules',
  '/plan-config/formulary': 'Formulary',
  '/plan-config/provider-networks': 'Provider Networks',
  '/account-security': 'Account Security',
}

const currentPageTitle = computed(() => {
  if (route.path.startsWith('/members/')) return 'Member Detail'
  if (route.path.startsWith('/users/')) return 'User Detail'
  if (route.path.startsWith('/recovery-cases/')) return 'Recovery Case Detail'
  if (route.path.match(/^\/underwriting\/\d+$/)) return 'Underwriting Decision'
  return PAGE_TITLES[route.path] || 'Healthcare Admin'
})

function isActive(href) {
  if (href === '/') return route.path === '/'
  return route.path.startsWith(href)
}

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>
