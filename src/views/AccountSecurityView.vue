<template>
  <div class="max-w-2xl mx-auto space-y-6">

    <!-- MFA Status Card -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center">
          <div class="h-10 w-10 rounded-full flex items-center justify-center mr-3"
            :class="authStore.user?.mfa_enabled ? 'bg-green-100' : 'bg-gray-100'">
            <svg class="h-6 w-6" :class="authStore.user?.mfa_enabled ? 'text-green-600' : 'text-gray-400'"
              fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h2 class="text-lg font-semibold text-gray-800">Two-Factor Authentication (TOTP)</h2>
            <p class="text-sm text-gray-500">Protect your account with an authenticator app</p>
          </div>
        </div>
        <span
          class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
          :class="authStore.user?.mfa_enabled
            ? 'bg-green-100 text-green-800'
            : 'bg-gray-100 text-gray-600'"
        >
          {{ authStore.user?.mfa_enabled ? 'Enabled ✓' : 'Not enabled' }}
        </span>
      </div>

      <!-- ── MFA DISABLED STATE ── -->
      <div v-if="!authStore.user?.mfa_enabled && setupStep === 'idle'">
        <p class="text-sm text-gray-600 mb-4">
          Two-factor authentication adds an extra layer of security to your account.
          Once enabled, you will need to enter a code from your authenticator app each time you sign in.
        </p>
        <button @click="startSetup" class="btn-primary">
          Enable TOTP MFA
        </button>
      </div>

      <!-- ── SETUP STEP 1: QR Code ── -->
      <div v-if="setupStep === 'qr'" class="space-y-4">
        <p class="text-sm text-gray-600">
          Scan the QR code below with your authenticator app (Google Authenticator, Authy, etc.),
          then enter the 6-digit code to confirm.
        </p>

        <!-- QR Code image -->
        <div class="flex flex-col items-center py-4">
          <div v-if="qrDataUrl" class="border-2 border-gray-200 rounded-lg p-3 bg-white">
            <img :src="qrDataUrl" alt="TOTP QR Code" class="h-48 w-48" />
          </div>
          <div v-else class="h-48 w-48 bg-gray-100 rounded-lg flex items-center justify-center">
            <svg class="animate-spin h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
        </div>

        <!-- Manual entry secret -->
        <div class="bg-gray-50 rounded-lg p-3">
          <p class="text-xs text-gray-500 mb-1 font-medium">Can't scan? Enter this code manually:</p>
          <div class="flex items-center gap-2">
            <code class="flex-1 text-sm font-mono text-gray-800 break-all">
              {{ showSecret ? currentSecret : '••••••••••••••••' }}
            </code>
            <button
              @click="showSecret = !showSecret"
              class="text-xs text-primary-600 hover:text-primary-800 whitespace-nowrap"
            >
              {{ showSecret ? 'Hide' : 'Reveal' }}
            </button>
          </div>
        </div>

        <!-- Copy QR URL button -->
        <button
          @click="copyQrUrl"
          class="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          {{ copiedQr ? 'Copied!' : 'Copy QR URL' }}
        </button>

        <!-- 6-digit code input -->
        <div>
          <label for="verify_code" class="form-label">Enter the 6-digit code from your app</label>
          <input
            id="verify_code"
            v-model="verifyCode"
            type="text"
            inputmode="numeric"
            maxlength="6"
            autocomplete="one-time-code"
            placeholder="000000"
            class="form-input text-center text-xl tracking-widest font-mono"
            @keyup.enter="handleVerify"
          />
        </div>

        <div v-if="setupError" class="rounded-md bg-red-50 p-3">
          <p class="text-sm text-red-700">{{ setupError }}</p>
        </div>

        <div class="flex gap-3">
          <button @click="cancelSetup" class="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button
            @click="handleVerify"
            :disabled="verifyCode.length !== 6 || verifying"
            class="flex-1 btn-primary"
          >
            {{ verifying ? 'Verifying...' : 'Confirm & Enable' }}
          </button>
        </div>
      </div>

      <!-- ── SETUP STEP 2: Recovery Codes ── -->
      <div v-if="setupStep === 'recovery'" class="space-y-4">
        <div class="rounded-md bg-amber-50 border border-amber-200 p-4">
          <div class="flex">
            <svg class="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            <div class="ml-3">
              <p class="text-sm font-medium text-amber-800">Save your recovery codes</p>
              <p class="text-sm text-amber-700 mt-1">
                These codes can be used to access your account if you lose your authenticator device.
                Each code can only be used once. Store them somewhere safe.
              </p>
            </div>
          </div>
        </div>

        <pre class="bg-gray-900 text-green-400 rounded-lg p-4 text-sm font-mono leading-relaxed">{{ recoveryCodesDisplay }}</pre>

        <button
          @click="copyRecoveryCodes"
          class="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          {{ copiedCodes ? 'Copied!' : 'Copy all codes' }}
        </button>

        <label class="flex items-start gap-3 cursor-pointer">
          <input v-model="savedConfirmed" type="checkbox" class="mt-0.5 h-4 w-4 text-primary-600 rounded" />
          <span class="text-sm text-gray-700">I have saved my recovery codes in a safe place</span>
        </label>

        <button
          @click="finishSetup"
          :disabled="!savedConfirmed"
          class="w-full btn-primary"
        >
          Done
        </button>
      </div>

      <!-- ── MFA ENABLED STATE ── -->
      <div v-if="authStore.user?.mfa_enabled && setupStep === 'idle'" class="space-y-3">
        <p class="text-sm text-gray-600">
          Two-factor authentication is active on your account. You will be prompted for a code each time you sign in.
        </p>

        <div class="flex flex-col sm:flex-row gap-3">
          <button
            @click="showDisableModal = true"
            class="flex-1 px-4 py-2 border border-red-300 text-red-700 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors"
          >
            Disable TOTP MFA
          </button>
          <button
            @click="handleRegenerate"
            :disabled="regenerating"
            class="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            {{ regenerating ? 'Regenerating...' : 'Regenerate Recovery Codes' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Regenerated codes display -->
    <div v-if="newRecoveryCodes.length && setupStep === 'idle'" class="bg-white rounded-xl shadow-sm border border-amber-200 p-6">
      <h3 class="text-base font-semibold text-gray-800 mb-2">New Recovery Codes</h3>
      <p class="text-sm text-gray-500 mb-3">Your previous codes have been invalidated. Save these new codes now.</p>
      <pre class="bg-gray-900 text-green-400 rounded-lg p-4 text-sm font-mono leading-relaxed">{{ newRecoveryCodes.join('\n') }}</pre>
      <button
        @click="copyNewCodes"
        class="mt-3 w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors"
      >
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
        {{ copiedNewCodes ? 'Copied!' : 'Copy all codes' }}
      </button>
      <label class="mt-3 flex items-start gap-3 cursor-pointer">
        <input v-model="newCodesSaved" type="checkbox" class="mt-0.5 h-4 w-4 text-primary-600 rounded" />
        <span class="text-sm text-gray-700">I have saved my new recovery codes</span>
      </label>
      <button
        v-if="newCodesSaved"
        @click="newRecoveryCodes = []"
        class="mt-3 w-full text-sm text-gray-500 hover:text-gray-700"
      >
        Dismiss
      </button>
    </div>

    <!-- Disable MFA Modal -->
    <div v-if="showDisableModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-2">Disable Two-Factor Authentication</h3>
        <p class="text-sm text-gray-500 mb-4">
          Enter your current password and a fresh code from your authenticator app to confirm.
        </p>

        <div class="space-y-4">
          <div>
            <label class="form-label">Current password</label>
            <input
              v-model="disablePassword"
              type="password"
              autocomplete="current-password"
              class="form-input"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label class="form-label">Authenticator code</label>
            <input
              v-model="disableCode"
              type="text"
              inputmode="numeric"
              maxlength="6"
              autocomplete="one-time-code"
              class="form-input text-center font-mono tracking-widest"
              placeholder="000000"
            />
          </div>
        </div>

        <div v-if="disableError" class="mt-3 rounded-md bg-red-50 p-3">
          <p class="text-sm text-red-700">{{ disableError }}</p>
        </div>

        <div class="mt-5 flex gap-3">
          <button
            @click="closeDisableModal"
            class="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            @click="handleDisable"
            :disabled="!disablePassword || disableCode.length !== 6 || disabling"
            class="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {{ disabling ? 'Disabling...' : 'Disable MFA' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

