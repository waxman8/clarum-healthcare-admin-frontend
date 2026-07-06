<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
  <div v-else-if="!provider" class="text-center py-16 text-gray-500">Provider not found.</div>
  <div v-else class="space-y-5">

    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/providers" class="hover:text-primary-600">Providers</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="text-gray-900 font-medium">{{ provider.trading_name }}</span>
    </nav>

    <!-- Header Card -->
    <div class="card p-6">
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-4">
          <div class="h-14 w-14 rounded-xl flex items-center justify-center text-lg font-bold"
            :class="categoryColor(provider.provider_category)">
            {{ categoryInitial(provider.provider_category) }}
          </div>
          <div>
            <h2 class="text-xl font-bold text-gray-900">{{ provider.trading_name }}</h2>
            <p v-if="provider.registered_name && provider.registered_name !== provider.trading_name"
               class="text-sm text-gray-400">{{ provider.registered_name }}</p>
            <p class="text-sm font-mono text-gray-500 mt-0.5">{{ provider.practice_number }}</p>
            <div class="flex items-center flex-wrap gap-2 mt-2">
              <span v-if="provider.is_blacklisted" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Blacklisted</span>
              <span v-else-if="!provider.is_active" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-600">Inactive</span>
              <span v-else class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Active</span>
              <span v-if="provider.contracted" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">Contracted</span>
              <span v-if="provider.dispensing_license" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Dispensing License</span>
              <span v-if="provider.discipline_code" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 font-mono">{{ provider.discipline_code }}</span>
            </div>
          </div>
        </div>
        <!-- Actions -->
        <div class="flex space-x-2">
          <button v-if="!editMode" @click="startEdit" class="btn-secondary text-sm">Edit</button>
          <button v-if="editMode" @click="saveEdit" :disabled="saving" class="btn-primary text-sm">{{ saving ? 'Saving...' : 'Save' }}</button>
          <button v-if="editMode" @click="cancelEdit" class="btn-secondary text-sm">Cancel</button>
          <button v-if="!provider.is_blacklisted && canBlacklist" @click="showBlacklistModal = true" class="text-sm px-3 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50">Blacklist</button>
          <button v-if="provider.is_blacklisted && canBlacklist" @click="doUnblacklist" class="text-sm px-3 py-1.5 rounded-lg border border-green-300 text-green-600 hover:bg-green-50">Remove Blacklist</button>
        </div>
      </div>
      <div v-if="saveError" class="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded p-2">{{ saveError }}</div>
    </div>

    <!-- Tabs -->
    <div class="card overflow-hidden">
      <div class="border-b border-gray-200">
        <nav class="flex -mb-px overflow-x-auto">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            @click="activeTab = tab.key"
            :class="[
              'whitespace-nowrap py-4 px-6 border-b-2 font-medium text-sm transition-colors',
              activeTab === tab.key
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >{{ tab.label }}</button>
        </nav>
      </div>

      <!-- Profile Tab -->
      <div v-if="activeTab === 'profile'" class="p-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">

          <!-- Identity -->
          <div class="space-y-4">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Identity</h3>
            <div class="space-y-3">
              <div>
                <label class="form-label">Trading Name</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.trading_name }}</p>
                <input v-else v-model="editData.trading_name" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">Registered Name</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.registered_name || '-' }}</p>
                <input v-else v-model="editData.registered_name" type="text" class="form-input" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="form-label">VAT Number</label>
                  <p v-if="!editMode" class="mt-1 text-sm text-gray-900 font-mono">{{ provider.vat_number || '-' }}</p>
                  <input v-else v-model="editData.vat_number" type="text" class="form-input" />
                </div>
                <div>
                  <label class="form-label">HPCSA Number</label>
                  <p v-if="!editMode" class="mt-1 text-sm text-gray-900 font-mono">{{ provider.hpcsa_number || '-' }}</p>
                  <input v-else v-model="editData.hpcsa_number" type="text" class="form-input" />
                </div>
                <div>
                  <label class="form-label">SAPC Number</label>
                  <p v-if="!editMode" class="mt-1 text-sm text-gray-900 font-mono">{{ provider.sapc_number || '-' }}</p>
                  <input v-else v-model="editData.sapc_number" type="text" class="form-input" />
                </div>
                <div>
                  <label class="form-label">Dispensing License</label>
                  <p v-if="!editMode" class="mt-1 text-sm" :class="provider.dispensing_license ? 'text-green-700' : 'text-gray-400'">{{ provider.dispensing_license ? 'Yes' : 'No' }}</p>
                  <div v-else class="mt-1 flex items-center space-x-2">
                    <input type="checkbox" v-model="editData.dispensing_license" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
                    <span class="text-sm text-gray-700">Authorised</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Discipline -->
          <div class="space-y-4">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Discipline</h3>
            <div class="space-y-3">
              <div>
                <label class="form-label">Provider Category</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ formatCategory(provider.provider_category) }}</p>
                <select v-else v-model="editData.provider_category" class="form-input">
                  <option value="">Select...</option>
                  <option value="INDIVIDUAL">Individual Practitioner</option>
                  <option value="GROUP_PRACTICE">Group Practice</option>
                  <option value="HOSPITAL">Hospital</option>
                  <option value="DAY_CLINIC">Day Clinic</option>
                  <option value="PHARMACY">Pharmacy</option>
                  <option value="LABORATORY">Laboratory</option>
                  <option value="RADIOLOGY">Radiology</option>
                  <option value="OPTICAL">Optical</option>
                  <option value="EMERGENCY">Emergency Services</option>
                </select>
              </div>
              <div>
                <label class="form-label">BHF Discipline Code</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">
                  <span v-if="provider.discipline_code" class="font-mono">{{ provider.discipline_code }}</span>
                  <span v-if="disciplineDescription" class="text-gray-500"> — {{ disciplineDescription }}</span>
                  <span v-if="!provider.discipline_code" class="text-gray-400">-</span>
                </p>
                <select v-else v-model="editData.discipline_code" class="form-input">
                  <option value="">None</option>
                  <optgroup v-for="(codes, cat) in groupedDisciplines" :key="cat" :label="cat">
                    <option v-for="d in codes" :key="d.code" :value="d.code">{{ d.code }} — {{ d.description }}</option>
                  </optgroup>
                </select>
              </div>
              <!-- Hospital fields -->
              <template v-if="isHospital">
                <div class="grid grid-cols-3 gap-3">
                  <div>
                    <label class="form-label">Hospital Level</label>
                    <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.hospital_level ? `Level ${provider.hospital_level}` : '-' }}</p>
                    <select v-else v-model="editData.hospital_level" class="form-input">
                      <option :value="null">-</option>
                      <option :value="1">Level 1</option>
                      <option :value="2">Level 2</option>
                      <option :value="3">Level 3</option>
                    </select>
                  </div>
                  <div>
                    <label class="form-label">Bed Count</label>
                    <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.bed_count ?? '-' }}</p>
                    <input v-else v-model.number="editData.bed_count" type="number" min="0" class="form-input" />
                  </div>
                  <div>
                    <label class="form-label">ICU Beds</label>
                    <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.icu_bed_count ?? '-' }}</p>
                    <input v-else v-model.number="editData.icu_bed_count" type="number" min="0" class="form-input" />
                  </div>
                </div>
              </template>
              <div>
                <label class="form-label">Contracted</label>
                <p v-if="!editMode" class="mt-1 text-sm" :class="provider.contracted ? 'text-blue-700' : 'text-gray-400'">{{ provider.contracted ? 'Yes' : 'No' }}</p>
                <div v-else class="mt-1 flex items-center space-x-2">
                  <input type="checkbox" v-model="editData.contracted" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
                  <span class="text-sm text-gray-700">Contracted provider</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Contact -->
          <div class="space-y-4">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Contact</h3>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="form-label">Telephone</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.telephone || provider.contact_phone || '-' }}</p>
                <input v-else v-model="editData.telephone" type="tel" class="form-input" />
              </div>
              <div>
                <label class="form-label">Fax</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.fax || '-' }}</p>
                <input v-else v-model="editData.fax" type="tel" class="form-input" />
              </div>
              <div>
                <label class="form-label">Email</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.contact_email || '-' }}</p>
                <input v-else v-model="editData.contact_email" type="email" class="form-input" />
              </div>
              <div>
                <label class="form-label">Website</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">
                  <a v-if="provider.website" :href="provider.website" target="_blank" class="text-primary-600 hover:underline">{{ provider.website }}</a>
                  <span v-else>-</span>
                </p>
                <input v-else v-model="editData.website" type="url" class="form-input" />
              </div>
            </div>
          </div>

          <!-- Address -->
          <div class="space-y-4">
            <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">Address</h3>
            <div class="grid grid-cols-2 gap-3">
              <div class="col-span-2">
                <label class="form-label">Street Address</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.address_line1 || '-' }}</p>
                <input v-else v-model="editData.address_line1" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">Suburb</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.suburb || '-' }}</p>
                <input v-else v-model="editData.suburb" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">City</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.city || '-' }}</p>
                <input v-else v-model="editData.city" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">Province</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.province || '-' }}</p>
                <select v-else v-model="editData.province" class="form-input">
                  <option value="">Select...</option>
                  <option v-for="p in SA_PROVINCES" :key="p" :value="p">{{ p }}</option>
                </select>
              </div>
              <div>
                <label class="form-label">Postal Code</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900 font-mono">{{ provider.postal_code || '-' }}</p>
                <input v-else v-model="editData.postal_code" type="text" class="form-input" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Banking Tab -->
      <div v-else-if="activeTab === 'banking'" class="p-6">
        <div v-if="!hasBankingAccess" class="flex flex-col items-center justify-center py-12 text-center">
          <svg class="h-12 w-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <p class="text-sm text-gray-500">Banking details are restricted to Finance Officer and Super Admin roles.</p>
        </div>
        <div v-else class="max-w-md space-y-4">
          <h3 class="text-sm font-semibold text-gray-700 uppercase tracking-wider">EFT Banking Details</h3>
          <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
            Changes to banking details are audit-logged. Verify account holder details before saving.
          </div>
          <div class="space-y-3">
            <div>
              <label class="form-label">Account Holder</label>
              <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.account_holder || '-' }}</p>
              <input v-else v-model="editData.account_holder" type="text" class="form-input" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="form-label">Bank Name</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ provider.bank_name || '-' }}</p>
                <select v-else v-model="editData.bank_name" class="form-input">
                  <option value="">Select...</option>
                  <option v-for="b in SA_BANKS" :key="b" :value="b">{{ b }}</option>
                </select>
              </div>
              <div>
                <label class="form-label">Branch Code</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900 font-mono">{{ provider.branch_code || '-' }}</p>
                <input v-else v-model="editData.branch_code" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">Account Number</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900 font-mono">{{ maskedAccount }}</p>
                <input v-else v-model="editData.account_number" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">Account Type</label>
                <p v-if="!editMode" class="mt-1 text-sm text-gray-900 capitalize">{{ provider.account_type || '-' }}</p>
                <select v-else v-model="editData.account_type" class="form-input">
                  <option value="">Select...</option>
                  <option value="CURRENT">Current Account</option>
                  <option value="SAVINGS">Savings Account</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Networks Tab -->
      <div v-else-if="activeTab === 'networks'" class="p-6">
        <div v-if="!networks.length" class="text-center py-8 text-gray-400 text-sm">No network designations</div>
        <div v-else class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Scheme</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Network Type</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Effective From</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Effective To</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-100">
              <tr v-for="n in networks" :key="n.id">
                <td class="px-4 py-3 text-sm text-gray-900">{{ n.scheme?.name || `Scheme ${n.scheme_id}` }}</td>
                <td class="px-4 py-3">
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 font-mono">{{ n.network_type }}</span>
                </td>
                <td class="px-4 py-3 text-sm text-gray-700">{{ formatDate(n.effective_from) }}</td>
                <td class="px-4 py-3 text-sm text-gray-700">{{ n.effective_to ? formatDate(n.effective_to) : 'Current' }}</td>
                <td class="px-4 py-3">
                  <span :class="!n.effective_to ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'"
                    class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium">
                    {{ !n.effective_to ? 'Active' : 'Expired' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="mt-4 text-xs text-gray-400">Network designations are managed per-scheme by scheme administrators.</p>
      </div>

      <!-- Flags Tab -->
      <div v-else-if="activeTab === 'flags'" class="p-6 space-y-6">
        <!-- Blacklist status -->
        <div class="rounded-lg border p-4" :class="provider.is_blacklisted ? 'border-red-200 bg-red-50' : 'border-gray-200'">
          <div class="flex items-start justify-between">
            <div>
              <h4 class="text-sm font-semibold text-gray-900">Blacklist Status</h4>
              <p class="text-sm mt-1" :class="provider.is_blacklisted ? 'text-red-700' : 'text-gray-500'">
                {{ provider.is_blacklisted ? 'This provider is blacklisted — no payments will be processed.' : 'Not blacklisted' }}
              </p>
              <p v-if="provider.blacklist_reason" class="text-sm text-red-600 mt-1">Reason: {{ provider.blacklist_reason }}</p>
              <p v-if="provider.blacklist_date" class="text-xs text-red-400 mt-0.5">Since {{ formatDate(provider.blacklist_date) }}</p>
            </div>
            <button v-if="canBlacklist && !provider.is_blacklisted" @click="showBlacklistModal = true"
              class="text-sm px-3 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-100">
              Blacklist
            </button>
            <button v-if="canBlacklist && provider.is_blacklisted" @click="doUnblacklist"
              class="text-sm px-3 py-1.5 rounded-lg border border-green-300 text-green-700 hover:bg-green-100">
              Remove Blacklist
            </button>
          </div>
        </div>

        <!-- Active status -->
        <div class="rounded-lg border border-gray-200 p-4">
          <div class="flex items-center justify-between">
            <div>
              <h4 class="text-sm font-semibold text-gray-900">Active Status</h4>
              <p class="text-sm text-gray-500 mt-1">{{ provider.is_active ? 'Provider is active and can receive claims.' : 'Provider is deactivated.' }}</p>
            </div>
            <button @click="toggleActive" class="text-sm px-3 py-1.5 rounded-lg border"
              :class="provider.is_active ? 'border-gray-300 text-gray-700 hover:bg-gray-100' : 'border-green-300 text-green-700 hover:bg-green-100'">
              {{ provider.is_active ? 'Deactivate' : 'Reactivate' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Blacklist Modal -->
  <div v-if="showBlacklistModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
      <h3 class="text-lg font-semibold text-gray-900 mb-1">Blacklist Provider</h3>
      <p class="text-sm text-gray-500 mb-4">This will immediately prevent any claim payments to this provider.</p>
      <div class="space-y-3">
        <div>
          <label class="form-label">Reason *</label>
          <textarea v-model="blacklistReason" rows="3" required class="form-input" placeholder="e.g. Fraud investigation, incorrect billing..."></textarea>
        </div>
      </div>
      <div v-if="blacklistError" class="mt-2 text-sm text-red-600">{{ blacklistError }}</div>
      <div class="flex justify-end space-x-3 mt-4">
        <button @click="showBlacklistModal = false; blacklistReason = ''" class="btn-secondary">Cancel</button>
        <button @click="doBlacklist" :disabled="!blacklistReason || saving" class="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-40">
          {{ saving ? 'Blacklisting...' : 'Confirm Blacklist' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/utils/api'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()
const providerId = route.params.id

const SA_PROVINCES = [
  'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal',
  'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape',
]

const SA_BANKS = [
  'ABSA', 'Capitec', 'Discovery Bank', 'FNB', 'Investec',
  'Nedbank', 'Standard Bank', 'TymeBank',
]

const tabs = [
  { key: 'profile', label: 'Profile' },
  { key: 'banking', label: 'Banking' },
  { key: 'networks', label: 'Networks' },
  { key: 'flags', label: 'Flags' },
]

const provider = ref(null)
const loading = ref(true)
const activeTab = ref('profile')
const editMode = ref(false)
const editData = ref({})
const saving = ref(false)
const saveError = ref('')
const disciplineCodes = ref([])
const networks = ref([])
const showBlacklistModal = ref(false)
const blacklistReason = ref('')
const blacklistError = ref('')

const hasBankingAccess = computed(() =>
  ['super_admin', 'finance_officer'].includes(auth.user?.role)
)
const canBlacklist = computed(() => auth.user?.role === 'super_admin')

const isHospital = computed(() =>
  ['HOSPITAL', 'DAY_CLINIC'].includes(editMode.value ? editData.value.provider_category : provider.value?.provider_category)
)

const maskedAccount = computed(() => {
  const acc = provider.value?.account_number
  if (!acc) return '-'
  return acc.length > 4 ? `${'*'.repeat(acc.length - 4)}${acc.slice(-4)}` : '****'
})

const disciplineDescription = computed(() => {
  if (!provider.value?.discipline_code) return ''
  const found = disciplineCodes.value.find(d => d.code === provider.value.discipline_code)
  return found?.description || ''
})

const groupedDisciplines = computed(() => {
  const groups = {}
  for (const d of disciplineCodes.value) {
    const cat = d.category || 'OTHER'
    if (!groups[cat]) groups[cat] = []
    groups[cat].push(d)
  }
  return groups
})

function categoryColor(cat) {
  const map = {
    HOSPITAL: 'bg-red-100 text-red-700',
    DAY_CLINIC: 'bg-orange-100 text-orange-700',
    PHARMACY: 'bg-green-100 text-green-700',
    LABORATORY: 'bg-purple-100 text-purple-700',
    RADIOLOGY: 'bg-indigo-100 text-indigo-700',
    OPTICAL: 'bg-cyan-100 text-cyan-700',
    INDIVIDUAL: 'bg-blue-100 text-blue-700',
    GROUP_PRACTICE: 'bg-blue-100 text-blue-700',
    EMERGENCY: 'bg-yellow-100 text-yellow-700',
  }
  return map[cat] || 'bg-gray-100 text-gray-600'
}

function categoryInitial(cat) {
  const map = {
    HOSPITAL: 'H', DAY_CLINIC: 'D', PHARMACY: 'Rx', LABORATORY: 'Lab',
    RADIOLOGY: 'Rad', OPTICAL: 'Op', INDIVIDUAL: 'GP', GROUP_PRACTICE: 'GP',
    EMERGENCY: 'EMS',
  }
  return map[cat] || '?'
}

function formatCategory(cat) {
  const map = {
    INDIVIDUAL: 'Individual Practitioner', GROUP_PRACTICE: 'Group Practice',
    HOSPITAL: 'Hospital', DAY_CLINIC: 'Day Clinic', PHARMACY: 'Pharmacy',
    LABORATORY: 'Laboratory', RADIOLOGY: 'Radiology', OPTICAL: 'Optical',
    EMERGENCY: 'Emergency Services',
  }
  return map[cat] || cat || '-'
}

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' })
}

function startEdit() {
  editData.value = { ...provider.value }
  editMode.value = true
  saveError.value = ''
}

function cancelEdit() {
  editMode.value = false
  editData.value = {}
  saveError.value = ''
}

async function saveEdit() {
  saving.value = true
  saveError.value = ''
  try {
    const r = await api.patch(`/providers/${providerId}`, editData.value)
    provider.value = r.data
    editMode.value = false
  } catch (e) {
    saveError.value = e.response?.data?.detail || 'Failed to save changes'
  } finally {
    saving.value = false
  }
}

async function toggleActive() {
  try {
    const r = await api.patch(`/providers/${providerId}`, { is_active: !provider.value.is_active })
    provider.value = r.data
  } catch (e) {
    console.error(e)
  }
}

async function doBlacklist() {
  saving.value = true
  blacklistError.value = ''
  try {
    const r = await api.post(`/providers/${providerId}/blacklist`, { reason: blacklistReason.value })
    provider.value = r.data
    showBlacklistModal.value = false
    blacklistReason.value = ''
  } catch (e) {
    blacklistError.value = e.response?.data?.detail || 'Failed to blacklist provider'
  } finally {
    saving.value = false
  }
}

async function doUnblacklist() {
  try {
    const r = await api.post(`/providers/${providerId}/unblacklist`)
    provider.value = r.data
  } catch (e) {
    console.error(e)
  }
}

async function loadNetworks() {
  try {
    const r = await api.get(`/providers/${providerId}/networks`)
    networks.value = r.data
  } catch {
    networks.value = []
  }
}

onMounted(async () => {
  try {
    const [provRes, discRes] = await Promise.all([
      api.get(`/providers/${providerId}`),
      api.get('/providers/discipline-codes'),
    ])
    provider.value = provRes.data
    disciplineCodes.value = discRes.data
    loadNetworks()
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
})
</script>
