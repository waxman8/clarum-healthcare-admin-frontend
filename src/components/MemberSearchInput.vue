<template>
  <div>
    <label class="form-label">{{ label }} *</label>
    <input
      v-model="searchText"
      @input="onInput"
      type="text"
      class="form-input"
      :class="selectedMember ? 'border-green-500' : ''"
      placeholder="Search by name, membership number or ID..."
      autocomplete="off"
    />
    <!-- Search results dropdown -->
    <div
      v-if="results.length && !selectedMember"
      class="mt-1 border border-gray-200 rounded-lg shadow-sm max-h-40 overflow-y-auto bg-white z-10"
    >
      <button
        v-for="m in results"
        :key="m.id"
        type="button"
        @click="pick(m)"
        class="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0"
      >
        <span class="font-medium text-gray-900">{{ m.first_name }} {{ m.surname }}</span>
        <span class="ml-2 text-gray-500 text-xs font-mono">{{ m.membership_number }}</span>
        <span :class="['ml-2 text-xs', m.status === 'active' ? 'text-green-600' : 'text-red-500']">{{ m.status }}</span>
      </button>
    </div>
    <!-- Selected member badge -->
    <div v-if="selectedMember" class="mt-1 flex items-center gap-2 text-sm">
      <span class="text-green-700 font-medium">{{ selectedMember.first_name }} {{ selectedMember.surname }}</span>
      <span class="text-gray-500 font-mono text-xs">{{ selectedMember.membership_number }}</span>
      <button type="button" @click="clear" class="text-gray-400 hover:text-red-500 text-xs">clear</button>
    </div>

    <!-- Beneficiary selector — shown when a member is selected and showDependantSelector is true -->
    <div v-if="showDependantSelector && selectedMember" class="mt-3">
      <label class="form-label">Beneficiary *</label>
      <div v-if="loadingDependants" class="text-xs text-gray-400 mt-1">Loading beneficiaries...</div>
      <select
        v-else
        v-model="selectedDependantId"
        class="form-input"
        @change="emitDependant"
      >
        <option :value="null">
          {{ selectedMember.first_name }} {{ selectedMember.surname }} (Principal Member)
        </option>
        <option
          v-for="dep in dependants"
          :key="dep.id"
          :value="dep.id"
        >
          {{ dep.first_name }} {{ dep.surname }}
          ({{ dep.dependant_relationship?.replace(/_/g, ' ') }} · {{ dep.dependant_code }})
        </option>
      </select>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '@/utils/api'

const props = defineProps({
  label: { type: String, default: 'Member' },
  showDependantSelector: { type: Boolean, default: false },
  prefillMemberId: { type: Number, default: null },
})

const emit = defineEmits(['update:memberId', 'update:dependantId', 'memberSelected'])

const searchText = ref('')
const results = ref([])
const selectedMember = ref(null)
const dependants = ref([])
const loadingDependants = ref(false)
const selectedDependantId = ref(null)
let searchTimer = null

function onInput() {
  if (selectedMember.value) return
  clearTimeout(searchTimer)
  if (searchText.value.length < 2) { results.value = []; return }
  searchTimer = setTimeout(async () => {
    try {
      const r = await api.get('/members', { params: { search: searchText.value, page_size: 8 } })
      results.value = r.data.items || []
    } catch {
      results.value = []
    }
  }, 300)
}

async function pick(m) {
  selectedMember.value = m
  searchText.value = `${m.first_name} ${m.surname}`
  results.value = []
  selectedDependantId.value = null
  emit('update:memberId', m.id)
  emit('update:dependantId', null)
  emit('memberSelected', m)

  if (props.showDependantSelector) {
    loadingDependants.value = true
    try {
      const r = await api.get(`/members/${m.id}/dependants`)
      dependants.value = r.data || []
    } catch {
      dependants.value = []
    } finally {
      loadingDependants.value = false
    }
  }
}

function clear() {
  selectedMember.value = null
  searchText.value = ''
  results.value = []
  dependants.value = []
  selectedDependantId.value = null
  emit('update:memberId', null)
  emit('update:dependantId', null)
  emit('memberSelected', null)
}

function emitDependant() {
  emit('update:dependantId', selectedDependantId.value)
}

onMounted(async () => {
  if (props.prefillMemberId) {
    try {
      const r = await api.get(`/members/${props.prefillMemberId}`)
      await pick(r.data)
    } catch { /* ignore */ }
  }
})

// Expose clear for parent use after form submit
defineExpose({ clear })
</script>
