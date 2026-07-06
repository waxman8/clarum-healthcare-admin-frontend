<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
  <div v-else-if="!decision" class="text-center py-16 text-gray-500">Decision not found.</div>
  <div v-else class="space-y-5">
    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/underwriting" class="hover:text-primary-600">Underwriting</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="text-gray-900 font-medium">Decision #{{ decision.id }}</span>
    </nav>

    <!-- Header -->
    <div class="card p-6">
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-4">
          <div class="h-14 w-14 rounded-full bg-primary-100 flex items-center justify-center">
            <svg class="h-7 w-7 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <div class="flex items-center space-x-3">
              <h2 class="text-xl font-bold text-gray-900">Underwriting Decision #{{ decision.id }}</h2>
              <span :class="decisionBadgeClass(decision.decision)">{{ decision.decision.replace(/_/g, ' ') }}</span>
              <span :class="statusBadgeClass(decision.status)">{{ decision.status }}</span>
            </div>
            <p class="text-sm text-gray-500 mt-1">Decided {{ formatDate(decision.decision_date) }} · Effective {{ formatDate(decision.effective_date) }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Left: main details -->
      <div class="lg:col-span-2 space-y-5">
        <!-- Waiting Period & Late Joiner -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Waiting Period &amp; Late-Joiner</h3>
          <div class="grid grid-cols-2 gap-6">
            <div>
              <p class="text-xs text-gray-500">General WP Months</p>
              <p class="text-sm font-medium">
                <span v-if="decision.general_wp_months === 0" class="text-green-600">Waived (prior cover)</span>
                <span v-else>{{ decision.general_wp_months }} months</span>
              </p>
            </div>
            <div>
              <p class="text-xs text-gray-500">WP End Date</p>
              <p class="text-sm font-medium">{{ decision.general_wp_end_date ? formatDate(decision.general_wp_end_date) : '—' }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Late Joiner</p>
              <p class="text-sm font-medium">
                <span v-if="decision.is_late_joiner" class="text-orange-600 font-semibold">Yes</span>
                <span v-else class="text-gray-500">No</span>
              </p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Penalty</p>
              <p class="text-sm font-medium">
                <span v-if="decision.late_joiner_penalty_pct > 0" class="text-orange-600 font-bold">{{ decision.late_joiner_penalty_pct }}%</span>
                <span v-else class="text-gray-500">None</span>
              </p>
            </div>
            <div v-if="decision.late_joiner_uncovered_years">
              <p class="text-xs text-gray-500">Uncovered Years</p>
              <p class="text-sm font-medium">{{ decision.late_joiner_uncovered_years }} years</p>
            </div>
          </div>
        </div>

        <!-- Prior Cover -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Prior Cover</h3>
          <div v-if="!decision.has_prior_cover" class="text-sm text-gray-400">No prior cover declared</div>
          <div v-else class="grid grid-cols-2 gap-6">
            <div>
              <p class="text-xs text-gray-500">Proof Type</p>
              <p class="text-sm font-medium capitalize">{{ decision.prior_cover_proof_type || '—' }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Years</p>
              <p class="text-sm font-medium">{{ decision.prior_cover_years || '—' }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Break (days)</p>
              <p class="text-sm font-medium">{{ decision.prior_cover_break_days ?? '—' }}</p>
            </div>
          </div>
          <div v-if="decision.prior_cover_schemes_json?.length" class="mt-4">
            <p class="text-xs text-gray-500 mb-2">Previous Schemes</p>
            <div class="space-y-1">
              <div v-for="(s, i) in decision.prior_cover_schemes_json" :key="i" class="text-sm flex gap-4">
                <span class="font-medium text-gray-900">{{ s.name }}</span>
                <span class="text-gray-500">{{ s.years }} years</span>
                <span v-if="s.gap_days" class="text-gray-400">{{ s.gap_days }}d gap</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Condition Exclusions -->
        <div class="card overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-200">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Condition Exclusions</h3>
          </div>
          <div v-if="!decision.condition_exclusions?.length" class="p-6 text-sm text-gray-400 text-center">No condition exclusions</div>
          <table v-else class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">ICD-10</th>
                <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Condition</th>
                <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exclusion From</th>
                <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exclusion To</th>
                <th class="px-5 py-3 text-center text-xs font-medium text-gray-500 uppercase">PMB</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-100">
              <tr v-for="excl in decision.condition_exclusions" :key="excl.id">
                <td class="px-5 py-3 text-sm font-mono text-gray-900">{{ excl.icd10_code }}</td>
                <td class="px-5 py-3 text-sm text-gray-700">{{ excl.condition_name || '—' }}</td>
                <td class="px-5 py-3 text-sm text-gray-700">{{ formatDate(excl.exclusion_start_date) }}</td>
                <td class="px-5 py-3 text-sm text-gray-700">{{ formatDate(excl.exclusion_end_date) }}</td>
                <td class="px-5 py-3 text-center">
                  <span v-if="excl.is_pmb" class="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">PMB</span>
                  <span v-else class="text-gray-300 text-xs">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Notes / Override -->
        <div v-if="decision.notes || decision.override_reason || canEdit" class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Notes &amp; Override</h3>
          <div v-if="!editingNotes">
            <div v-if="decision.notes" class="mb-3">
              <p class="text-xs text-gray-500 mb-1">Notes</p>
              <p class="text-sm text-gray-700 whitespace-pre-wrap">{{ decision.notes }}</p>
            </div>
            <div v-if="decision.override_reason">
              <p class="text-xs text-gray-500 mb-1">Override Reason</p>
              <p class="text-sm text-orange-700 whitespace-pre-wrap">{{ decision.override_reason }}</p>
            </div>
            <button v-if="canEdit" @click="startEditNotes" class="mt-3 btn-secondary text-sm">Edit Notes</button>
          </div>
          <div v-else class="space-y-3">
            <div>
              <label class="form-label">Notes</label>
              <textarea v-model="notesForm.notes" rows="3" class="form-input"></textarea>
            </div>
            <div>
              <label class="form-label">Override Reason</label>
              <textarea v-model="notesForm.override_reason" rows="2" class="form-input" placeholder="Reason for any manual override..."></textarea>
            </div>
            <div class="flex gap-3">
              <button @click="saveNotes" :disabled="saving" class="btn-primary text-sm">{{ saving ? 'Saving...' : 'Save' }}</button>
              <button @click="editingNotes = false" class="btn-secondary text-sm">Cancel</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: member + contributions -->
      <div class="space-y-5">
        <!-- Member -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Member</h3>
          <div v-if="decision.member" class="flex items-center space-x-3">
            <div class="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">
              {{ decision.member.first_name[0] }}{{ decision.member.surname[0] }}
            </div>
            <div>
              <router-link :to="`/members/${decision.member_id}`" class="text-sm font-bold text-primary-600 hover:underline">
                {{ decision.member.first_name }} {{ decision.member.surname }}
              </router-link>
              <p class="text-xs text-gray-500 font-mono">{{ decision.member.membership_number }}</p>
            </div>
          </div>
          <p v-else class="text-sm text-gray-400">Member #{{ decision.member_id }}</p>
        </div>

        <!-- Contributions -->
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Contributions (at enrollment)</h3>
          <dl class="space-y-3">
            <div>
              <dt class="text-xs text-gray-500">Base Monthly</dt>
              <dd class="text-sm font-medium">{{ decision.base_monthly_contribution ? formatCents(decision.base_monthly_contribution) : '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">Total (after penalty)</dt>
              <dd class="text-sm font-bold">{{ decision.total_monthly_contribution ? formatCents(decision.total_monthly_contribution) : '—' }}</dd>
            </div>
          </dl>
        </div>

        <!-- Metadata -->
        <div class="card p-6 bg-gray-50 border-dashed border-2">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Metadata</h3>
          <dl class="space-y-3">
            <div>
              <dt class="text-xs text-gray-500">System ID</dt>
              <dd class="text-sm font-mono text-xs text-gray-400">#{{ decision.id }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">Created</dt>
              <dd class="text-sm text-gray-700">{{ formatDate(decision.created_at) }}</dd>
            </div>
            <div v-if="decision.engine_version">
              <dt class="text-xs text-gray-500">Engine Version</dt>
              <dd class="text-sm font-mono text-gray-700">{{ decision.engine_version }}</dd>
            </div>
            <div v-else>
              <dt class="text-xs text-gray-500">Entry Method</dt>
              <dd class="text-sm text-gray-500">Manual</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api, { formatDate, formatCents } from '@/utils/api'

const route = useRoute()
const authStore = useAuthStore()
const decisionId = route.params.id

const decision = ref(null)
const loading = ref(true)
const saving = ref(false)
const editingNotes = ref(false)
const notesForm = ref({ notes: '', override_reason: '' })

const canEdit = computed(() =>
  ['super_admin', 'scheme_admin', 'authorisation_officer', 'call_centre_agent'].includes(authStore.user?.role)
)

function decisionBadgeClass(d) {
  const map = {
    approved: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800',
    conditionally_approved: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800',
    referred: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800',
    denied: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800',
  }
  return map[d] || 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700'
}

function statusBadgeClass(s) {
  const map = {
    active: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800',
    superseded: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500',
    referred: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800',
    denied: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800',
  }
  return map[s] || 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700'
}

function startEditNotes() {
  notesForm.value = {
    notes: decision.value.notes || '',
    override_reason: decision.value.override_reason || '',
  }
  editingNotes.value = true
}

async function saveNotes() {
  saving.value = true
  try {
    const r = await api.patch(`/underwriting/decisions/${decisionId}`, notesForm.value)
    decision.value = r.data
    editingNotes.value = false
  } catch (e) {
    console.error(e)
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const r = await api.get(`/underwriting/decisions/${decisionId}`)
    decision.value = r.data
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
})
</script>
