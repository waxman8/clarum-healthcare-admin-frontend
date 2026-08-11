<template>
  <div class="space-y-5">
    <Breadcrumb :crumbs="[{ label: 'Users', to: '/users' }, { label: user ? user.full_name : 'Loading...' }]" />

    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <router-link to="/users" class="btn-secondary py-1.5 px-3">
          <svg class="h-4 w-4 mr-1 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back
        </router-link>
        <h2 class="text-lg font-semibold text-gray-900">User Details</h2>
      </div>
      <div v-if="user" class="flex items-center space-x-2">
        <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase" :class="statusBadgeClass(user.status)">
          {{ user.status }}
        </span>
      </div>
    </div>

    <!-- Error/Success Alerts -->
    <div v-if="error" class="p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-600">
      {{ error }}
    </div>
    <div v-if="successMsg" class="p-4 bg-green-50 border border-green-200 rounded-md text-sm text-green-600">
      {{ successMsg }}
    </div>

    <div v-if="loadingUser" class="p-8 text-center bg-white rounded-lg shadow">
      <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    </div>

    <div v-else-if="user" class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <!-- Main Details Card -->
      <div class="card p-6 md:col-span-2 space-y-6">
        <div class="flex justify-between items-center border-b border-gray-100 pb-4">
          <h3 class="text-base font-semibold text-gray-900">Account Information</h3>
          <button v-if="!editing" @click="startEdit" class="text-primary-600 hover:text-primary-800 text-sm font-medium">
            Edit Profile
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
          <div>
            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Email Address</label>
            <p class="mt-1 text-sm text-gray-900">{{ user.email }}</p>
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Last Login</label>
            <p class="mt-1 text-sm text-gray-900">
              {{ user.last_login_at ? formatDate(user.last_login_at) : 'Never' }}
            </p>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Full Name</label>
            <div v-if="editing" class="mt-1 flex items-center space-x-2">
              <input v-model="form.full_name" type="text" class="form-input w-full max-w-md" required />
            </div>
            <p v-else class="mt-1 text-sm text-gray-900">{{ user.full_name }}</p>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Role</label>
            <div v-if="editing" class="mt-1">
              <select v-model="form.role" class="form-input w-full max-w-md" required>
                <option value="super_admin">Super Admin</option>
                <option value="scheme_admin">Scheme Admin</option>
                <option value="claims_processor">Claims Processor</option>
                <option value="authorisation_officer">Auth Officer</option>
                <option value="finance_officer">Finance Officer</option>
                <option value="call_centre_agent">Call Centre Agent</option>
                <option value="information_officer">Information Officer</option>
              </select>
            </div>
            <p v-else class="mt-1 text-sm text-gray-900">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                {{ formatRole(user.role) }}
              </span>
            </p>
          </div>
        </div>

        <div v-if="editing" class="flex justify-end space-x-3 pt-4 border-t border-gray-100">
          <button @click="cancelEdit" :disabled="saving" class="btn-secondary">Cancel</button>
          <button @click="saveEdit" :disabled="saving" class="btn-primary">
            {{ saving ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </div>

      <!-- Actions & Security Card -->
      <div class="card p-6 space-y-6">
        <h3 class="text-base font-semibold text-gray-900 border-b border-gray-100 pb-4">Actions & Status</h3>

        <!-- Status Toggle -->
        <div class="space-y-2">
          <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Account Status</label>
          <div v-if="isSelf" class="p-3 bg-yellow-50 border border-yellow-200 rounded-md text-xs text-yellow-800">
            You cannot deactivate your own account.
          </div>
          <div v-else class="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-md">
            <div>
              <p class="text-sm font-semibold text-gray-900">{{ user.is_active ? 'Active' : 'Deactivated' }}</p>
              <p class="text-xs text-gray-500">Toggle to enable/disable access</p>
            </div>
            <button
              @click="toggleStatus"
              :disabled="togglingStatus"
              class="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500"
              :class="user.is_active ? 'bg-primary-600' : 'bg-gray-200'"
            >
              <span class="sr-only">Toggle status</span>
              <span
                class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
                :class="user.is_active ? 'translate-x-5' : 'translate-x-0'"
              />
            </button>
          </div>
        </div>

        <!-- Security / Password Reset -->
        <div class="space-y-3 pt-4 border-t border-gray-100">
          <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Security</label>
          <button
            @click="forcePasswordReset"
            :disabled="resettingPassword"
            class="w-full flex items-center justify-center px-4 py-2 border border-yellow-300 text-yellow-800 bg-yellow-50 hover:bg-yellow-100 rounded-md text-sm font-medium transition-colors"
          >
            <svg class="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            {{ resettingPassword ? 'Resetting...' : 'Force Password Reset' }}
          </button>
          <p class="text-xs text-gray-500">
            This will invalidate their password, generate a temporary one, and send them a reset-password email.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import api, { formatDate, statusBadgeClass } from '@/utils/api'
import { useAuthStore } from '@/stores/auth'
import Breadcrumb from '@/components/Breadcrumb.vue'

const route = useRoute()
const authStore = useAuthStore()

const user = ref(null)
const loadingUser = ref(true)
const error = ref('')
const successMsg = ref('')

const editing = ref(false)
const saving = ref(false)
const togglingStatus = ref(false)
const resettingPassword = ref(false)

const form = ref({
  full_name: '',
  role: ''
})

const isSelf = computed(() => {
  return authStore.user && user.value && authStore.user.id === user.value.id
})

async function loadUser() {
  loadingUser.value = true
  error.value = ''
  try {
    const { data } = await api.get(`/users/${route.params.id}`)
    user.value = data
  } catch (e) {
    error.value = e.response?.data?.detail || 'Failed to load user'
  } finally {
    loadingUser.value = false
  }
}

function startEdit() {
  form.value = {
    full_name: user.value.full_name,
    role: user.value.role
  }
  editing.value = true
}

function cancelEdit() {
  editing.value = false
  error.value = ''
}

async function saveEdit() {
  saving.value = true
  error.value = ''
  successMsg.value = ''
  try {
    const { data } = await api.patch(`/users/${user.value.id}`, form.value)
    user.value = data
    editing.value = false
    successMsg.value = 'Profile updated successfully'
  } catch (e) {
    error.value = e.response?.data?.detail || 'Update failed'
  } finally {
    saving.value = false
  }
}

async function toggleStatus() {
  togglingStatus.value = true
  error.value = ''
  successMsg.value = ''
  try {
    const nextActive = !user.value.is_active
    const { data } = await api.patch(`/users/${user.value.id}`, { is_active: nextActive })
    user.value = data
    successMsg.value = nextActive ? 'Account activated successfully' : 'Account deactivated successfully'
  } catch (e) {
    error.value = e.response?.data?.detail || 'Action failed'
  } finally {
    togglingStatus.value = false
  }
}

async function forcePasswordReset() {
  if (!confirm(`Are you sure you want to force a password reset for ${user.value.full_name}?`)) {
    return
  }
  resettingPassword.value = true
  error.value = ''
  successMsg.value = ''
  try {
    await api.post(`/users/${user.value.id}/reset-password`)
    successMsg.value = 'Password reset. Temporary password sent via email.'
  } catch (e) {
    error.value = e.response?.data?.detail || 'Password reset failed'
  } finally {
    resettingPassword.value = false
  }
}

function formatRole(role) {
  const map = {
    super_admin: 'Super Admin',
    scheme_admin: 'Scheme Admin',
    claims_processor: 'Claims Processor',
    authorisation_officer: 'Auth Officer',
    finance_officer: 'Finance Officer',
    call_centre_agent: 'Call Centre Agent',
    information_officer: 'Information Officer'
  }
  return map[role] || role
}

onMounted(loadUser)
</script>
