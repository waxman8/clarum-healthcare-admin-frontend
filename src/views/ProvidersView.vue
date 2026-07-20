<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900">Providers</h2>
        <p class="text-sm text-gray-500">{{ total }} providers registered</p>
      </div>
      <div class="flex items-center space-x-3">
        <AuditLogButton entity-type="provider" title="Provider Audit Log" />
        <button @click="showNewModal = true" class="btn-primary">
          <svg class="-ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Provider
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div class="sm:col-span-2">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by name, practice no., HPCSA..."
            class="form-input"
            @input="debounceSearch"
          />
        </div>
        <select v-model="filterCategory" class="form-input" @change="loadProviders">
          <option value="">All Categories</option>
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
        <select v-model="filterProvince" class="form-input" @change="loadProviders">
          <option value="">All Provinces</option>
          <option v-for="p in SA_PROVINCES" :key="p" :value="p">{{ p }}</option>
        </select>
      </div>
      <div class="flex items-center space-x-4 mt-3">
        <label class="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" v-model="filterBlacklisted" @change="loadProviders" class="h-4 w-4 text-red-600 border-gray-300 rounded" />
          <span>Blacklisted only</span>
        </label>
        <label class="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" v-model="filterContracted" @change="loadProviders" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
          <span>Contracted only</span>
        </label>
        <label class="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" v-model="filterInactive" @change="loadProviders" class="h-4 w-4 text-gray-400 border-gray-300 rounded" />
          <span>Show inactive</span>
        </label>
      </div>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div v-if="loading" class="p-8 text-center">
        <svg class="animate-spin mx-auto h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
      <div v-else-if="!providers.length" class="p-12 text-center text-gray-400 text-sm">No providers found</div>
      <table v-else class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Provider</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Practice No.</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
            <th class="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-100">
          <tr
            v-for="prov in providers"
            :key="prov.id"
            class="hover:bg-gray-50 cursor-pointer"
            @click="$router.push(`/providers/${prov.id}`)"
          >
            <td class="px-5 py-3">
              <div class="flex items-center space-x-3">
                <div class="h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  :class="categoryColor(prov.provider_category)">
                  <span class="text-xs font-bold">{{ categoryInitial(prov.provider_category) }}</span>
                </div>
                <div>
                  <p class="text-sm font-medium text-gray-900">{{ prov.trading_name }}</p>
                  <p v-if="prov.registered_name && prov.registered_name !== prov.trading_name" class="text-xs text-gray-400">{{ prov.registered_name }}</p>
                </div>
              </div>
            </td>
            <td class="px-5 py-3 text-sm font-mono text-gray-700">{{ prov.practice_number }}</td>
            <td class="px-5 py-3">
              <span class="text-sm text-gray-700">{{ formatCategory(prov.provider_category) }}</span>
              <p v-if="prov.discipline_code" class="text-xs text-gray-400 font-mono">{{ prov.discipline_code }}</p>
            </td>
            <td class="px-5 py-3 text-sm text-gray-600">
              {{ [prov.city, prov.province].filter(Boolean).join(', ') || '-' }}
            </td>
            <td class="px-5 py-3">
              <div class="flex flex-col space-y-1">
                <span v-if="prov.is_blacklisted" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">Blacklisted</span>
                <span v-else-if="!prov.is_active" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">Inactive</span>
                <span v-else class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">Active</span>
                <span v-if="prov.contracted" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">Contracted</span>
              </div>
            </td>
            <td class="px-5 py-3 text-right">
              <svg class="h-4 w-4 text-gray-400 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div v-if="pages > 1" class="px-5 py-3 border-t border-gray-200 flex items-center justify-between">
        <p class="text-sm text-gray-500">Page {{ page }} of {{ pages }}</p>
        <div class="flex space-x-2">
          <button :disabled="page === 1" @click="page--; loadProviders()" class="btn-secondary text-sm py-1 px-3 disabled:opacity-40">Prev</button>
          <button :disabled="page === pages" @click="page++; loadProviders()" class="btn-secondary text-sm py-1 px-3 disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>

    <!-- Add Provider Modal -->
    <div v-if="showNewModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div class="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 class="text-lg font-semibold text-gray-900">Add Provider</h3>
          <button @click="showNewModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form @submit.prevent="submitProvider" class="p-6 space-y-5">
          <!-- Identity -->
          <div>
            <h4 class="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Identity</h4>
            <div class="grid grid-cols-2 gap-3">
              <div class="col-span-2">
                <label class="form-label">Trading Name *</label>
                <input v-model="newProvider.trading_name" type="text" required class="form-input" />
              </div>
              <div class="col-span-2">
                <label class="form-label">Registered Name</label>
                <input v-model="newProvider.registered_name" type="text" class="form-input" placeholder="Legal entity name if different" />
              </div>
              <div>
                <label class="form-label">Practice Number (BHF) *</label>
                <input v-model="newProvider.practice_number" type="text" required class="form-input" />
              </div>
              <div>
                <label class="form-label">VAT Number</label>
                <input v-model="newProvider.vat_number" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">HPCSA Number</label>
                <input v-model="newProvider.hpcsa_number" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">SAPC Number</label>
                <input v-model="newProvider.sapc_number" type="text" class="form-input" />
              </div>
            </div>
          </div>

          <!-- Discipline -->
          <div>
            <h4 class="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Discipline</h4>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="form-label">Provider Category</label>
                <select v-model="newProvider.provider_category" class="form-input">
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
                <select v-model="newProvider.discipline_code" class="form-input">
                  <option value="">Select...</option>
                  <optgroup v-for="(codes, cat) in groupedDisciplines" :key="cat" :label="cat">
                    <option v-for="d in codes" :key="d.code" :value="d.code">{{ d.code }} — {{ d.description }}</option>
                  </optgroup>
                </select>
              </div>
              <div class="flex items-center space-x-2 col-span-2">
                <input type="checkbox" v-model="newProvider.dispensing_license" id="disp" class="h-4 w-4 text-primary-600 border-gray-300 rounded" />
                <label for="disp" class="text-sm text-gray-700">Authorised to dispense medicine</label>
              </div>
            </div>
          </div>

          <!-- Contact -->
          <div>
            <h4 class="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Contact</h4>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="form-label">Telephone</label>
                <input v-model="newProvider.telephone" type="tel" class="form-input" />
              </div>
              <div>
                <label class="form-label">Fax</label>
                <input v-model="newProvider.fax" type="tel" class="form-input" />
              </div>
              <div>
                <label class="form-label">Email</label>
                <input v-model="newProvider.contact_email" type="email" class="form-input" />
              </div>
              <div>
                <label class="form-label">Website</label>
                <input v-model="newProvider.website" type="url" class="form-input" placeholder="https://" />
              </div>
            </div>
          </div>

          <!-- Address -->
          <div>
            <h4 class="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Address</h4>
            <div class="grid grid-cols-2 gap-3">
              <div class="col-span-2">
                <label class="form-label">Street Address</label>
                <input v-model="newProvider.address_line1" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">Suburb</label>
                <input v-model="newProvider.suburb" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">City</label>
                <input v-model="newProvider.city" type="text" class="form-input" />
              </div>
              <div>
                <label class="form-label">Province</label>
                <select v-model="newProvider.province" class="form-input">
                  <option value="">Select...</option>
                  <option v-for="p in SA_PROVINCES" :key="p" :value="p">{{ p }}</option>
                </select>
              </div>
              <div>
                <label class="form-label">Postal Code</label>
                <input v-model="newProvider.postal_code" type="text" class="form-input" />
              </div>
            </div>
          </div>

          <div v-if="providerError" class="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{{ providerError }}</div>
          <div class="flex justify-end space-x-3 pt-2">
            <button type="button" @click="showNewModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="submitting" class="btn-primary">{{ submitting ? 'Adding...' : 'Add Provider' }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/utils/api'
