<template>
  <div class="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full space-y-8">
      <div class="text-center text-white">
        <h2 class="text-3xl font-extrabold">Forgot your password?</h2>
        <p class="mt-2 text-sm text-primary-200">Enter your email and we’ll send a password reset link.</p>
      </div>

      <div class="bg-white rounded-2xl shadow-2xl p-8">
        <form class="space-y-5">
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

          <div v-if="message" class="rounded-md bg-green-50 p-4 text-sm text-green-700">
            {{ message }}
          </div>

          <button
            type="button"
            @click="submitRequest"
            :disabled="loading"
            class="w-full btn-primary py-3 text-base font-semibold justify-center"
          >
            <svg v-if="loading" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            {{ loading ? 'Sending link...' : 'Send reset link' }}
          </button>

          <div v-if="error" class="rounded-md bg-red-50 p-4 text-sm text-red-700">
            {{ error }}
          </div>
        </form>

        <div class="mt-6 text-center">
          <router-link to="/login" class="text-sm text-primary-700 hover:text-primary-900">
            Back to sign in
          </router-link>
        </div>
      </div>

      <p class="text-center text-xs text-primary-300">
        If that address exists, a reset link is on its way.
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import axios from 'axios'

const email = ref('')
const loading = ref(false)
const error = ref(null)
const message = ref('')

async function submitRequest() {
  error.value = null
  message.value = ''
  loading.value = true
  try {
    const response = await axios.post('/api/v1/auth/password/reset-request', { email: email.value })
    message.value = response.data.message || 'If that address exists, a reset link is on its way.'
  } catch (err) {
    error.value = err.response?.data?.detail || 'Unable to send reset link. Please try again later.'
  } finally {
    loading.value = false
  }
}
</script>
