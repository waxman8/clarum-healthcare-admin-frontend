<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
  <div v-else-if="!dispute" class="text-center py-16 text-gray-500">Dispute not found.</div>
  <div v-else class="space-y-5">
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/disputes" class="hover:text-primary-600">Disputes</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <span class="text-gray-900 font-medium">{{ dispute.dispute_number || `Dispute #${dispute.id}` }}</span>
    </nav>

    <div class="card p-6">
      <div class="flex items-start justify-between gap-4">
        <div>
          <div class="flex items-center gap-3">
            <h2 class="text-xl font-bold text-gray-900">{{ dispute.dispute_number || `Dispute #${dispute.id}` }}</h2>
            <span :class="statusClass(dispute._statusNorm)">{{ humanize(dispute._statusNorm) }}</span>
          </div>
          <p class="text-sm text-gray-500 mt-1">
            Logged: {{ formatDate(dispute.created_at) }} · Last status change: {{ formatDate(dispute.status_changed_at) }}
          </p>
        </div>
        <div class="text-right">
          <p class="text-xs text-gray-500 uppercase">SLA Deadline</p>
          <p class="text-sm font-medium text-gray-800">{{ formatDate(dispute._deadline) }}</p>
          <p :class="slaClass(dispute._deadline)">{{ slaCountdown(dispute._deadline) }}</p>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div class="lg:col-span-2 space-y-5">
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Dispute Details</h3>
          <dl class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <dt class="text-gray-500">Member</dt>
              <dd class="text-gray-900 font-medium">
                <span v-if="dispute.member">{{ dispute.member.first_name }} {{ dispute.member.surname }}</span>
                <span v-else>Member #{{ dispute.member_id || '-' }}</span>
              </dd>
            </div>
            <div>
              <dt class="text-gray-500">Type</dt>
              <dd class="text-gray-900 font-medium">{{ humanize(dispute.dispute_type) }}</dd>
            </div>
            <div class="md:col-span-2">
              <dt class="text-gray-500">Description</dt>
              <dd class="text-gray-900">{{ dispute.description || '-' }}</dd>
            </div>
          </dl>
        </div>

        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">Comments</h3>
          <div v-if="commentsUnsupported" class="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-3">
            Comments endpoint is not available on this backend version.
          </div>
          <div class="space-y-3 mb-4">
            <div v-if="!comments.length" class="text-sm text-gray-400">No comments yet.</div>
            <div v-for="comment in comments" :key="comment.id" class="p-3 rounded-lg bg-gray-50 border border-gray-200">
              <p class="text-sm text-gray-800 whitespace-pre-wrap">{{ comment.comment || comment.body || '-' }}</p>
              <p class="text-xs text-gray-500 mt-2">
                {{ comment.author_name || comment.created_by_name || 'System' }} · {{ formatDate(comment.created_at) }}
              </p>
            </div>
          </div>
          <div v-if="!commentsUnsupported" class="space-y-2">
            <textarea
              v-model="newComment"
              class="form-input w-full"
              rows="3"
              placeholder="Add an append-only comment..."
            ></textarea>
            <div v-if="commentError" class="text-sm text-red-600">{{ commentError }}</div>
            <div class="flex justify-end">
              <button @click="submitComment" :disabled="commentSubmitting" class="btn-primary">
                {{ commentSubmitting ? 'Adding...' : 'Add Comment' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="space-y-5">
        <div class="card p-6">
          <h3 class="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">State Workflow</h3>
          <div class="space-y-3">
            <p class="text-sm text-gray-600">Current: <span class="font-medium text-gray-900">{{ humanize(dispute._statusNorm) }}</span></p>
            <div v-if="dispute._statusNorm === 'NEW'">
              <button @click="transitionTo('INVESTIGATING')" :disabled="transitionLoading" class="btn-primary w-full justify-center">
                Move to Investigating
              </button>
            </div>
            <div v-else-if="dispute._statusNorm === 'INVESTIGATING'" class="space-y-3">
              <div>
                <label class="form-label">Resolution Text (required for Resolved)</label>
                <textarea v-model="resolutionText" class="form-input w-full" rows="3"></textarea>
              </div>
              <div>
                <label class="form-label">Rejection Reason (required for Rejected)</label>
                <textarea v-model="rejectionReason" class="form-input w-full" rows="3"></textarea>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button @click="transitionTo('RESOLVED')" :disabled="transitionLoading" class="btn-primary justify-center">
                  Mark Resolved
                </button>
                <button @click="transitionTo('REJECTED')" :disabled="transitionLoading" class="btn-secondary justify-center">
                  Mark Rejected
                </button>
              </div>
            </div>
            <p v-else class="text-sm text-gray-500">No further transitions available.</p>
            <div v-if="transitionError" class="text-sm text-red-600">{{ transitionError }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api, { formatDate } from '@/utils/api'

const route = useRoute()
const loading = ref(true)
const dispute = ref(null)
const comments = ref([])
const commentsUnsupported = ref(false)

const transitionLoading = ref(false)
const transitionError = ref('')
const resolutionText = ref('')
const rejectionReason = ref('')

const newComment = ref('')
const commentSubmitting = ref(false)
const commentError = ref('')

function humanize(value) {
  if (!value) return '-'
  return String(value).replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase())
}

function normalizeStatus(status) {
  const raw = String(status || '').trim().toUpperCase()
  const legacyToCurrent = {
    OPEN: 'NEW',
    UNDER_REVIEW: 'INVESTIGATING',
    UPHELD: 'RESOLVED',
    DISMISSED: 'REJECTED',
    ESCALATED_TO_CMS: 'REJECTED',
  }
  return legacyToCurrent[raw] || raw
}

function withCompatibility(payload) {
  const normalized = normalizeStatus(payload.status)
  const deadline = payload.sla_deadline || payload.admin_deadline || null
  return { ...payload, _statusNorm: normalized, _deadline: deadline }
}

function toLegacyStatus(targetStatus) {
  const currentToLegacy = {
    NEW: 'OPEN',
    INVESTIGATING: 'UNDER_REVIEW',
    RESOLVED: 'UPHELD',
    REJECTED: 'DISMISSED',
  }
  return currentToLegacy[targetStatus] || targetStatus
}

function statusClass(status) {
  const classes = {
    NEW: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800',
    INVESTIGATING: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800',
    RESOLVED: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800',
    REJECTED: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800',
  }
  return classes[status] || 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700'
}

function daysUntil(isoDate) {
  if (!isoDate) return null
  const now = new Date()
  const deadline = new Date(isoDate)
  return Math.floor((deadline - now) / (1000 * 60 * 60 * 24))
}

function slaCountdown(isoDate) {
  const days = daysUntil(isoDate)
  if (days === null) return '-'
  if (days < 0) return `${Math.abs(days)}d overdue`
  return `${days}d left`
}

function slaClass(isoDate) {
  const days = daysUntil(isoDate)
  if (days === null) return 'text-xs text-gray-500 mt-1'
  if (days < 0) return 'text-xs font-semibold text-red-700 mt-1'
  if (days <= 5) return 'text-xs font-medium text-orange-600 mt-1'
  return 'text-xs text-gray-700 mt-1'
}

async function loadDispute() {
  const response = await api.get(`/disputes/${route.params.id}`)
  dispute.value = withCompatibility(response.data || {})
}

async function loadComments() {
  commentsUnsupported.value = false
  try {
    const response = await api.get(`/disputes/${route.params.id}/comments`)
    comments.value = response.data.items || response.data || []
  } catch (error) {
    const status = error?.response?.status
    if (status === 404 || status === 405) {
      commentsUnsupported.value = true
      comments.value = []
      return
    }
    throw error
  }
}

async function loadAll() {
  loading.value = true
  try {
    await Promise.all([loadDispute(), loadComments()])
  } catch {
    dispute.value = null
    comments.value = []
  } finally {
    loading.value = false
  }
}

async function transitionTo(targetStatus) {
  transitionError.value = ''

  const payload = { to_status: targetStatus }
  if (targetStatus === 'RESOLVED') {
    if (!resolutionText.value.trim()) {
      transitionError.value = 'Resolution text is required to resolve a dispute.'
      return
    }
    payload.resolution = resolutionText.value.trim()
  }

  if (targetStatus === 'REJECTED') {
    if (!rejectionReason.value.trim()) {
      transitionError.value = 'Rejection reason is required to reject a dispute.'
      return
    }
    payload.reason = rejectionReason.value.trim()
  }

  transitionLoading.value = true
  try {
    try {
      await api.post(`/disputes/${route.params.id}/transition`, payload)
    } catch (error) {
      const status = error?.response?.status
      if (status !== 404 && status !== 405) {
        throw error
      }

      const legacyPayload = {
        status: toLegacyStatus(targetStatus),
      }
      if (targetStatus === 'RESOLVED') {
        legacyPayload.resolution = payload.resolution
      }
      if (targetStatus === 'REJECTED') {
        legacyPayload.rejection_reason = payload.reason
      }
      await api.patch(`/disputes/${route.params.id}`, legacyPayload)
    }
    resolutionText.value = ''
    rejectionReason.value = ''
    await loadAll()
  } catch (error) {
    transitionError.value = error.response?.data?.detail || 'Transition failed'
  } finally {
    transitionLoading.value = false
  }
}

async function submitComment() {
  commentError.value = ''
  const body = newComment.value.trim()
  if (!body) {
    commentError.value = 'Comment is required.'
    return
  }

  commentSubmitting.value = true
  try {
    await api.post(`/disputes/${route.params.id}/comments`, { comment: body })
    newComment.value = ''
    await loadComments()
  } catch (error) {
    if (error?.response?.status === 404 || error?.response?.status === 405) {
      commentsUnsupported.value = true
      commentError.value = 'Comments endpoint is not available on this backend version.'
      return
    }
    commentError.value = error.response?.data?.detail || 'Failed to add comment'
  } finally {
    commentSubmitting.value = false
  }
}

onMounted(loadAll)
</script>
