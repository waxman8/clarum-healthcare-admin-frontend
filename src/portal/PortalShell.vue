<script setup>
import { computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { usePortalAuthStore } from '@/stores/portalAuth'

const router = useRouter()
const route = useRoute()
const portalAuth = usePortalAuthStore()

const member = computed(() => portalAuth.member)
const theme = computed(() => portalAuth.theme)

const navItems = [
  { name: 'Dashboard', path: '/portal/dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { name: 'My Benefits', path: '/portal/benefits', icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
  { name: 'My Claims', path: '/portal/claims', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
]

function handleLogout() {
  portalAuth.logout()
  router.push('/portal/login')
}

onMounted(() => {
  if (portalAuth.isAuthenticated && !portalAuth.member) {
    portalAuth.fetchMemberProfile()
  }
})
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
    <!-- Top Navbar -->
    <header class="bg-indigo-900 text-white shadow-md border-b border-indigo-800 sticky top-0 z-30">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <!-- Brand / Scheme Name -->
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-lg bg-indigo-700 flex items-center justify-center text-white font-bold text-lg shadow-inner">
            {{ theme?.scheme_name ? theme.scheme_name.charAt(0) : 'C' }}
          </div>
          <div>
            <h1 class="font-bold text-lg leading-tight tracking-wide">
              {{ theme?.scheme_name || 'Clarum Member Portal' }}
            </h1>
            <p class="text-xs text-indigo-200">Self-Service Member Portal</p>
          </div>
        </div>

        <!-- Navigation Links -->
        <nav class="hidden md:flex space-x-1">
          <router-link
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            class="px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-2"
            :class="route.path === item.path ? 'bg-indigo-800 text-white shadow-sm' : 'text-indigo-100 hover:bg-indigo-800/60 hover:text-white'"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="item.icon" />
            </svg>
            <span>{{ item.name }}</span>
          </router-link>
        </nav>

        <!-- User Info / Logout -->
        <div class="flex items-center space-x-4" v-if="member">
          <div class="text-right hidden sm:block">
            <div class="text-sm font-semibold">{{ member.first_name }} {{ member.surname }}</div>
            <div class="text-xs text-indigo-200">Ref: {{ member.membership_number }}</div>
          </div>
          <button
            @click="handleLogout"
            class="inline-flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-semibold bg-indigo-800 hover:bg-red-600 text-indigo-100 hover:text-white transition-colors border border-indigo-700 hover:border-red-500"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </div>

      <!-- Mobile Navigation Bar -->
      <div class="md:hidden border-t border-indigo-800 bg-indigo-950 px-2 py-1.5 flex justify-around">
        <router-link
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="px-3 py-1.5 rounded text-xs font-medium flex flex-col items-center space-y-0.5"
          :class="route.path === item.path ? 'bg-indigo-800 text-white' : 'text-indigo-200'"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="item.icon" />
          </svg>
          <span>{{ item.name }}</span>
        </router-link>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <router-view />
    </main>

    <!-- Portal Footer -->
    <footer class="bg-white border-t border-slate-200 text-slate-500 text-xs py-4 text-center">
      <div class="max-w-7xl mx-auto px-4">
        &copy; 2026 Clarum Health Platform. All rights reserved. Self-service member processing.
      </div>
    </footer>
  </div>
</template>
