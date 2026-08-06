<template>
  <div class="bg-white rounded-2xl shadow-2xl p-8">
    <div class="mb-6">
      <div class="flex items-center mb-3">
        <div class="h-10 w-10 bg-primary-100 rounded-full flex items-center justify-center mr-3">
          <svg class="h-6 w-6 text-primary-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <div>
          <h3 class="text-xl font-semibold text-gray-800">Two-Factor Authentication</h3>
          <p class="text-sm text-gray-500">Enter the code from your authenticator app</p>
        </div>
      </div>
    </div>

    <!-- TOTP input (default) -->
    <div v-if="!useRecovery" class="space-y-4">
      <div>
        <label for="totp_code" class="form-label">Authentication code</label>
        <input
          id="totp_code"
          ref="totpInputRef"
          v-model="totpCode"
          type="text"
          inputmode="numeric"
          maxlength="6"
          autocomplete="one-time-code"
          placeholder="000000"
          class="form-input text-center text-2xl tracking-widest font-mono"
          @keyup.enter="handleSubmit"
        />
        <p class="mt-1 text-xs text-gray-400">6-digit code from your authenticator app</p>
      </div>
    </div>

    <!-- Recovery code input -->
    <div v-else class="space-y-4">
      <div>
        <label for="recovery_code" class="form-label">Recovery code</label>
        <input
          id="recovery_code"
          ref="recoveryInputRef"
          v-model="recoveryCode"
          type="text"
          autocomplete="off"
          placeholder="e.g. a1b2c3d4e5f6"
          class="form-input font-mono"
          @keyup.enter="handleSubmit"
        />
        <p class="mt-1 text-xs text-gray-400">Enter one of your saved recovery codes</p>
      </div>
    </div>

    <!-- Error message -->
    <div v-if="errorMessage" class="mt-4 rounded-md bg-red-50 p-4">
      <div class="flex">
        <svg class="h-5 w-5 text-red-400 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
        </svg>
        <p class="ml-3 text-sm text-red-700">{{ errorMessage }}</p>
      </div>
    </div>

    <!-- Locked-out state -->
    <div v-if="isLockedOut" class="mt-4 rounded-md bg-amber-50 border border-amber-200 p-4">
      <div class="flex">
        <svg class="h-5 w-5 text-amber-500 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
        </svg>
        <p class="ml-3 text-sm text-amber-700">Account temporarily locked. Try again in 15 minutes.</p>
      </div>
    </div>

    <!-- Verify button -->
    <button
      @click="handleSubmit"
      :disabled="authStore.loading || isLockedOut || (!totpCode && !recoveryCode)"
      class="mt-6 w-full btn-primary py-3 text-base font-semibold justify-center"
    >
      <svg v-if="authStore.loading" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      {{ authStore.loading ? 'Verifying...' : 'Verify' }}
    </button>

    <!-- Toggle between TOTP and recovery code -->
    <button
      @click="toggleMode"
      class="mt-3 w-full text-sm text-gray-500 hover:text-primary-600 transition-colors"
    >
      {{ useRecovery ? 'Use authenticator app instead' : 'Use a recovery code instead' }}
    </button>

    <!-- Back to login -->
    <button
      @click="handleBack"
      class="mt-2 w-full text-sm text-gray-400 hover:text-gray-600 transition-colors"
    >
      Back to sign in
    </button>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'

const emit = defineEmits(['success', 'back'])

const authStore = useAuthStore()

const totpCode = ref('')
const recoveryCode = ref('')
const useRecovery = ref(false)
const errorMessage = ref('')
const isLockedOut = ref(false)

const totpInputRef = ref(null)
const recoveryInputRef = ref(null)

onMounted(() => {
  nextTick(() => totpInputRef.value?.focus())
})

function toggleMode() {
  useRecovery.value = !useRecovery.value
  totpCode.value = ''
  recoveryCode.value = ''
  errorMessage.value = ''
  nextTick(() => {
    if (useRecovery.value) {
      recoveryInputRef.value?.focus()
    } else {
      totpInputRef.value?.focus()
    }
  })
}

async function handleSubmit() {
  if (isLockedOut.value) return
  const code = useRecovery.value ? recoveryCode.value.trim() : totpCode.value.trim()
  if (!code) return

  errorMessage.value = ''
  const result = await authStore.mfaChallenge(code)

  if (result === true) {
    emit('success')
  } else if (result?.requiresSchemeSelection) {
    // Multi-scheme user — emit success so LoginView can transition to picker
    emit('success', { requiresSchemeSelection: true, schemes: result.schemes })
  } else {
    // Surface the error from the store
    const detail = authStore.error || 'Verification failed'
    if (detail.toLowerCase().includes('lock')) {
      isLockedOut.value = true
    }
    errorMessage.value = detail
    totpCode.value = ''
    recoveryCode.value = ''
  }
}

function handleBack() {
  authStore.logout()
  emit('back')
}
</script>
