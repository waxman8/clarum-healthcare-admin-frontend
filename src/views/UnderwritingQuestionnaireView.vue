<template>
  <div class="space-y-6 max-w-3xl">
    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/underwriting" class="hover:text-primary-600">Underwriting</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="text-gray-900 font-medium">Enrollment Questionnaire</span>
    </nav>

    <!-- Result panel — shown after successful submission -->
    <div v-if="result" class="space-y-6">
      <div class="rounded-lg border p-6"
        :class="{
          'border-green-300 bg-green-50': result.decision.decision === 'approved',
          'border-yellow-300 bg-yellow-50': result.decision.decision === 'conditionally_approved',
          'border-red-300 bg-red-50': result.decision.decision === 'denied',
        }"
      >
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Engine Decision</p>
            <p class="text-2xl font-bold"
              :class="{
                'text-green-800': result.decision.decision === 'approved',
                'text-yellow-800': result.decision.decision === 'conditionally_approved',
                'text-red-800': result.decision.decision === 'denied',
              }"
            >{{ result.decision.decision.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) }}</p>
            <p class="text-sm mt-1 text-gray-600">Effective {{ result.decision.effective_date }}</p>
          </div>
          <router-link :to="`/underwriting/${result.decision.id}`" class="btn-primary text-sm">
            View Full Decision
          </router-link>
        </div>
      </div>

      <!-- Key outputs -->
      <div class="card p-6 grid grid-cols-2 gap-6">
        <div>
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Waiting Period</p>
          <p class="text-sm font-medium">
            <span v-if="result.decision.general_wp_months === 0" class="text-green-600">Waived</span>
            <span v-else>{{ result.decision.general_wp_months }} months — ends {{ result.decision.general_wp_end_date }}</span>
          </p>
        </div>
        <div>
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Late-Joiner Penalty</p>
          <p class="text-sm font-medium">
            <span v-if="result.decision.late_joiner_penalty_pct > 0" class="text-orange-600 font-bold">{{ result.decision.late_joiner_penalty_pct }}%</span>
            <span v-else class="text-gray-500">None</span>
          </p>
        </div>
        <div v-if="result.decision.condition_exclusions?.length" class="col-span-2">
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-2">Condition Exclusions (12 months)</p>
          <div class="space-y-1">
            <div v-for="excl in result.decision.condition_exclusions" :key="excl.id" class="flex items-center gap-3 text-sm">
              <span class="font-mono font-medium text-gray-900">{{ excl.icd10_code }}</span>
              <span class="text-gray-600">{{ excl.condition_name || '' }}</span>
              <span class="text-gray-400 text-xs">until {{ excl.exclusion_end_date }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="flex gap-3">
        <router-link :to="`/members/${form.member_id}`" class="btn-secondary text-sm">Back to Member</router-link>
        <button @click="reset" class="btn-secondary text-sm">New Questionnaire</button>
      </div>
    </div>

    <!-- Questionnaire form -->
    <form v-else @submit.prevent="submitQuestionnaire" class="space-y-6">

      <!-- Member -->
      <div class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Member</h3>
        <MemberSearchInput
          ref="memberSearchRef"
          :show-dependant-selector="false"
          :prefill-member-id="prefillMemberId"
          @update:member-id="form.member_id = $event"
        />
      </div>

      <!-- Gate 1 — Reason for joining -->
      <div class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Reason for Joining</h3>
        <div class="space-y-2">
          <label
            v-for="opt in joinReasonOptions"
            :key="opt.value"
            class="flex items-start space-x-3 cursor-pointer rounded-lg border p-3 transition-colors"
            :class="form.join_reason === opt.value ? 'border-primary-400 bg-primary-50' : 'border-gray-200 hover:border-gray-300'"
          >
            <input type="radio" :value="opt.value" v-model="form.join_reason" class="mt-0.5 h-4 w-4 text-primary-600" />
            <div>
              <p class="text-sm font-medium text-gray-900">{{ opt.label }}</p>
              <p class="text-xs text-gray-500 mt-0.5">{{ opt.hint }}</p>
            </div>
          </label>
        </div>
        <!-- Exempt notice -->
        <div v-if="isExempt" class="rounded-md bg-green-50 border border-green-200 p-3 text-sm text-green-800 flex items-center gap-2">
          <svg class="h-4 w-4 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          This member is exempt from waiting periods and late-joiner penalties. The engine will auto-approve on submission.
        </div>
      </div>

      <!-- Prior Cover (hidden when exempt) -->
      <div v-if="!isExempt" class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Prior Cover</h3>
        <div class="flex items-center space-x-3">
          <input id="has_prior_cover" v-model="form.has_prior_cover" type="checkbox" class="h-4 w-4 text-primary-600 rounded" />
          <label for="has_prior_cover" class="text-sm text-gray-700">Member has prior medical scheme cover with proof</label>
        </div>
        <template v-if="form.has_prior_cover">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="form-label">Total Years of Prior Cover</label>
              <input v-model.number="form.prior_cover_years" type="number" min="0" step="0.5" class="form-input" />
            </div>
            <div>
              <label class="form-label">Break in Cover (days, if any)</label>
              <input v-model.number="form.prior_cover_break_days" type="number" min="0" class="form-input" placeholder="0" />
            </div>
          </div>
          <div>
            <label class="form-label">Proof Type</label>
            <select v-model="form.prior_cover_proof_type" class="form-input">
              <option value="">Select...</option>
              <option value="certificate">Certificate of Membership</option>
              <option value="affidavit">Affidavit</option>
              <option value="payslip">Payslip (employer deduction)</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div class="rounded-md text-xs p-3 border"
            :class="breakWarning ? 'bg-yellow-50 border-yellow-200 text-yellow-800' : 'bg-green-50 border-green-200 text-green-800'"
          >
            <span v-if="breakWarning">Break exceeds 90 days — general waiting period will apply (3 months).</span>
            <span v-else>Continuity preserved — general waiting period waived.</span>
          </div>
        </template>
      </div>

      <!-- Late Joiner (hidden when exempt) -->
      <div v-if="!isExempt" class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Late-Joiner Status</h3>
        <p class="text-xs text-gray-500">Applies to members who did not join a medical scheme within 3 months of becoming eligible (Regulation 8).</p>
        <div class="flex items-center space-x-3">
          <input id="is_late_joiner" v-model="form.is_late_joiner" type="checkbox" class="h-4 w-4 text-primary-600 rounded" />
          <label for="is_late_joiner" class="text-sm text-gray-700">This member qualifies as a late joiner</label>
        </div>
        <template v-if="form.is_late_joiner">
          <div>
            <label class="form-label">Uncovered Years (years without scheme membership)</label>
            <input v-model.number="form.late_joiner_uncovered_years" type="number" min="0" class="form-input" />
          </div>
          <div v-if="penaltyBand" class="rounded-md bg-orange-50 border border-orange-200 p-3 text-sm text-orange-800">
            Regulation 8 penalty: <strong>{{ penaltyBand }}%</strong> loading on monthly contribution.
          </div>
        </template>
      </div>

      <!-- Declared Conditions (hidden when exempt) -->
      <div v-if="!isExempt" class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Pre-existing Conditions</h3>
        <p class="text-xs text-gray-500">Declared conditions will be excluded for 12 months (PMB conditions remain covered throughout).</p>
        <div class="flex items-center space-x-3">
          <input id="conditions_declared" v-model="form.conditions_declared" type="checkbox" class="h-4 w-4 text-primary-600 rounded" />
          <label for="conditions_declared" class="text-sm text-gray-700">Member has declared pre-existing conditions</label>
        </div>
        <template v-if="form.conditions_declared">
          <!-- ICD-10 search -->
          <div>
            <label class="form-label">Search ICD-10 Code</label>
            <input
              v-model="icd10Search"
              @input="searchIcd10"
              type="text"
              class="form-input"
              placeholder="Type code or description..."
              autocomplete="off"
            />
            <div v-if="icd10Results.length" class="mt-1 border border-gray-200 rounded-lg shadow-sm max-h-40 overflow-y-auto bg-white z-10">
              <button
                v-for="code in icd10Results"
                :key="code.code"
                type="button"
                @click="addCondition(code)"
                class="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0"
              >
                <span class="font-mono font-medium text-gray-900">{{ code.code }}</span>
                <span class="ml-2 text-gray-600">{{ code.description }}</span>
                <span v-if="code.is_pmb" class="ml-2 text-xs font-medium text-purple-600">PMB</span>
              </button>
            </div>
          </div>
          <!-- Declared list -->
          <div v-if="form.declared_conditions_json?.length" class="space-y-2">
            <div
              v-for="(cond, idx) in form.declared_conditions_json"
              :key="idx"
              class="flex items-center justify-between rounded-md border border-gray-200 px-3 py-2 bg-gray-50"
            >
              <div class="text-sm">
                <span class="font-mono font-medium text-gray-900">{{ cond.icd10_code }}</span>
                <span class="ml-2 text-gray-600">{{ cond.condition_name }}</span>
              </div>
              <button type="button" @click="removeCondition(idx)" class="text-gray-400 hover:text-red-500 text-xs">remove</button>
            </div>
          </div>
        </template>
      </div>

      <!-- Error -->
      <div v-if="error" class="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">{{ error }}</div>

      <!-- Actions -->
      <div class="flex justify-end gap-3">
        <router-link to="/underwriting" class="btn-secondary">Cancel</router-link>
        <button type="submit" class="btn-primary" :disabled="submitting || !form.member_id || !form.join_reason">
          <span v-if="submitting">Processing...</span>
          <span v-else>Submit &amp; Auto-Underwrite</span>
        </button>
      </div>

    </form>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/utils/api'
import MemberSearchInput from '@/components/MemberSearchInput.vue'

const route = useRoute()
const prefillMemberId = route.query.member_id ? Number(route.query.member_id) : null

const memberSearchRef = ref(null)
const submitting = ref(false)
const error = ref('')
const result = ref(null)

const form = ref({
  member_id: prefillMemberId,
  join_reason: '',
  has_prior_cover: false,
  prior_cover_years: null,
  prior_cover_break_days: null,
  prior_cover_proof_type: '',
  prior_cover_schemes_json: null,
  is_late_joiner: false,
  late_joiner_uncovered_years: null,
  conditions_declared: false,
  declared_conditions_json: [],
})

const joinReasonOptions = [
  { value: 'new_entrant', label: 'New entrant to the workforce', hint: 'Joining a medical scheme for the first time' },
  { value: 'transfer', label: 'Transfer from another scheme', hint: 'Previously on a different medical scheme' },
  { value: 'dependant_becoming_principal', label: 'Dependant becoming principal member', hint: 'Previously covered as a dependant — generally exempt from new waiting periods' },
  { value: 'other', label: 'Other', hint: 'Any other reason (standard underwriting applies)' },
]

const isExempt = computed(() => form.value.join_reason === 'dependant_becoming_principal')

const breakWarning = computed(() =>
  form.value.has_prior_cover &&
  form.value.prior_cover_break_days != null &&
  form.value.prior_cover_break_days > 90
)

// Late-joiner penalty bands (mirrors backend LATE_JOINER_BANDS)
const penaltyBand = computed(() => {
  const yrs = form.value.late_joiner_uncovered_years
  if (!form.value.is_late_joiner || yrs == null) return null
  if (yrs >= 15) return 75
  if (yrs >= 10) return 50
  if (yrs >= 5) return 25
  if (yrs >= 1) return 5
  return null
})

// ICD-10 search
const icd10Search = ref('')
const icd10Results = ref([])
let icd10Timer = null

function searchIcd10() {
  clearTimeout(icd10Timer)
  if (icd10Search.value.length < 2) { icd10Results.value = []; return }
  icd10Timer = setTimeout(async () => {
    try {
      const r = await api.get('/reference/icd10', { params: { search: icd10Search.value, page_size: 8 } })
      icd10Results.value = r.data.items || []
    } catch {
      icd10Results.value = []
    }
  }, 300)
}

function addCondition(code) {
  if (!form.value.declared_conditions_json) form.value.declared_conditions_json = []
  if (form.value.declared_conditions_json.some(c => c.icd10_code === code.code)) return
  form.value.declared_conditions_json.push({ icd10_code: code.code, condition_name: code.description })
  icd10Search.value = ''
  icd10Results.value = []
}

function removeCondition(idx) {
  form.value.declared_conditions_json.splice(idx, 1)
}

async function submitQuestionnaire() {
  error.value = ''
  if (!form.value.member_id) { error.value = 'Please select a member.'; return }
  if (!form.value.join_reason) { error.value = 'Please select a reason for joining.'; return }

  submitting.value = true
  try {
    const payload = {
      member_id: form.value.member_id,
      join_reason: form.value.join_reason,
      has_prior_cover: form.value.has_prior_cover,
      prior_cover_years: form.value.prior_cover_years || null,
      prior_cover_break_days: form.value.prior_cover_break_days || null,
      prior_cover_proof_type: form.value.prior_cover_proof_type || null,
      is_late_joiner: form.value.is_late_joiner,
      late_joiner_uncovered_years: form.value.late_joiner_uncovered_years || null,
      conditions_declared: form.value.conditions_declared,
      declared_conditions_json: (form.value.conditions_declared && form.value.declared_conditions_json?.length)
        ? form.value.declared_conditions_json
        : null,
    }
    const r = await api.post('/underwriting/questionnaires', payload)
    result.value = r.data
  } catch (e) {
    error.value = e.response?.data?.detail || 'Submission failed. Please try again.'
  } finally {
    submitting.value = false
  }
}

function reset() {
  result.value = null
  error.value = ''
  form.value = {
    member_id: null,
    join_reason: '',
    has_prior_cover: false,
    prior_cover_years: null,
    prior_cover_break_days: null,
    prior_cover_proof_type: '',
    is_late_joiner: false,
    late_joiner_uncovered_years: null,
    conditions_declared: false,
    declared_conditions_json: [],
  }
  memberSearchRef.value?.clear()
}
</script>
