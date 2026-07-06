<template>
  <div class="space-y-6 max-w-3xl">
    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/underwriting" class="hover:text-primary-600">Underwriting</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="text-gray-900 font-medium">New Decision</span>
    </nav>

    <form @submit.prevent="submitDecision" class="space-y-6">

      <!-- Member -->
      <div class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Member</h3>
        <MemberSearchInput
          ref="memberSearchRef"
          :show-dependant-selector="false"
          :prefill-member-id="prefillMemberId"
          @update:member-id="form.member_id = $event"
        />
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="form-label">Decision Date *</label>
            <input v-model="form.decision_date" type="date" required class="form-input" />
          </div>
          <div>
            <label class="form-label">Effective Date *</label>
            <input v-model="form.effective_date" type="date" required class="form-input" @change="runPreview" />
          </div>
        </div>
        <div>
          <label class="form-label">Decision *</label>
          <select v-model="form.decision" required class="form-input">
            <option value="">Select outcome...</option>
            <option value="approved">Approved</option>
            <option value="conditionally_approved">Conditionally Approved</option>
            <option value="referred">Referred</option>
            <option value="denied">Denied</option>
          </select>
        </div>
      </div>

      <!-- Prior Cover -->
      <div class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Prior Cover</h3>
        <div class="flex items-center space-x-3">
          <input id="has_prior_cover" v-model="form.has_prior_cover" type="checkbox" class="h-4 w-4 text-primary-600 rounded" @change="runPreview" />
          <label for="has_prior_cover" class="text-sm text-gray-700">Member has prior medical scheme cover with proof</label>
        </div>
        <div v-if="form.has_prior_cover" class="space-y-4">
          <div class="grid grid-cols-3 gap-4">
            <div>
              <label class="form-label">Proof Type</label>
              <select v-model="form.prior_cover_proof_type" class="form-input">
                <option value="">Select...</option>
                <option value="certificate">Membership Certificate</option>
                <option value="affidavit">Affidavit</option>
                <option value="payslip">Payslip Deduction</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label class="form-label">Total Years</label>
              <input v-model.number="form.prior_cover_years" type="number" step="0.5" min="0" class="form-input" @change="runPreview" />
            </div>
            <div>
              <label class="form-label">Break (days)</label>
              <input v-model.number="form.prior_cover_break_days" type="number" min="0" class="form-input" placeholder="0" @change="runPreview" />
            </div>
          </div>

          <!-- Prior scheme history -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="form-label mb-0">Previous Schemes</label>
              <button type="button" @click="addPriorScheme" class="text-xs text-primary-600 hover:text-primary-800">+ Add Scheme</button>
            </div>
            <div v-for="(s, i) in priorSchemes" :key="i" class="grid grid-cols-3 gap-2 mb-2 items-end">
              <input v-model="s.name" type="text" placeholder="Scheme name" class="form-input text-sm" />
              <input v-model.number="s.years" type="number" step="0.5" min="0" placeholder="Years" class="form-input text-sm" />
              <div class="flex gap-2">
                <input v-model.number="s.gap_days" type="number" min="0" placeholder="Gap days" class="form-input text-sm flex-1" />
                <button type="button" @click="removePriorScheme(i)" class="text-gray-400 hover:text-red-500 text-xs px-1">✕</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Late Joiner -->
      <div class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Late-Joiner Status</h3>
        <div class="flex items-center space-x-3">
          <input id="is_late_joiner" v-model="form.is_late_joiner" type="checkbox" class="h-4 w-4 text-primary-600 rounded" @change="runPreview" />
          <label for="is_late_joiner" class="text-sm text-gray-700">Member is a late joiner (no cover after age 35)</label>
        </div>
        <div v-if="form.is_late_joiner" class="grid grid-cols-2 gap-4">
          <div>
            <label class="form-label">Uncovered Years</label>
            <input v-model.number="form.late_joiner_uncovered_years" type="number" min="0" class="form-input" @change="runPreview" />
          </div>
          <div>
            <label class="form-label">Penalty Band</label>
            <div class="mt-2 text-sm">
              <span v-if="preview" class="font-bold text-orange-600 text-lg">{{ preview.late_joiner_penalty_pct }}%</span>
              <span v-else class="text-gray-400">—</span>
              <p class="text-xs text-gray-500 mt-0.5">Auto-computed (MSA Reg 8)</p>
            </div>
          </div>
        </div>
        <div v-if="form.is_late_joiner && form.late_joiner_penalty_pct > 0" class="flex items-center space-x-3 mt-2">
          <input id="override_penalty" v-model="overridePenalty" type="checkbox" class="h-4 w-4 text-orange-500 rounded" />
          <label for="override_penalty" class="text-sm text-gray-700">Override penalty band (requires reason)</label>
        </div>
        <div v-if="overridePenalty" class="grid grid-cols-2 gap-4">
          <div>
            <label class="form-label">Override Penalty %</label>
            <select v-model.number="form.late_joiner_penalty_pct" class="form-input">
              <option :value="0">0%</option>
              <option :value="5">5%</option>
              <option :value="25">25%</option>
              <option :value="50">50%</option>
              <option :value="75">75%</option>
            </select>
          </div>
          <div>
            <label class="form-label">Override Reason *</label>
            <input v-model="form.override_reason" type="text" required class="form-input" placeholder="Reason for override..." />
          </div>
        </div>
      </div>

      <!-- Computed Outputs -->
      <div v-if="preview" class="card p-6 bg-primary-50 border border-primary-100">
        <h3 class="text-sm font-semibold text-primary-700 mb-4 uppercase tracking-wider">Computed Outcomes</h3>
        <div class="grid grid-cols-3 gap-6">
          <div>
            <p class="text-xs text-primary-600">General WP</p>
            <p class="text-sm font-bold text-primary-900">
              <span v-if="preview.general_wp_months === 0">Waived</span>
              <span v-else>{{ preview.general_wp_months }} months</span>
            </p>
          </div>
          <div>
            <p class="text-xs text-primary-600">WP End Date</p>
            <p class="text-sm font-bold text-primary-900">{{ preview.general_wp_end_date ? formatDate(preview.general_wp_end_date) : '—' }}</p>
          </div>
          <div>
            <p class="text-xs text-primary-600">Late-Joiner Penalty</p>
            <p class="text-sm font-bold" :class="preview.late_joiner_penalty_pct > 0 ? 'text-orange-700' : 'text-primary-900'">
              {{ preview.late_joiner_penalty_pct }}%
            </p>
          </div>
        </div>
      </div>

      <!-- Condition Exclusions -->
      <div class="card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Condition Exclusions</h3>
          <button type="button" @click="addExclusion" class="text-xs text-primary-600 hover:text-primary-800">+ Add Exclusion</button>
        </div>
        <p class="text-xs text-gray-500">Add pre-existing condition exclusions (12-month waiting period per condition). PMB conditions will be flagged — they cannot be withheld but must be recorded.</p>
        <div v-if="!form.condition_exclusions.length" class="text-sm text-gray-400">No condition exclusions</div>
        <div v-for="(excl, i) in form.condition_exclusions" :key="i" class="border border-gray-200 rounded-lg p-4 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-gray-600 uppercase">Exclusion {{ i + 1 }}</span>
            <button type="button" @click="removeExclusion(i)" class="text-gray-400 hover:text-red-500 text-xs">Remove</button>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="form-label">ICD-10 Code *</label>
              <div class="relative">
                <input
                  v-model="excl.icd10_search"
                  @input="searchIcd10(i)"
                  type="text"
                  :placeholder="excl.icd10_code || 'Search ICD-10...'"
                  :class="['form-input', excl.icd10_code ? 'border-green-500' : '']"
                  autocomplete="off"
                />
                <div v-if="excl.icd10_results?.length && !excl.icd10_code" class="absolute z-10 mt-1 w-full border border-gray-200 rounded-lg shadow-sm bg-white max-h-40 overflow-y-auto">
                  <button
                    v-for="r in excl.icd10_results"
                    :key="r.id"
                    type="button"
                    @click="pickIcd10(i, r)"
                    class="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0"
                  >
                    <span class="font-mono font-medium text-gray-900">{{ r.code }}</span>
                    <span class="ml-2 text-gray-600 text-xs">{{ r.description }}</span>
                    <span v-if="r.is_pmb" class="ml-1 text-xs text-blue-600 font-semibold">PMB</span>
                  </button>
                </div>
              </div>
              <div v-if="excl.is_pmb" class="mt-1 text-xs text-blue-600 font-medium">PMB condition — exclusion recorded for audit; cover cannot be withheld</div>
            </div>
            <div>
              <label class="form-label">Condition Name</label>
              <input v-model="excl.condition_name" type="text" class="form-input" />
            </div>
            <div>
              <label class="form-label">Exclusion Start *</label>
              <input v-model="excl.exclusion_start_date" type="date" required class="form-input" />
            </div>
            <div>
              <label class="form-label">Exclusion End *</label>
              <input v-model="excl.exclusion_end_date" type="date" required class="form-input" />
            </div>
          </div>
        </div>
      </div>

      <!-- Contributions -->
      <div class="card p-6 space-y-4">
        <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Contributions (at enrollment)</h3>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="form-label">Base Monthly (cents)</label>
            <input v-model.number="form.base_monthly_contribution" type="number" min="0" class="form-input" @change="runPreview" />
          </div>
          <div>
            <label class="form-label">Total Monthly (after penalty)</label>
            <p class="mt-2 text-sm font-bold text-gray-900">
              <span v-if="preview?.total_monthly_contribution">{{ formatCents(preview.total_monthly_contribution) }}</span>
              <span v-else-if="form.base_monthly_contribution">{{ formatCents(form.base_monthly_contribution) }}</span>
              <span v-else class="text-gray-400">—</span>
            </p>
          </div>
        </div>
      </div>

      <!-- Notes -->
      <div class="card p-6">
        <label class="form-label">Notes</label>
        <textarea v-model="form.notes" rows="3" class="form-input" placeholder="Additional notes for this decision..."></textarea>
      </div>

      <!-- Submit -->
      <div v-if="submitError" class="text-sm text-red-600">{{ submitError }}</div>
      <div class="flex justify-end space-x-3">
        <router-link to="/underwriting" class="btn-secondary">Cancel</router-link>
        <button type="submit" :disabled="submitting" class="btn-primary">
          {{ submitting ? 'Saving...' : 'Create Decision' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import api, { formatDate, formatCents } from '@/utils/api'
import MemberSearchInput from '@/components/MemberSearchInput.vue'

const router = useRouter()
const route = useRoute()
const memberSearchRef = ref(null)

const prefillMemberId = computed(() => route.query.member_id ? Number(route.query.member_id) : null)

const form = ref({
  member_id: null,
  decision_date: new Date().toISOString().slice(0, 10),
  effective_date: new Date().toISOString().slice(0, 10),
  decision: '',
  has_prior_cover: false,
  prior_cover_proof_type: '',
  prior_cover_years: null,
  prior_cover_break_days: null,
  prior_cover_schemes_json: [],
  is_late_joiner: false,
  late_joiner_uncovered_years: null,
  late_joiner_penalty_pct: 0,
  base_monthly_contribution: null,
  total_monthly_contribution: null,
  notes: '',
  override_reason: '',
  condition_exclusions: [],
})

const priorSchemes = ref([])
const overridePenalty = ref(false)
const preview = ref(null)
const submitting = ref(false)
const submitError = ref('')

let icd10Timers = {}

function addPriorScheme() {
  priorSchemes.value.push({ name: '', years: null, gap_days: null })
}

function removePriorScheme(i) {
  priorSchemes.value.splice(i, 1)
}

function addExclusion() {
  form.value.condition_exclusions.push({
    icd10_code: '',
    icd10_search: '',
    icd10_results: [],
    condition_name: '',
    is_pmb: false,
    exclusion_start_date: form.value.effective_date || '',
    exclusion_end_date: '',
  })
}

function removeExclusion(i) {
  form.value.condition_exclusions.splice(i, 1)
}

function searchIcd10(idx) {
  const excl = form.value.condition_exclusions[idx]
  excl.icd10_code = ''
  clearTimeout(icd10Timers[idx])
  if (!excl.icd10_search || excl.icd10_search.length < 2) { excl.icd10_results = []; return }
  icd10Timers[idx] = setTimeout(async () => {
    try {
      const r = await api.get('/reference/icd10', { params: { search: excl.icd10_search, page_size: 8 } })
      excl.icd10_results = r.data.items || []
    } catch { excl.icd10_results = [] }
  }, 300)
}

function pickIcd10(idx, item) {
  const excl = form.value.condition_exclusions[idx]
  excl.icd10_code = item.code
  excl.condition_name = excl.condition_name || item.description || ''
  excl.is_pmb = item.is_pmb || false
  excl.icd10_search = item.code
  excl.icd10_results = []
  // Auto-set exclusion end = start + 12 months
  if (excl.exclusion_start_date) {
    const start = new Date(excl.exclusion_start_date)
    start.setFullYear(start.getFullYear() + 1)
    excl.exclusion_end_date = start.toISOString().slice(0, 10)
  }
}

let previewTimer = null
async function runPreview() {
  if (!form.value.effective_date) return
  clearTimeout(previewTimer)
  previewTimer = setTimeout(async () => {
    try {
      const r = await api.post('/underwriting/decisions/preview', {
        effective_date: form.value.effective_date,
        has_prior_cover: form.value.has_prior_cover,
        prior_cover_break_days: form.value.prior_cover_break_days,
        is_late_joiner: form.value.is_late_joiner,
        late_joiner_uncovered_years: form.value.late_joiner_uncovered_years,
        base_monthly_contribution: form.value.base_monthly_contribution,
      })
      preview.value = r.data
      if (!overridePenalty.value) {
        form.value.late_joiner_penalty_pct = r.data.late_joiner_penalty_pct
      }
      form.value.general_wp_months = r.data.general_wp_months
      form.value.general_wp_end_date = r.data.general_wp_end_date
      if (r.data.total_monthly_contribution) {
        form.value.total_monthly_contribution = r.data.total_monthly_contribution
      }
    } catch (e) {
      console.error(e)
    }
  }, 400)
}

async function submitDecision() {
  submitError.value = ''
  if (!form.value.member_id) { submitError.value = 'Please select a member'; return }
  if (!form.value.decision) { submitError.value = 'Please select a decision outcome'; return }

  submitting.value = true
  try {
    const payload = {
      ...form.value,
      prior_cover_schemes_json: priorSchemes.value.filter(s => s.name).length
        ? priorSchemes.value.filter(s => s.name)
        : null,
      condition_exclusions: form.value.condition_exclusions.map(({ icd10_search, icd10_results, ...rest }) => rest),
      override_reason: form.value.override_reason || null,
      notes: form.value.notes || null,
    }
    const r = await api.post('/underwriting/decisions', payload)
    router.push(`/underwriting/${r.data.id}`)
  } catch (e) {
    submitError.value = e.response?.data?.detail || 'Failed to create decision'
  } finally {
    submitting.value = false
  }
}
</script>
