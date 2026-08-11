<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePortalAuthStore } from '@/stores/portalAuth'

const route = useRoute()
const router = useRouter()
const portalAuth = usePortalAuthStore()

const email = ref('')
const tokenInput = ref('')
const verifyMode = ref(false)

onMounted(async () => {
  // Check if token query param exists in URL
  const queryToken = route.query.token
  if (queryToken) {
    verifyMode.value = true
    tokenInput.value = queryToken
    const success = await portalAuth.verifyMagicLink(queryToken)
    if (success) {
      router.push('/portal/dashboard')
    }
  }
})

async function handleRequestLink() {
  if (!email.value) return
  const token = await portalAuth.requestMagicLink(email.value)
  if (token) {
    if (typeof token === 'string') {
      tokenInput.value = token
    }
    verifyMode.value = true
  }
}

async function handleVerifyToken() {
  if (!tokenInput.value) return
  const success = await portalAuth.verifyMagicLink(tokenInput.value)
  if (success) {
    router.push('/portal/dashboard')
  }
}
</script>

<template>
  <div class="min-h-screen bg-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
    <div class="sm:mx-auto sm:w-full sm:max-w-md text-center">
      <div class="w-16 h-16 bg-indigo-900 text-white rounded-2xl flex items-center justify-center font-bold text-2xl mx-auto shadow-lg mb-4">
        C
      </div>
      <h2 class="text-2xl font-extrabold text-slate-900 tracking-tight">
        Clarum Member Portal
      </h2>
      <p class="mt-1 text-sm text-slate-600">
        Sign in with your registered member email address
      </p>
    </div>

    <div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
      <div class="bg-white py-8 px-6 shadow-md rounded-xl border border-slate-200 sm:px-10">
        <!-- Error Alert -->
        <div v-if="portalAuth.error" class="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium">
          {{ portalAuth.error }}
        </div>

        <!-- Success Message on Email Sent -->
        <div v-if="portalAuth.emailSent && !verifyMode" class="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs">
          If that email is registered, a magic link has been sent to your inbox.
        </div>

        <!-- Request Magic Link Form -->
        <form v-if="!verifyMode" @submit.prevent="handleRequestLink" class="space-y-5">
          <div>
            <label for="email" class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Registered Member Email
            </label>
            <input
              id="email"
              type="email"
              required
              v-model="email"
              placeholder="e.g. member@example.com"
              class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-colors"
            />
          </div>

          <button
            type="submit"
            :disabled="portalAuth.loading"
            class="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg text-sm font-semibold text-white bg-indigo-900 hover:bg-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600 transition-colors disabled:opacity-50"
          >
            <span v-if="portalAuth.loading">Sending Link...</span>
            <span v-else>Send Magic Login Link</span>
          </button>

          <div class="text-center mt-2">
            <button
              type="button"
              @click="verifyMode = true"
              class="text-xs text-indigo-700 hover:text-indigo-900 font-medium"
            >
              Already have a token? Verify here &rarr;
            </button>
          </div>
        </form>

        <!-- Token Verification Form -->
        <form v-else @submit.prevent="handleVerifyToken" class="space-y-5">
          <div>
            <label for="token" class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Enter Magic Link Token
            </label>
            <input
              id="token"
              type="text"
              required
              v-model="tokenInput"
              placeholder="Paste your 32-character token here"
              class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm font-mono focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-colors"
            />
          </div>

          <button
            type="submit"
            :disabled="portalAuth.loading"
            class="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg text-sm font-semibold text-white bg-indigo-900 hover:bg-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600 transition-colors disabled:opacity-50"
          >
            <span v-if="portalAuth.loading">Verifying...</span>
            <span v-else>Sign In to Portal</span>
          </button>

          <div class="text-center mt-2">
            <button
              type="button"
              @click="verifyMode = false"
              class="text-xs text-indigo-700 hover:text-indigo-900 font-medium"
            >
              &larr; Request a new magic link
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
