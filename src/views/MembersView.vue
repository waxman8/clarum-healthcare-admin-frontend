<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Members</h2>
        <p class="text-sm text-gray-500">{{ total }} members registered</p>
      </div>
      <button @click="showNewModal = true" class="btn-primary">
        <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        New Member
      </button>
    </div>

    <!-- Filters -->
    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div class="sm:col-span-2">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by name, ID number, or membership number..."
            class="form-input"
            @input="debounceSearch"
          />
        </div>
        <select v-model="filterStatus" class="form-input" @change="onFilterChange">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
          <option value="lapsed">Lapsed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select v-model="filterPlan" class="form-input" @change="onFilterChange">
          <option value="">All Plans</option>
          <option v-for="plan in plans" :key="plan.id" :value="plan.id">
            {{ plan.name }}
          </option>
        </select>
      </div>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p class="mt-2 text-sm text-gray-500">Loading members...</p>
      </div>
      <div v-else-if="!members.length" class="p-12 text-center">
        <svg class="mx-auto h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <p class="mt-2 text-sm text-gray-500">No members found</p>
      </div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Membership No.</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Join Date</th>
            <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr v-for="member in members" :key="member.id" class="hover:bg-gray-50 cursor-pointer" @click="goToMember(member.id)">
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center">
                <div class="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <span class="text-primary-700 text-xs font-medium">{{ initials(member) }}</span>
                </div>
                <div class="ml-3">
                  <p class="text-sm font-medium text-gray-900">{{ member.first_name }} {{ member.surname }}</p>
                  <p class="text-xs text-gray-500">{{ member.id_number }}</p>
                </div>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-mono">{{ member.membership_number }}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{{ member.plan_option?.name }}</td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span :class="`badge-${member.status}`">{{ member.status }}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ formatDate(member.join_date) }}</td>
            <td class="px-6 py-4 whitespace-nowrap text-right">
              <router-link
                :to="`/members/${member.id}`"
                @click.stop
                class="text-primary-600 hover:text-primary-900 text-sm font-medium"
              >View</router-link>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div v-if="pages > 1" class="px-6 py-3 border-t border-gray-200 flex items-center justify-between bg-gray-50">
        <p class="text-sm text-gray-700">
          Page {{ currentPage }} of {{ pages }} &bull; {{ total }} total
        </p>
        <div class="flex space-x-2">
          <button
            @click="changePage(currentPage - 1)"
            :disabled="currentPage <= 1"
            class="px-3 py-1.5 text-sm border border-gray-300 rounded-md disabled:opacity-50 hover:bg-white transition-colors"
          >Previous</button>
          <button
            @click="changePage(currentPage + 1)"
            :disabled="currentPage >= pages"
            class="px-3 py-1.5 text-sm border border-gray-300 rounded-md disabled:opacity-50 hover:bg-white transition-colors"
          >Next</button>
        </div>
      </div>
    </div>

    <!-- New Member Modal -->
    <div v-if="showNewModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 class="text-lg font-semibold text-gray-900">New Member Enrolment</h3>
          <button @click="showNewModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form @submit.prevent="submitNewMember" class="p-6 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="form-label">First Name *</label>
              <input v-model="newMember.first_name" type="text" required class="form-input" />
            </div>
            <div>
              <label class="form-label">Surname *</label>
              <input v-model="newMember.surname" type="text" required class="form-input" />
            </div>
          </div>
          <div>
            <label class="form-label">SA ID Number *</label>
            <input v-model="newMember.id_number" type="text" maxlength="13" required class="form-input font-mono" placeholder="13-digit ID number" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="form-label">Date of Birth *</label>
              <input v-model="newMember.date_of_birth" type="date" required class="form-input" />
            </div>
            <div>
              <label class="form-label">Gender *</label>
              <select v-model="newMember.gender" required class="form-input">
                <option value="">Select...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>
          <div>
            <label class="form-label">Plan Option *</label>
            <select v-model="newMember.plan_option_id" required class="form-input">
              <option value="">Select plan...</option>
              <option v-for="plan in plans" :key="plan.id" :value="plan.id">
                {{ plan.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="form-label">Join Date *</label>
            <input v-model="newMember.join_date" type="date" required class="form-input" />
          </div>
          <div>
            <label class="form-label">Email</label>
            <input v-model="newMember.email" type="email" class="form-input" />
          </div>
          <div>
            <label class="form-label">Cell Number</label>
            <input v-model="newMember.cell_number" type="tel" class="form-input" placeholder="e.g. 0821234567" />
          </div>

          <div v-if="newMemberError" class="rounded-md bg-red-50 p-3 text-sm text-red-700">{{ newMemberError }}</div>

          <div class="flex justify-end space-x-3 pt-2">
            <button type="button" @click="showNewModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="submitting" class="btn-primary">
              {{ submitting ? 'Creating...' : 'Create Member' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api, { formatDate } from '@/utils/api'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const members = ref([])
const plans = ref([])
const loading = ref(true)
const total = ref(0)
const pages = ref(1)
const currentPage = ref(1)
const searchQuery = ref('')
const filterStatus = ref(typeof route.query.status === 'string' ? route.query.status : '')
const filterPlan = ref(typeof route.query.plan_option_id === 'string' ? route.query.plan_option_id : '')
let searchTimer = null

const showNewModal = ref(false)
const submitting = ref(false)
const newMemberError = ref('')
const newMember = ref({
  first_name: '',
  surname: '',
  id_number: '',
  date_of_birth: '',
  gender: '',
  plan_option_id: '',
  join_date: new Date().toISOString().split('T')[0],
  email: '',
  cell_number: '',
  scheme_id: authStore.user?.scheme_id,
  status: 'pending',
})

function initials(member) {
  return `${member.first_name[0]}${member.surname[0]}`.toUpperCase()
}

function debounceSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadMembers(), 400)
}

async function loadPlans() {
  try {
    const response = await api.get('/plan-config/plans')
    plans.value = response.data
  } catch (e) {
    console.error('Failed to load plans:', e)
  }
}

function syncFiltersToRoute() {
  const query = {}
  if (filterStatus.value) query.status = filterStatus.value
  if (filterPlan.value) query.plan_option_id = filterPlan.value
  router.replace({ path: '/members', query })
}

function onFilterChange() {
  currentPage.value = 1
  syncFiltersToRoute()
  loadMembers()
}

watch(
  () => [route.query.status, route.query.plan_option_id],
  ([status, planOptionId]) => {
    const nextStatus = typeof status === 'string' ? status : ''
    const nextPlan = typeof planOptionId === 'string' ? planOptionId : ''

    if (filterStatus.value === nextStatus && filterPlan.value === nextPlan) {
      return
    }

    filterStatus.value = nextStatus
    filterPlan.value = nextPlan
    currentPage.value = 1
    loadMembers()
  }
)

async function loadMembers() {
  loading.value = true
  try {
    const params = { page: currentPage.value, page_size: 20 }
    if (filterStatus.value) params.status = filterStatus.value
    if (filterPlan.value) params.plan_option_id = filterPlan.value
    if (searchQuery.value) params.search = searchQuery.value

    const response = await api.get('/members', { params })
    members.value = response.data.items
    total.value = response.data.total
    pages.value = response.data.pages
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

function changePage(page) {
  if (page < 1 || page > pages.value) return
  currentPage.value = page
  loadMembers()
}

function goToMember(id) {
  router.push(`/members/${id}`)
}

async function submitNewMember() {
  submitting.value = true
  newMemberError.value = ''
  try {
    const payload = {
      ...newMember.value,
      plan_option_id: parseInt(newMember.value.plan_option_id),
    }
    await api.post('/members', payload)
    showNewModal.value = false
    loadMembers()
  } catch (e) {
    newMemberError.value = e.response?.data?.detail || 'Failed to create member'
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadPlans()
  loadMembers()
})
</script>