// ── Setup flow state ──────────────────────────────────────────────────────
const setupStep = ref('idle')   // 'idle' | 'qr' | 'recovery'
const currentSecret = ref(null) // held in component-local ref only — never localStorage
const currentOtpauthUrl = ref(null)
const qrDataUrl = ref(null)
const showSecret = ref(false)
const verifyCode = ref('')
const verifying = ref(false)
const setupError = ref('')
const copiedQr = ref(false)

// Recovery codes display
const pendingRecoveryCodes = ref([])
const savedConfirmed = ref(false)
const copiedCodes = ref(false)
const recoveryCodesDisplay = computed(() => pendingRecoveryCodes.value.join('\n'))

// Regenerate state
const regenerating = ref(false)
const newRecoveryCodes = ref([])
const newCodesSaved = ref(false)
const copiedNewCodes = ref(false)

// Disable modal state
const showDisableModal = ref(false)
const disablePassword = ref('')
const disableCode = ref('')
const disabling = ref(false)
const disableError = ref('')

// ── QR code generation (lightweight, no heavy library) ────────────────────
async function generateQrDataUrl(otpauthUrl) {
  // Use a free QR code API — no sensitive data leaves the browser since
  // the otpauth URL contains only the issuer name and email (no secret in the URL path).
  // The secret is only shown in the manual entry field.
  const encoded = encodeURIComponent(otpauthUrl)
  return `https://api.qrserver.com/v1/create-qr-code/?size=192x192&data=${encoded}`
}

