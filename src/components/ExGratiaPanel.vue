<template>
  <div v-if="data && (eligible || data.items.length)" class="card p-6 space-y-4" data-testid="ex-gratia-panel">
    <div class="flex items-center justify-between">
      <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Ex-gratia payment</h3>
      <span v-if="data.approved_cents" class="text-sm font-semibold text-green-700" data-testid="ex-gratia-approved">
        Approved: {{ formatCents(data.approved_cents) }}
      </span>
    </div>

    <!-- Review panel -->
    <div v-if="pending" class="rounded-lg border border-yellow-200 bg-yellow-50 p-4 space-y-2" data-testid="ex-gratia-review">
      <p class="text-sm font-semibold text-gray-900">Proposed: {{ formatCents(pending.amount_cents) }}</p>
      <p class="text-sm text-gray-700">{{ pending.reason }}</p>
      <p class="text-xs text-gray-500">Proposed on {{ formatDate(pending.proposed_at) }} · Scheme cap {{ formatCents(data.cap_cents) }}</p>
      <p v-if="aboveCap" class="text-xs text-red-700">This exceeds the scheme cap and needs super admin approval.</p>
      <p v-if="!canApprove" class="text-xs text-gray-600">Awaiting review by a scheme admin.</p>
      <div v-else class="flex justify-end gap-2">
        <button type="button" @click="openModal('reject')" class="btn-danger text-sm">Reject proposal</button>
        <button type="button" @click="openModal('approve')" :disabled="isOwn || (aboveCap && role !== 'super_admin')" class="btn-success text-sm disabled:opacity-50">Approve proposal</button>
      </div>
      <p v-if="canApprove && isOwn" class="text-xs text-gray-600 text-right">You cannot approve your own proposal.</p>
    </div>

    <!-- Proposal panel -->
    <form v-else-if="canPropose && eligible" @submit.prevent="propose" class="space-y-3" data-testid="ex-gratia-propose">
      <div>
        <label class="form-label" for="ex-gratia-amount">Amount (R) *</label>
        <input id="ex-gratia-amount" v-model="amount" type="number" min="0.01" step="0.01" required class="form-input border p-2" />
        <p class="text-xs text-gray-500 mt-1">Scheme cap {{ formatCents(data.cap_cents) }} per claim. Above that needs super admin approval.</p>
      </div>
      <div>
        <label class="form-label" for="ex-gratia-reason">Reason *</label>
        <textarea id="ex-gratia-reason" v-model="reason" rows="2" maxlength="500" required class="form-input border p-2"></textarea>
      </div>
      <p v-if="error && !modal" class="text-sm text-red-600">{{ error }}</p>
      <div class="flex justify-end">
        <button type="submit" :disabled="saving || !reason.trim()" class="btn-primary text-sm">{{ saving ? 'Submitting...' : 'Propose ex-gratia' }}</button>
      </div>
    </form>

    <ul v-if="decided.length" class="space-y-2 text-sm">
      <li v-for="item in decided" :key="item.id" class="text-gray-700">
        <span class="font-medium">{{ formatCents(item.amount_cents) }}</span>
        <span class="text-gray-500"> · {{ item.status }} · {{ formatDate(item.status_changed_at) }}</span>
        <p class="text-xs text-gray-600">{{ item.reason }}</p>
        <p v-if="item.status === 'REJECTED'" class="text-xs text-red-600">Rejected: {{ item.status_reason }}</p>
      </li>
    </ul>

    <div v-if="modal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 !mt-0">
      <form @submit.prevent="decide" class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4" data-testid="ex-gratia-modal">
        <template v-if="modal === 'approve'">
          <h3 class="text-lg font-semibold text-gray-900">Approve ex-gratia payment</h3>
          <p class="text-sm text-gray-600">This adds {{ formatCents(pending.amount_cents) }} to the claim and cannot be undone.</p>
          <div>
            <label class="form-label" for="ex-gratia-confirm">Type APPROVE to confirm</label>
            <input id="ex-gratia-confirm" v-model="confirmText" autocomplete="off" class="form-input border p-2" />
          </div>
        </template>
        <template v-else>
          <h3 class="text-lg font-semibold text-gray-900">Reject ex-gratia proposal</h3>
          <div>
            <label class="form-label" for="ex-gratia-reject">Rejection reason *</label>
            <textarea id="ex-gratia-reject" v-model="confirmText" rows="3" maxlength="500" required class="form-input border p-2"></textarea>
          </div>
        </template>
        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
        <div class="flex justify-end gap-3">
          <button type="button" @click="modal = null" class="btn-secondary">Cancel</button>
          <button type="submit" :disabled="saving || !canDecide" :class="modal === 'approve' ? 'btn-success' : 'btn-danger'" class="disabled:opacity-50">
            {{ saving ? 'Saving...' : modal === 'approve' ? 'Confirm approval' : 'Confirm rejection' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import api, { formatCents, formatDate } from '@/utils/api'

const props = defineProps({
  claimId: { type: Number, required: true },
  claimStatus: { type: String, required: true },
})
const emit = defineEmits(['changed'])

const authStore = useAuthStore()
const data = ref(null)
const amount = ref('')
const reason = ref('')
const saving = ref(false)
const error = ref('')
const modal = ref(null)
const confirmText = ref('')

const role = computed(() => authStore.user?.role)
const canPropose = computed(() => ['claims_processor', 'super_admin'].includes(role.value))
const canApprove = computed(() => ['scheme_admin', 'super_admin'].includes(role.value))
const eligible = computed(() => ['rejected', 'partial', 'hold'].includes(props.claimStatus))
const pending = computed(() => data.value?.items.find((i) => i.status === 'PROPOSED') || null)
const decided = computed(() => data.value?.items.filter((i) => i.status !== 'PROPOSED') || [])
const isOwn = computed(() => pending.value?.proposed_by_user_id === authStore.user?.id)
const aboveCap = computed(() => !!pending.value && data.value.approved_cents + pending.value.amount_cents > data.value.cap_cents)
const canDecide = computed(() => modal.value === 'approve' ? confirmText.value === 'APPROVE' : !!confirmText.value.trim())

function errorText(e, fallback) {
  const detail = e.response?.data?.detail
  return typeof detail === 'string' ? detail : fallback
}

async function load() {
  if (!canPropose.value && !canApprove.value) return
  try {
    const r = await api.get(`/claims/${props.claimId}/ex-gratia`)
    data.value = r.data
  } catch (e) {
    console.error(e)
  }
}

async function propose() {
  saving.value = true
  error.value = ''
  try {
    await api.post(`/claims/${props.claimId}/ex-gratia/propose`, {
      amount_cents: Math.round(Number(amount.value) * 100),
      reason: reason.value.trim(),
    })
    amount.value = ''
    reason.value = ''
    await load()
  } catch (e) {
    error.value = errorText(e, 'Failed to propose ex-gratia payment')
  } finally {
    saving.value = false
  }
}

function openModal(kind) {
  confirmText.value = ''
  error.value = ''
  modal.value = kind
}

async function decide() {
  saving.value = true
  error.value = ''
  try {
    const id = pending.value.id
    if (modal.value === 'approve') await api.post(`/ex-gratia/${id}/approve`)
    else await api.post(`/ex-gratia/${id}/reject`, { reason: confirmText.value.trim() })
    modal.value = null
    await load()
    emit('changed')
  } catch (e) {
    error.value = errorText(e, 'Failed to update ex-gratia proposal')
  } finally {
    saving.value = false
  }
}

watch(() => [props.claimId, props.claimStatus], load, { immediate: true })
</script>