import AuditLogButton from '@/components/AuditLogButton.vue'

const router = useRouter()

const SA_PROVINCES = [
  'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal',
  'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape',
]

const providers = ref([])
const loading = ref(true)
const total = ref(0)
const page = ref(1)
const pages = ref(1)
const searchQuery = ref('')
const filterCategory = ref('')
const filterProvince = ref('')
const filterBlacklisted = ref(false)
const filterContracted = ref(false)
const filterInactive = ref(false)
const showNewModal = ref(false)
const submitting = ref(false)
const providerError = ref('')
const disciplineCodes = ref([])

const newProvider = ref({
  trading_name: '',
  registered_name: '',
  practice_number: '',
  vat_number: '',
  hpcsa_number: '',
  sapc_number: '',
  dispensing_license: false,
  provider_category: '',
  discipline_code: '',
  telephone: '',
  fax: '',
  contact_email: '',
  website: '',
  address_line1: '',
  suburb: '',
  city: '',
  province: '',
  postal_code: '',
  contracted: false,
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

let searchTimer = null
function debounceSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { page.value = 1; loadProviders() }, 350)
}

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
    INDIVIDUAL: 'Individual Practitioner',
    GROUP_PRACTICE: 'Group Practice',
    HOSPITAL: 'Hospital',
    DAY_CLINIC: 'Day Clinic',
    PHARMACY: 'Pharmacy',
    LABORATORY: 'Laboratory',
    RADIOLOGY: 'Radiology',
    OPTICAL: 'Optical',
    EMERGENCY: 'Emergency Services',
  }
  return map[cat] || cat || '-'
}

async function loadProviders() {
  loading.value = true
  try {
    const params = { page: page.value, page_size: 25 }
    if (searchQuery.value) params.search = searchQuery.value
    if (filterCategory.value) params.provider_category = filterCategory.value
    if (filterProvince.value) params.province = filterProvince.value
    if (filterBlacklisted.value) params.is_blacklisted = true
    if (filterContracted.value) params.contracted = true
    if (!filterInactive.value) params.is_active = true
    const r = await api.get('/providers', { params })
    providers.value = r.data.items
    total.value = r.data.total
    pages.value = r.data.pages
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

async function loadDisciplineCodes() {
  try {
    const r = await api.get('/providers/discipline-codes')
    disciplineCodes.value = r.data
  } catch (e) {
    console.error(e)
  }
}

async function submitProvider() {
  submitting.value = true
  providerError.value = ''
  try {
    const payload = {}
    for (const [k, v] of Object.entries(newProvider.value)) {
      if (v !== '' && v !== null) payload[k] = v
    }
    const r = await api.post('/providers', payload)
    showNewModal.value = false
    router.push(`/providers/${r.data.id}`)
  } catch (e) {
    providerError.value = e.response?.data?.detail || 'Failed to add provider'
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadProviders()
  loadDisciplineCodes()
})
</script>
