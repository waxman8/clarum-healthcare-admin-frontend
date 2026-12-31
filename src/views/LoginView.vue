<template>
  <div class="min-h-screen supports-[height:100dvh]:min-h-[100dvh] bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 flex items-center justify-center py-4 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full space-y-4">
      <!-- Logo / Branding -->
      <div class="flex items-center justify-center gap-3 text-left">
        <div class="h-11 w-11 shrink-0 bg-white rounded-full flex items-center justify-center shadow-lg">
          <svg class="h-6 w-6 text-primary-800" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </div>
        <div class="min-w-0">
          <h2 class="text-2xl font-extrabold leading-tight text-white">Healthcare Admin</h2>
          <p class="text-xs sm:text-sm text-primary-200">Medical Scheme Platform &middot; Administration System</p>
        </div>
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
      <div v-else-if="step === 'login'" class="bg-white rounded-2xl shadow-2xl p-4 sm:p-6">
        <div class="mb-4">
          <h3 class="text-xl font-semibold text-gray-800">Sign in to your account</h3>
          <p class="mt-1 text-sm text-gray-500">Enter your credentials to access the system</p>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-3">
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
                aria-label="Show password"
                :aria-pressed="showPassword"
                aria-controls="password"
                class="absolute inset-y-0 right-0 flex items-center pr-3 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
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

          <div v-if="authStore.error" class="rounded-md bg-red-50 px-3 py-2">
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

        <div class="mt-3 text-right">
          <router-link to="/password-reset-request" class="text-sm text-primary-600 hover:text-primary-800">
            Forgot password?
          </router-link>
        </div>

        <!-- Demo Credentials -->
        <section aria-labelledby="quick-demo-login-heading" class="mt-4 border-t border-gray-200 pt-4">
          <h4 id="quick-demo-login-heading" class="text-sm font-semibold text-gray-800 mb-2">Quick demo login</h4>

          <fieldset class="min-w-0 mb-3">
            <legend class="sr-only">Scheme</legend>
            <div class="grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1">
              <div v-for="group in demoGroups" :key="group.id" class="relative min-w-0">
                <input
                  :id="'demo-scheme-' + group.id"
                  type="radio"
                  name="demo-scheme"
                  :value="group.id"
                  :checked="demoScheme === group.id"
                  @change="selectDemoScheme(group.id)"
                  class="peer sr-only"
                />
                <label
                  :for="'demo-scheme-' + group.id"
                  class="h-full flex items-center justify-center gap-1 px-1 py-1.5 rounded-md border border-transparent text-xs sm:text-sm text-center text-gray-700 cursor-pointer hover:bg-white hover:text-primary-700 transition-colors peer-checked:bg-primary-800 peer-checked:border-primary-800 peer-checked:text-white peer-checked:font-semibold peer-checked:underline peer-checked:underline-offset-4 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2"
                >
                  <span class="break-words min-w-0">{{ group.name }}</span>
                </label>
              </div>
            </div>
          </fieldset>

          <div class="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div class="min-w-0 sm:flex-1">
              <label for="demo-role" class="form-label">Role</label>
              <select id="demo-role" v-model="demoRoleIndex" class="form-input border py-1.5">
                <option v-for="(cred, index) in selectedDemoGroup.credentials" :key="index" :value="index">
                  {{ cred.role }}
                </option>
              </select>
            </div>
            <button
              type="button"
              @click="useDemoAccount"
              class="btn-secondary w-full sm:w-auto justify-center whitespace-nowrap"
            >
              Use demo account
            </button>
          </div>

          <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{{ demoAnnouncement }}</p>
        </section>
      </div>

      <p class="text-center text-xs text-primary-300">
        Aspiring to be CMS Accredited &bull; Multi-Scheme Platform &bull; &copy; {{ new Date().getFullYear() }} Healthcare Admin
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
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

const tpaCredentials = [
  { role: 'TPA Admin (multi-scheme)', email: 'tpa@tpaadmin.co.za', password: 'TPA@1234' },
]

const demoGroups = [
  { id: 'demo-health', name: 'Demo Health', credentials: dhmsCredentials },
  { id: 'mdv-health', name: 'MDV Health', credentials: mdvCredentials },
  { id: 'tpa', name: 'TPA', credentials: tpaCredentials },
]

const demoScheme = ref(demoGroups[0].id)
const demoRoleIndex = ref(0)
const demoAnnouncement = ref('')

const selectedDemoGroup = computed(() => demoGroups.find(group => group.id === demoScheme.value))

function selectDemoScheme(id) {
  demoScheme.value = id
  demoRoleIndex.value = 0
}

function fillCredentials(cred) {
  email.value = cred.email
  password.value = cred.password
  step.value = 'login'
}

async function useDemoAccount() {
  const group = selectedDemoGroup.value
  const cred = group.credentials[demoRoleIndex.value]
  fillCredentials(cred)
  demoAnnouncement.value = ''
  await nextTick()
  demoAnnouncement.value = group.name + ', ' + cred.role + ' credentials filled. Select Sign in to continue.'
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
