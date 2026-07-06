<template>
  <div class="space-y-5">
    <div>
      <h2 class="text-lg font-semibold text-gray-900">Call Centre</h2>
      <p class="text-sm text-gray-500">Search and assist members</p>
    </div>

    <!-- Large Search Bar -->
    <div class="card p-6">
      <div class="relative">
        <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <svg class="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search by membership number, ID number, name, or phone..."
          class="block w-full pl-12 pr-4 py-4 border border-gray-300 rounded-xl text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          @keyup.enter="search"
        />
        <button @click="search" class="absolute inset-y-0 right-0 flex items-center pr-4">
          <span class="btn-primary text-sm py-2">Search</span>
        </button>
      </div>
    </div>

    <!-- Search Results -->
    <div v-if="searchResults.length > 1" class="card overflow-hidden">
      <div class="px-4 py-3 border-b border-gray-200 bg-gray-50">
        <p class="text-sm font-medium text-gray-700">{{ searchResults.length }} results found — click to select</p>
      </div>
      <ul class="divide-y divide-gray-100">
        <li
          v-for="m in searchResults"
          :key="m.id"
          @click="selectMember(m)"
          class="px-4 py-3 hover:bg-blue-50 cursor-pointer flex items-center justify-between"
        >
          <div class="flex items-center space-x-3">
            <div class="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
              <span class="text-primary-700 text-xs font-bold">{{ m.first_name[0] }}{{ m.surname[0] }}</span>
            </div>
            <div>
              <p class="text-sm font-medium text-gray-900">{{ m.first_name }} {{ m.surname }}</p>
              <p class="text-xs text-gray-500">{{ m.membership_number }} &bull; {{ m.id_number }}</p>
            </div>
          </div>
          <span :class="`badge-${m.status}`">{{ m.status }}</span>
        </li>
      </ul>
    </div>

    <!-- 360° Member Card -->
    <div v-if="selectedMember" class="space-y-4">
      <!-- Header Card -->
      <div class="card p-6">
        <div class="flex items-start justify-between">
          <div class="flex items-center space-x-4">
            <div class="h-16 w-16 rounded-full bg-primary-100 flex items-center justify-center">
              <span class="text-primary-700 text-xl font-bold">{{ selectedMember.first_name[0] }}{{ selectedMember.surname[0] }}</span>
            </div>
            <div>
              <h3 class="text-xl font-bold text-gray-900">{{ selectedMember.first_name }} {{ selectedMember.surname }}</h3>
              <p class="text-sm font-mono text-gray-500">{{ selectedMember.membership_number }}</p>
              <div class="flex items-center space-x-3 mt-1">
                <span :class="`badge-${selectedMember.status}`">{{ selectedMember.status }}</span>
                <span class="text-sm text-gray-500">{{ selectedMember.plan_option?.name }}</span>
              </div>
            </div>
          </div>
          <div class="text-right">
            <!-- Call timer -->
            <div class="bg-green-50 border border-green-200 rounded-lg px-4 py-2">
              <p class="text-xs text-green-600 font-medium">Active Call</p>
              <p class="text-2xl font-mono font-bold text-green-700">{{ callTimerDisplay }}</p>
            </div>
          </div>
        </div>

        <!-- Contact Info -->
        <div class="mt-4 grid grid-cols-3 gap-4 text-sm">
          <div>
            <p class="text-xs text-gray-500">ID Number</p>
            <p class="font-mono">{{ selectedMember.id_number }}</p>
          </div>
          <div>
            <p class="text-xs text-gray-500">Cell Number</p>
            <p>{{ selectedMember.cell_number || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-gray-500">Email</p>
            <p class="truncate">{{ selectedMember.email || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-gray-500">Join Date</p>
            <p>{{ formatDate(selectedMember.join_date) }}</p>
          </div>
          <div>
            <p class="text-xs text-gray-500">Date of Birth</p>
            <p>{{ formatDate(selectedMember.date_of_birth) }}</p>
          </div>
          <div>
            <p class="text-xs text-gray-500">Gender</p>
            <p class="capitalize">{{ selectedMember.gender }}</p>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="mt-5 flex flex-wrap gap-2 pt-4 border-t border-gray-200">
          <router-link :to="`/members/${selectedMember.id}`" class="btn-primary text-sm">View Full Profile</router-link>
          <router-link to="/authorisations" class="btn-secondary text-sm">New Auth</router-link>
          <router-link to="/claims" class="btn-secondary text-sm">New Claim</router-link>
          <button @click="logCall" class="btn-secondary text-sm">Log Call</button>
        </div>
      </div>

      <!-- Info Cards Row -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <!-- Dependants -->
        <div class="card p-4">
          <h4 class="text-sm font-semibold text-gray-700 mb-3">Dependants ({{ dependants.length }})</h4>
          <div v-if="!dependants.length" class="text-sm text-gray-400">No dependants registered</div>
          <ul v-else class="space-y-2">
            <li v-for="dep in dependants" :key="dep.id" class="flex items-center justify-between">
              <div>
                <p class="text-sm font-medium text-gray-900">{{ dep.first_name }} {{ dep.surname }}</p>
                <p class="text-xs text-gray-500 capitalize">{{ dep.dependant_relationship }}</p>
              </div>
              <span :class="`badge-${dep.status}`" class="text-xs">{{ dep.status }}</span>
            </li>
          </ul>
        </div>

        <!-- Benefit Utilisation -->
        <div class="card p-4">
          <h4 class="text-sm font-semibold text-gray-700 mb-3">Benefit Utilisation</h4>
          <div v-if="!benefits.length" class="text-sm text-gray-400">No benefit data</div>
          <div v-else class="space-y-3">
            <div v-for="b in benefits.slice(0, 4)" :key="b.id">
              <div class="flex justify-between text-xs mb-1">
                <span class="capitalize">{{ b.benefit_category.replace(/_/g, ' ') }}</span>
                <span :class="usagePct(b) > 80 ? 'text-red-600 font-medium' : 'text-gray-500'">
                  {{ usagePct(b) }}%
                </span>
              </div>
              <div class="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  class="h-1.5 rounded-full"
                  :class="usagePct(b) > 80 ? 'bg-red-500' : usagePct(b) > 60 ? 'bg-yellow-500' : 'bg-green-500'"
                  :style="{ width: `${Math.min(usagePct(b), 100)}%` }"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Claims & Auths summary -->
        <div class="card p-4">
          <h4 class="text-sm font-semibold text-gray-700 mb-3">Recent Activity</h4>
          <div class="space-y-3">
            <div>
              <p class="text-xs text-gray-500 mb-1">Last 3 Claims</p>
              <div v-if="!memberClaims.length" class="text-sm text-gray-400">No claims</div>
              <ul v-else class="space-y-1">
                <li v-for="c in memberClaims.slice(0, 3)" :key="c.id" class="flex justify-between text-xs">
                  <span class="text-gray-700">{{ c.claim_number }}</span>
                  <span :class="`badge-${c.status}`">{{ c.status }}</span>
                </li>
              </ul>
            </div>
            <div class="border-t pt-2">
              <div class="flex justify-between text-sm">
                <span class="text-gray-500">Open Authorisations</span>
                <span class="font-bold text-primary-700">{{ openAuths }}</span>
              </div>
              <div v-if="selectedMember.status === 'suspended'" class="mt-2 flex items-center text-xs text-red-600 font-medium">
                <svg class="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" /></svg>
                Arrears / Suspended Account
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-else-if="!loading && searchQuery && !searchResults.length" class="card p-12 text-center">
      <svg class="mx-auto h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <p class="mt-2 text-sm text-gray-500">No members found for "{{ searchQuery }}"</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import api, { formatDate, formatCents } from '@/utils/api'

const searchQuery = ref('')
const searchResults = ref([])
const selectedMember = ref(null)
const loading = ref(false)
const dependants = ref([])
const benefits = ref([])
const memberClaims = ref([])
const memberAuths = ref([])

// Call timer
const callSeconds = ref(0)
let timerInterval = null

const callTimerDisplay = computed(() => {
  const m = Math.floor(callSeconds.value / 60).toString().padStart(2, '0')
  const s = (callSeconds.value % 60).toString().padStart(2, '0')
  return `${m}:${s}`
})

const openAuths = computed(() => memberAuths.value.filter(a => a.status === 'pending').length)

function usagePct(b) {
  if (!b.limit_value) return 0
  return Math.round(b.applied_value / b.limit_value * 100)
}

async function search() {
  if (!searchQuery.value.trim()) return
  loading.value = true
  selectedMember.value = null
  try {
    const r = await api.post('/members/search', { query: searchQuery.value, page_size: 10 })
    searchResults.value = r.data.items
    if (searchResults.value.length === 1) {
      await selectMember(searchResults.value[0])
    }
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

async function selectMember(member) {
  selectedMember.value = member
  searchResults.value = []

  // Start call timer
  callSeconds.value = 0
  clearInterval(timerInterval)
  timerInterval = setInterval(() => { callSeconds.value++ }, 1000)

  const [dRes, bRes, cRes, aRes] = await Promise.all([
    api.get(`/members/${member.id}/dependants`),
    api.get(`/members/${member.id}/benefits`),
    api.get('/claims', { params: { member_id: member.id, page_size: 10 } }),
    api.get('/authorisations', { params: { member_id: member.id, page_size: 20 } }),
  ])
  dependants.value = dRes.data
  benefits.value = bRes.data
  memberClaims.value = cRes.data.items
  memberAuths.value = aRes.data.items
}

function logCall() {
  alert(`Call logged for member ${selectedMember.value?.membership_number}. Duration: ${callTimerDisplay.value}`)
}

onUnmounted(() => {
  clearInterval(timerInterval)
})
</script>
