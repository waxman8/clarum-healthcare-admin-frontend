<template>
  <div class="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full space-y-8">
      <div class="text-center text-white">
        <h2 class="text-3xl font-extrabold">Reset your password</h2>
        <p class="mt-2 text-sm text-primary-200">Enter a new password to sign in automatically.</p>
      </div>

      <div class="bg-white rounded-2xl shadow-2xl p-8">
        <form class="space-y-5" @submit.prevent="submitReset">
          <div>
            <label for="password" class="form-label">New password</label>
            <input
              id="password"
              v-model="password"
              type="password"
              autocomplete="new-password"
              required
              class="form-input"
              placeholder="At least 10 characters"
            />
          </div>

          <div class="text-sm text-gray-600">
            <p class="font-medium">Password requirements</p>
            <p>Minimum 10 characters.</p>
          </div>

          <div v-if="message" class="rounded-md bg-green-50 p-4 text-sm text-green-700">
            {{ message }}
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full btn-primary py-3 text-base font-semibold justify-center"
          >
            <svg v-if="loading" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            {{ loading ? 'Resetting password...' : 'Reset password' }}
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
        A valid reset link is required. If you have trouble, contact your administrator.
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'

const route = useRoute()
const router = useRouter()
const password = ref('')
const loading = ref(false)
const error = ref(null)
const message = ref('')
const token = ref(route.query.token || '')

if (!token.value) {
  error.value = 'Password reset link is invalid or missing.'
}

async function submitReset() {
  error.value = null
  message.value = ''
  if (password.value.length < 10) {
    error.value = 'Password must be at least 10 characters long.'
    return
  }
  if (!token.value) {
    error.value = 'Password reset token is missing.'
    return
  }

  loading.value = true
  try {
    const response = await axios.post('/api/v1/auth/password/reset', {
      token: token.value,
      new_password: password.value,
    })
    sessionStorage.setItem('access_token', response.data.access_token)
    sessionStorage.setItem('refresh_token', response.data.refresh_token)
    router.push('/')
  } catch (err) {
    error.value = err.response?.data?.detail || 'Unable to reset password. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
