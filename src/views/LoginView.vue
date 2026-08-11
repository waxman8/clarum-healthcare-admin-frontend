<template>
  <div class="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full space-y-8">
      <!-- Logo / Branding -->
      <div class="text-center">
        <div class="mx-auto h-20 w-20 bg-white rounded-full flex items-center justify-center shadow-lg">
          <svg class="h-12 w-12 text-primary-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </div>
        <h2 class="mt-6 text-3xl font-extrabold text-white">Healthcare Admin</h2>
        <p class="mt-1 text-lg text-primary-200">Medical Scheme Platform</p>
        <p class="mt-2 text-sm text-primary-300">Administration System</p>
      </div>

      <!-- MFA Challenge (shown after password OK when user has TOTP enabled) -->
      <div v-if="step === 'mfa'">
        <MfaChallengeScreen
          @success="handleMfaSuccess"
          @back="step = 'login'"
        />
      </div>

      <!-- Scheme Picker (shown after credentials verified for multi-scheme users) -->
      <div v-else-if="step === 'picker'" class="bg-white rounded-2xl shadow-2xl p-8">
        <div class="mb-6">
          <h3 class="text-xl font-semibold text-gray-800">Select a scheme</h3>
          <p class="mt-1 text-sm text-gray-500">Choose which scheme you want to work in for this session</p>
        </div>

        <div class="space-y-3">
          <button
            v-for="scheme in pickerSchemes"
            :key="scheme.id"
            @click="handleSelectScheme(scheme.id)"
            :disabled="authStore.loading"
            class="w-full flex items-center justify-between p-4 rounded-xl border-2 border-gray-200 hover:border-primary-500 hover:bg-primary-50 transition-colors text-left disabled:opacity-50"
          >
            <div>
              <p class="font-semibold text-gray-800">{{ scheme.name }}</p>
              <p class="text-sm text-gray-500">{{ scheme.code }}</p>
            </div>
            <svg class="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        <div v-if="authStore.error" class="mt-4 rounded-md bg-red-50 p-4">
          <p class="text-sm text-red-700">{{ authStore.error }}</p>
        </div>

        <button
          @click="step = 'login'"
          class="mt-4 w-full text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          Back to sign in
        </button>
      </div>

      <!-- Login Card -->
      <div v-else-if="step === 'login'" class="bg-white rounded-2xl shadow-2xl p-8">
        <div class="mb-6">
          <h3 class="text-xl font-semibold text-gray-800">Sign in to your account</h3>
          <p class="mt-1 text-sm text-gray-500">Enter your credentials to access the system</p>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-5">
          <div>
            <label for="email" class="form-label">Email address</label>
            <input
              id="email"
              v-model="email"
              type="email"
              autocomplete="email"
              required
              class="form-input"
              placeholder="user@scheme.co.za"
            />
          </div>

          <div>
            <label for="password" class="form-label">Password</label>
            <div class="relative mt-1">
              <input
                id="password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
                class="form-input pr-10"
                placeholder="••••••••"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute inset-y-0 right-0 flex items-center pr-3"
              >
                <svg v-if="!showPassword" class="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <svg v-else class="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              </button>
            </div>
          </div>

          <div v-if="authStore.error" class="rounded-md bg-red-50 p-4">
            <div class="flex">
              <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
              </svg>
              <p class="ml-3 text-sm text-red-700">{{ authStore.error }}</p>
            </div>
          </div>

          <button
            type="submit"
            :disabled="authStore.loading"
            class="w-full btn-primary py-3 text-base font-semibold justify-center"
          >
            <svg v-if="authStore.loading" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            {{ authStore.loading ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>

        <div class="mt-4 text-right">
          <router-link to="/password-reset-request" class="text-sm text-primary-600 hover:text-primary-800">
            Forgot password?
          </router-link>
        </div>

        <!-- Demo Credentials -->
        <div class="mt-6 border-t border-gray-200 pt-4">
          <p class="text-xs text-gray-500 font-medium mb-2">Demo Health (password: DHMS@1234)</p>
          <div class="grid grid-cols-2 gap-1 mb-3">
            <button
              v-for="cred in dhmsCredentials"
              :key="cred.email"
              @click="fillCredentials(cred)"
              class="text-left px-2 py-1.5 rounded text-xs bg-blue-50 hover:bg-primary-50 hover:text-primary-700 transition-colors border border-blue-100"
            >
              <span class="font-medium block">{{ cred.role }}</span>
              <span class="text-gray-400 truncate block">{{ cred.email }}</span>
            </button>
          </div>
          <p class="text-xs text-gray-500 font-medium mb-2">MDV Health (password: MDVH@1234)</p>
          <div class="grid grid-cols-2 gap-1 mb-3">
            <button
              v-for="cred in mdvCredentials"
              :key="cred.email"
              @click="fillCredentials(cred)"
              class="text-left px-2 py-1.5 rounded text-xs bg-green-50 hover:bg-green-100 hover:text-green-800 transition-colors border border-green-100"
            >
              <span class="font-medium block">{{ cred.role }}</span>
              <span class="text-gray-400 truncate block">{{ cred.email }}</span>
            </button>
          </div>
          <p class="text-xs text-gray-500 font-medium mb-2">TPA (password: TPA@1234)</p>
          <div class="grid grid-cols-1 gap-1">
            <button
              @click="fillCredentials({ email: 'tpa@tpaadmin.co.za', password: 'TPA@1234' })"
              class="text-left px-2 py-1.5 rounded text-xs bg-purple-50 hover:bg-purple-100 hover:text-purple-800 transition-colors border border-purple-100"
            >
              <span class="font-medium block">TPA Admin (multi-scheme)</span>
              <span class="text-gray-400 truncate block">tpa@tpaadmin.co.za</span>
            </button>
          </div>
        </div>
      </div>

      <p class="text-center text-xs text-primary-300">
        Aspiring to be CMS Accredited &bull; Multi-Scheme Platform &bull; &copy; {{ new Date().getFullYear() }} Healthcare Admin
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import MfaChallengeScreen from '@/components/MfaChallengeScreen.vue'

const router = useRouter()
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const step = ref('login')       // 'login' | 'picker' | 'mfa'
const pickerSchemes = ref([])

const dhmsCredentials = [
  { role: 'Super Admin', email: 'superadmin@demohealth.co.za', password: 'DHMS@1234' },
  { role: 'Scheme Admin', email: 'schemeadmin@demohealth.co.za', password: 'DHMS@1234' },
  { role: 'Claims', email: 'claimsprocessor@demohealth.co.za', password: 'DHMS@1234' },
  { role: 'Auth Officer', email: 'authorisationofficer@demohealth.co.za', password: 'DHMS@1234' },
  { role: 'Call Centre', email: 'callcentreagent@demohealth.co.za', password: 'DHMS@1234' },
  { role: 'Info Officer', email: 'informationofficer@demohealth.co.za', password: 'DHMS@1234' },
]

const mdvCredentials = [
  { role: 'Super Admin', email: 'superadmin@mdvhealth.co.za', password: 'MDVH@1234' },
  { role: 'Scheme Admin', email: 'schemeadmin@mdvhealth.co.za', password: 'MDVH@1234' },
  { role: 'Claims', email: 'claimsprocessor@mdvhealth.co.za', password: 'MDVH@1234' },
  { role: 'Auth Officer', email: 'authorisationofficer@mdvhealth.co.za', password: 'MDVH@1234' },
  { role: 'Call Centre', email: 'callcentreagent@mdvhealth.co.za', password: 'MDVH@1234' },
  { role: 'Info Officer', email: 'informationofficer@mdvhealth.co.za', password: 'MDVH@1234' },
]

function fillCredentials(cred) {
  email.value = cred.email
  password.value = cred.password
  step.value = 'login'
}

async function handleLogin() {
  const result = await authStore.login(email.value, password.value)
  if (result === true) {
    router.push('/')
  } else if (result?.requiresMfa) {
    step.value = 'mfa'
  } else if (result?.requiresSchemeSelection) {
    pickerSchemes.value = result.schemes
    step.value = 'picker'
  }
}

function handleMfaSuccess(payload) {
  if (payload?.requiresSchemeSelection) {
    pickerSchemes.value = payload.schemes
    step.value = 'picker'
  } else {
    router.push('/')
  }
}

async function handleSelectScheme(schemeId) {
  const success = await authStore.selectScheme(schemeId)
  if (success) {
    router.push('/')
  }
}
</script>
