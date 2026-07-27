<template>
  <div class="space-y-6 max-w-4xl">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-semibold text-gray-900">Underwriting Preview Calculator</h2>
        <p class="text-sm text-gray-500">Estimate waiting periods, late-joiner penalties, and explanatory outcomes without saving anything.</p>
      </div>
      <router-link to="/underwriting" class="btn-secondary">Back to Underwriting</router-link>
    </div>

    <div class="grid lg:grid-cols-[1.2fr_0.8fr] gap-6">
      <form @submit.prevent="submitPreview" class="card p-6 space-y-6">
        <div class="grid md:grid-cols-2 gap-4">
          <div>
            <label class="form-label">Date of birth</label>
            <input v-model="form.date_of_birth" type="date" class="form-input" required />
          </div>
          <div>
            <label class="form-label">Join date</label>
            <input v-model="form.join_date" type="date" class="form-input" required />
          </div>
        </div>

        <div class="rounded-lg border border-gray-200 p-4 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Prior cover</h3>
            <button type="button" @click="addCoverEntry" class="text-sm text-primary-600 hover:text-primary-800">+ Add entry</button>
          </div>

          <div v-if="!form.previous_cover.length" class="text-sm text-gray-400">No prior-cover history added yet.</div>

          <div v-for="(entry, index) in form.previous_cover" :key="index" class="grid md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
            <div>
              <label class="form-label">From</label>
              <input v-model="entry.from" type="date" class="form-input" />
            </div>
            <div>
              <label class="form-label">To</label>
              <input v-model="entry.to" type="date" class="form-input" />
            </div>
            <div>
              <label class="form-label">Scheme</label>
              <div class="flex gap-2">
                <input v-model="entry.scheme_name" type="text" placeholder="Scheme name" class="form-input" />
                <button type="button" @click="removeCoverEntry(index)" class="text-gray-400 hover:text-red-500 text-sm">✕</button>
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-end">
          <button type="submit" class="btn-primary" :disabled="loading">
            <span v-if="loading">Calculating…</span>
            <span v-else>Calculate preview</span>
          </button>
        </div>
      </form>

      <div class="space-y-4">
        <div class="card p-6 space-y-4">
          <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Preview outcome</h3>
          <div v-if="loading" class="text-sm text-gray-500">Calculating…</div>
          <div v-else-if="result" class="space-y-4">
            <div class="grid gap-3">
              <div class="rounded-lg bg-gray-50 p-3">
                <p class="text-xs text-gray-500">General waiting end date</p>
                <p class="text-lg font-semibold text-gray-900">{{ result.general_waiting_end_date ? formatDate(result.general_waiting_end_date) : '—' }}</p>
              </div>
              <div class="rounded-lg bg-gray-50 p-3">
                <p class="text-xs text-gray-500">Condition waiting end date</p>
                <p class="text-lg font-semibold text-gray-900">{{ result.condition_waiting_end_date ? formatDate(result.condition_waiting_end_date) : '—' }}</p>
              </div>
              <div class="rounded-lg bg-gray-50 p-3">
                <p class="text-xs text-gray-500">Late joiner penalty</p>
                <p class="text-lg font-semibold text-orange-700">{{ result.ljp_percentage }}%</p>
              </div>
              <div class="rounded-lg bg-gray-50 p-3">
                <p class="text-xs text-gray-500">LJP bracket</p>
                <p class="text-lg font-semibold text-gray-900">{{ result.ljp_bracket || '0 years' }}</p>
              </div>
            </div>
            <div class="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
              {{ result.explanation || 'Preview ready.' }}
            </div>
            <div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <span class="font-semibold">Regulation 13(8):</span> late-joiner penalty bands are shown above and are applied according to the relevant waiting-period rules.
            </div>
          </div>
          <div v-else class="text-sm text-gray-400">Submit the form to calculate the preview.</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import api, { formatDate } from '@/utils/api'

const form = ref({
  date_of_birth: '',
  join_date: '',
  previous_cover: [],
})

const result = ref(null)
const loading = ref(false)

function addCoverEntry() {
  form.value.previous_cover.push({ from: '', to: '', scheme_name: '' })
}

function removeCoverEntry(index) {
  form.value.previous_cover.splice(index, 1)
}

async function submitPreview() {
  loading.value = true
  result.value = null

  const payload = {
    date_of_birth: form.value.date_of_birth,
    join_date: form.value.join_date,
    previous_cover: form.value.previous_cover
      .filter((entry) => entry.from && entry.to && entry.scheme_name)
      .map((entry) => ({ from: entry.from, to: entry.to, scheme_name: entry.scheme_name })),
  }

  try {
    const response = await api.post('/underwriting/preview', payload)
    result.value = response.data
  } catch (error) {
    console.error(error)
    result.value = null
  } finally {
    loading.value = false
  }
}
</script>