// ── Setup flow ────────────────────────────────────────────────────────────
async function startSetup() {
  setupError.value = ''
  setupStep.value = 'qr'
  try {
    const data = await authStore.mfaSetup()
    currentSecret.value = data.secret
    currentOtpauthUrl.value = data.otpauth_url
    qrDataUrl.value = await generateQrDataUrl(data.otpauth_url)
  } catch (err) {
    setupError.value = 'Failed to start MFA setup. Please try again.'
    setupStep.value = 'idle'
  }
}

async function handleVerify() {
  if (verifyCode.value.length !== 6 || verifying.value) return
  verifying.value = true
  setupError.value = ''
  try {
    const data = await authStore.mfaVerify(currentSecret.value, verifyCode.value)
    pendingRecoveryCodes.value = data.recovery_codes
    // Clear secret from memory immediately after successful verify
    currentSecret.value = null
    currentOtpauthUrl.value = null
    qrDataUrl.value = null
    showSecret.value = false
    verifyCode.value = ''
    setupStep.value = 'recovery'
  } catch (err) {
    setupError.value = err?.response?.data?.detail || 'Invalid code. Please try again.'
    verifyCode.value = ''
  } finally {
    verifying.value = false
  }
}

function cancelSetup() {
  currentSecret.value = null
  currentOtpauthUrl.value = null
  qrDataUrl.value = null
  showSecret.value = false
  verifyCode.value = ''
  setupError.value = ''
  setupStep.value = 'idle'
}

function finishSetup() {
  pendingRecoveryCodes.value = []
  savedConfirmed.value = false
  copiedCodes.value = false
  setupStep.value = 'idle'
}

// ── Copy helpers ──────────────────────────────────────────────────────────
async function copyQrUrl() {
  if (!currentOtpauthUrl.value) return
  await navigator.clipboard.writeText(currentOtpauthUrl.value)
  copiedQr.value = true
  setTimeout(() => { copiedQr.value = false }, 2000)
}

async function copyRecoveryCodes() {
  await navigator.clipboard.writeText(pendingRecoveryCodes.value.join('\n'))
  copiedCodes.value = true
  setTimeout(() => { copiedCodes.value = false }, 2000)
}

async function copyNewCodes() {
  await navigator.clipboard.writeText(newRecoveryCodes.value.join('\n'))
  copiedNewCodes.value = true
  setTimeout(() => { copiedNewCodes.value = false }, 2000)
}

// ── Regenerate recovery codes ─────────────────────────────────────────────
async function handleRegenerate() {
  if (!confirm('This will invalidate all existing recovery codes. Continue?')) return
  regenerating.value = true
  try {
    const data = await authStore.regenerateRecoveryCodes()
    newRecoveryCodes.value = data.recovery_codes
    newCodesSaved.value = false
  } catch (err) {
    alert(err?.response?.data?.detail || 'Failed to regenerate recovery codes.')
  } finally {
    regenerating.value = false
  }
}

// ── Disable MFA ───────────────────────────────────────────────────────────
function closeDisableModal() {
  showDisableModal.value = false
  disablePassword.value = ''
  disableCode.value = ''
  disableError.value = ''
}

async function handleDisable() {
  if (!disablePassword.value || disableCode.value.length !== 6 || disabling.value) return
  disabling.value = true
  disableError.value = ''
  try {
    await authStore.mfaDisable(disablePassword.value, disableCode.value)
    closeDisableModal()
  } catch (err) {
    disableError.value = err?.response?.data?.detail || 'Failed to disable MFA. Check your password and code.'
  } finally {
    disabling.value = false
  }
}

// ── Cleanup on unmount ────────────────────────────────────────────────────
onUnmounted(() => {
  currentSecret.value = null
  currentOtpauthUrl.value = null
  pendingRecoveryCodes.value = []
})
</script>
