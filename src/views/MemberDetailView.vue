<template>
  <div v-if="loading" class="flex items-center justify-center h-64">
    <svg class="animate-spin h-10 w-10 text-primary-600" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
  <div v-else-if="!member" class="text-center py-16 text-gray-500">Member not found.</div>
  <div v-else class="space-y-5">
    <!-- Breadcrumb -->
    <nav class="flex items-center space-x-2 text-sm text-gray-500">
      <router-link to="/members" class="hover:text-primary-600">Members</router-link>
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <span class="text-gray-900 font-medium">{{ member.first_name }} {{ member.surname }}</span>
    </nav>

    <!-- Member Header -->
    <div class="card p-6">
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-4">
          <div class="h-16 w-16 rounded-full bg-primary-100 flex items-center justify-center">
            <span class="text-primary-700 text-xl font-bold">{{ initials }}</span>
          </div>
          <div>
            <h2 class="text-xl font-bold text-gray-900">{{ member.first_name }} {{ member.surname }}</h2>
            <p class="text-sm text-gray-500 font-mono">{{ member.membership_number }}</p>
            <div class="flex items-center space-x-3 mt-1">
              <span :class="`badge-${member.status}`">{{ member.status }}</span>
              <span class="text-sm text-gray-500">{{ member.plan_option?.name }}</span>
            </div>
          </div>
        </div>
        <div class="flex items-center space-x-3">
          <span v-if="nextCollection" class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-200">
            {{ formatCents(nextCollection.amount_due_cents) }}/mo
          </span>
          <button @click="showStatusModal = true" class="btn-secondary text-sm">Change Status</button>
          <router-link :to="`/members/${memberId}/consents`" class="btn-secondary text-sm">Manage Consent</router-link>
        </div>
      </div>
    </div>

    <!-- Pending underwriting banner -->
    <div v-if="member.status === 'pending'" class="rounded-lg border border-yellow-300 bg-yellow-50 p-4 flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <svg class="h-5 w-5 text-yellow-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
        <p class="text-sm text-yellow-800 font-medium">This member is pending underwriting. Create an underwriting decision to activate them.</p>
      </div>
      <router-link :to="`/underwriting/questionnaire?member_id=${memberId}`" class="btn-primary text-sm flex-shrink-0 ml-4">
        Start Underwriting
      </router-link>
    </div>

    <!-- Tabs -->
    <div class="card overflow-hidden">
      <div class="border-b border-gray-200">
        <nav class="flex -mb-px overflow-x-auto">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            @click="handleTabClick(tab.key)"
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
        <div class="grid grid-cols-2 gap-6">
          <div>
            <label class="form-label">First Name</label>
            <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ member.first_name }}</p>
            <input v-else v-model="editData.first_name" type="text" class="form-input" />
          </div>
          <div>
            <label class="form-label">Surname</label>
            <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ member.surname }}</p>
            <input v-else v-model="editData.surname" type="text" class="form-input" />
          </div>
          <div>
            <label class="form-label">SA ID Number</label>
            <p class="mt-1 text-sm text-gray-900 font-mono">{{ member.id_number }}</p>
          </div>
          <div>
            <label class="form-label">Date of Birth</label>
            <p class="mt-1 text-sm text-gray-900">{{ formatDate(member.date_of_birth) }}</p>
          </div>
          <div>
            <label class="form-label">Gender</label>
            <p class="mt-1 text-sm text-gray-900 capitalize">{{ member.gender }}</p>
          </div>
          <div>
            <label class="form-label">Join Date</label>
            <p class="mt-1 text-sm text-gray-900">{{ formatDate(member.join_date) }}</p>
          </div>
          <div>
            <label class="form-label">Email</label>
            <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ member.email || '-' }}</p>
            <input v-else v-model="editData.email" type="email" class="form-input" />
          </div>
          <div>
            <label class="form-label">Cell Number</label>
            <p v-if="!editMode" class="mt-1 text-sm text-gray-900">{{ member.cell_number || '-' }}</p>
            <input v-else v-model="editData.cell_number" type="tel" class="form-input" />
          </div>
          <div>
            <label class="form-label">Plan Option</label>
            <p class="mt-1 text-sm text-gray-900">{{ member.plan_option?.name }}</p>
          </div>
          <div v-if="member.termination_date">
            <label class="form-label">Termination Date</label>
            <p class="mt-1 text-sm text-red-600">{{ formatDate(member.termination_date) }}</p>
          </div>
        </div>
        <div class="mt-6 flex space-x-3">
          <button v-if="!editMode" @click="startEdit" class="btn-primary">Edit Details</button>
          <template v-else>
            <button @click="saveEdit" :disabled="saving" class="btn-primary">{{ saving ? 'Saving...' : 'Save Changes' }}</button>
            <button @click="cancelEdit" class="btn-secondary">Cancel</button>
          </template>
        </div>
      </div>

      <!-- Employer Tab -->
      <div v-else-if="activeTab === 'employer'" class="p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-semibold text-gray-700">Employment History</h3>
          <button @click="showEmployerModal = true" class="btn-primary text-sm">Assign Employer</button>
        </div>
        <div v-if="!employerHistory.length" class="text-center py-8 text-gray-400 text-sm">No employer records</div>
        <div v-else class="space-y-3">
          <div
            v-for="eh in employerHistory"
            :key="eh.id"
            :class="[
              'flex items-center justify-between p-4 border rounded-lg',
              !eh.end_date ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-white'
            ]"
          >
            <div class="flex items-center space-x-3">
              <div :class="[
                'h-9 w-9 rounded-full flex items-center justify-center',
                !eh.end_date ? 'bg-green-100' : 'bg-gray-100'
              ]">
                <svg class="h-4 w-4" :class="!eh.end_date ? 'text-green-600' : 'text-gray-400'" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div>
                <p class="text-sm font-medium text-gray-900">{{ eh.employer_name || 'Unknown Employer' }}</p>
                <p class="text-xs text-gray-500">
                  From {{ formatDate(eh.effective_date) }}
                  <span v-if="eh.end_date"> &bull; To {{ formatDate(eh.end_date) }}</span>
                  <span v-else class="ml-1 text-green-600 font-medium">(current)</span>
                </p>
                <p v-if="eh.employment_status !== 'ACTIVE'" class="text-xs text-gray-500 capitalize">{{ eh.employment_status.toLowerCase().replace(/_/g, ' ') }}</p>
                <p v-if="eh.termination_reason" class="text-xs text-gray-400 mt-0.5">{{ eh.termination_reason }}</p>
              </div>
            </div>
            <div class="flex items-center space-x-2">
              <span :class="[
                'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                !eh.end_date ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
              ]">{{ !eh.end_date ? 'Active' : eh.employment_status.toLowerCase().replace(/_/g, ' ') }}</span>
              <button v-if="!eh.end_date" @click="startEndEmployer(eh)" class="text-red-600 hover:text-red-800 text-sm font-medium">End</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Underwriting Tab -->
      <div v-else-if="activeTab === 'underwriting'" class="p-6">
        <div v-if="!underwritingDecision" class="text-center py-8 text-gray-400 text-sm">
          <p class="mb-3">No active underwriting decision</p>
          <div class="flex justify-center gap-3">
            <router-link :to="`/underwriting/questionnaire?member_id=${memberId}`" class="btn-primary text-sm">Auto Underwrite</router-link>
            <router-link :to="`/underwriting/new?member_id=${memberId}`" class="btn-secondary text-sm">Manual Decision</router-link>
          </div>
        </div>
        <div v-else class="space-y-5">
          <!-- Summary header -->
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-3">
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                :class="{
                  'bg-green-100 text-green-800': underwritingDecision.decision === 'approved',
                  'bg-yellow-100 text-yellow-800': underwritingDecision.decision === 'conditionally_approved',
                  'bg-blue-100 text-blue-800': underwritingDecision.decision === 'referred',
                  'bg-red-100 text-red-800': underwritingDecision.decision === 'denied',
                }"
              >{{ underwritingDecision.decision.replace(/_/g, ' ') }}</span>
              <span class="text-sm text-gray-500">Effective {{ formatDate(underwritingDecision.effective_date) }}</span>
            </div>
            <router-link :to="`/underwriting/${underwritingDecision.id}`" class="text-primary-600 text-sm hover:underline">View Decision</router-link>
          </div>

          <!-- Key fields -->
          <div class="grid grid-cols-2 gap-6">
            <div>
              <p class="text-xs text-gray-500">Waiting Period</p>
              <p class="text-sm font-medium">
                <span v-if="underwritingDecision.general_wp_months === 0" class="text-green-600">Waived</span>
                <span v-else>{{ underwritingDecision.general_wp_months }} months — ends {{ formatDate(underwritingDecision.general_wp_end_date) }}</span>
              </p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Late-Joiner Penalty</p>
              <p class="text-sm font-medium">
                <span v-if="underwritingDecision.late_joiner_penalty_pct > 0" class="text-orange-600 font-bold">{{ underwritingDecision.late_joiner_penalty_pct }}%</span>
                <span v-else class="text-gray-500">None</span>
              </p>
            </div>
          </div>

          <!-- Condition exclusions summary -->
          <div v-if="underwritingDecision.condition_exclusions?.length">
            <p class="text-xs text-gray-500 mb-2 font-semibold uppercase tracking-wider">Condition Exclusions</p>
            <div class="space-y-1">
              <div v-for="excl in underwritingDecision.condition_exclusions" :key="excl.id" class="flex items-center gap-3 text-sm">
                <span class="font-mono font-medium text-gray-900">{{ excl.icd10_code }}</span>
                <span class="text-gray-600">{{ excl.condition_name || '' }}</span>
                <span class="text-gray-400 text-xs">until {{ formatDate(excl.exclusion_end_date) }}</span>
                <span v-if="excl.is_pmb" class="text-xs text-blue-600 font-medium">PMB</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Dependants Tab -->
      <div v-else-if="activeTab === 'dependants'" class="p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-semibold text-gray-700">Registered Dependants</h3>
          <button @click="showDependantModal = true" class="btn-primary text-sm">Add Dependant</button>
        </div>
        <div v-if="!dependants.length" class="text-center py-8 text-gray-400 text-sm">No dependants registered</div>
        <div v-else class="space-y-3">
          <div
            v-for="dep in dependants"
            :key="dep.id"
            @click="$router.push(`/members/${memberId}/dependants/${dep.id}`)"
            class="flex items-center justify-between p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 hover:border-primary-200 transition-colors"
          >
            <div class="flex items-center space-x-3">
              <div class="h-9 w-9 rounded-full bg-gray-100 flex items-center justify-center">
                <span class="text-gray-600 text-xs font-medium">{{ dep.first_name[0] }}{{ dep.surname[0] }}</span>
              </div>
              <div>
                <p class="text-sm font-medium text-gray-900">{{ dep.first_name }} {{ dep.surname }}</p>
                <p class="text-xs text-gray-500 capitalize">{{ dep.dependant_relationship }} &bull; Code: {{ dep.dependant_code }}</p>
                <p class="text-xs text-gray-500 font-mono">{{ dep.id_number || 'No ID on file' }}</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-xs text-gray-500">{{ formatDate(dep.date_of_birth) }}</p>
              <span :class="`badge-${dep.status}`">{{ dep.status }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Benefits Tab -->
      <div v-else-if="activeTab === 'benefits'" class="p-6">
        <div v-if="!benefits.length" class="text-center py-8 text-gray-400 text-sm">No benefit data available</div>
        <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div v-for="benefit in benefits" :key="benefit.id" class="border border-gray-200 rounded-lg p-4">
            <div class="flex justify-between items-start mb-2">
              <h4 class="text-sm font-semibold text-gray-800 capitalize">{{ benefit.benefit_category.replace(/_/g, ' ') }}</h4>
              <span class="text-xs text-gray-500">{{ benefit.benefit_year }}</span>
            </div>
            <div class="mb-1 flex justify-between text-xs text-gray-600">
              <span>{{ benefit.limit_type === 'visits' ? `${benefit.applied_value} / ${benefit.limit_value} visits` : `${formatCents(benefit.applied_value)} / ${formatCents(benefit.limit_value)}` }}</span>
              <span>{{ benefit.limit_value > 0 ? Math.round(benefit.applied_value / benefit.limit_value * 100) : 0 }}%</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div
                class="h-2 rounded-full transition-all"
                :class="usagePercent(benefit) > 80 ? 'bg-red-500' : usagePercent(benefit) > 60 ? 'bg-yellow-500' : 'bg-green-500'"
                :style="{ width: `${Math.min(usagePercent(benefit), 100)}%` }"
              ></div>
            </div>
            <p class="text-xs text-gray-500 mt-1">
              Remaining: {{ benefit.limit_type === 'visits'
                ? `${benefit.limit_value - benefit.applied_value} visits`
                : formatCents(benefit.limit_value - benefit.applied_value) }}
            </p>
          </div>
        </div>
      </div>

      <!-- Claims Tab -->
      <div v-else-if="activeTab === 'claims'" class="p-0">
        <div v-if="!memberClaims.length" class="p-8 text-center text-gray-400 text-sm">No claims found for this member</div>
        <table v-else class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Claim No.</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Beneficiary</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
              <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Billed</th>
              <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Approved</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="claim in memberClaims" :key="claim.id" class="hover:bg-gray-50 cursor-pointer" @click="$router.push(`/claims/${claim.id}`)">
              <td class="px-4 py-3 text-sm font-mono text-gray-900">{{ claim.claim_number }}</td>
              <td class="px-4 py-3 text-sm">
                <span v-if="claim.dependant" class="inline-flex items-center gap-1.5">
                  {{ claim.dependant.first_name }} {{ claim.dependant.surname }}
                  <span class="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-medium">DEP</span>
                </span>
                <span v-else class="text-gray-400 text-xs">Principal</span>
              </td>
              <td class="px-4 py-3 text-sm text-gray-700">{{ claim.provider?.trading_name }}</td>
              <td class="px-4 py-3 text-sm text-gray-900 text-right">{{ formatCents(claim.total_billed) }}</td>
              <td class="px-4 py-3 text-sm text-green-700 font-medium text-right">{{ formatCents(claim.total_approved) }}</td>
              <td class="px-4 py-3"><span :class="`badge-${claim.status}`">{{ claim.status }}</span></td>
              <td class="px-4 py-3 text-sm text-gray-500">{{ formatDate(claim.date_of_service_from) }}</td>
              <td class="px-4 py-3 text-right">
                <button @click.stop="$router.push(`/claims/${claim.id}`)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Authorisations Tab -->
      <div v-else-if="activeTab === 'authorisations'" class="p-0">
        <div v-if="!memberAuths.length" class="p-8 text-center text-gray-400 text-sm">No authorisations found for this member</div>
        <table v-else class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Auth No.</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Beneficiary</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase"></th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-100">
            <tr v-for="auth in memberAuths" :key="auth.id" class="hover:bg-gray-50 cursor-pointer" @click="$router.push(`/authorisations/${auth.id}`)">
              <td class="px-4 py-3 text-sm font-mono text-gray-900">{{ auth.auth_number }}</td>
              <td class="px-4 py-3 text-sm">
                <span v-if="auth.dependant" class="inline-flex items-center gap-1.5">
                  {{ auth.dependant.first_name }} {{ auth.dependant.surname }}
                  <span class="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-medium">DEP</span>
                </span>
                <span v-else class="text-gray-400 text-xs">Principal</span>
              </td>
              <td class="px-4 py-3 text-sm text-gray-700 capitalize">{{ auth.auth_type?.replace(/_/g, ' ') }}</td>
              <td class="px-4 py-3 text-sm text-gray-700">{{ auth.requesting_provider?.trading_name }}</td>
              <td class="px-4 py-3"><span :class="`badge-${auth.status}`">{{ auth.status }}</span></td>
              <td class="px-4 py-3 text-sm text-gray-500">{{ formatDate(auth.created_at) }}</td>
              <td class="px-4 py-3 text-right">
                <button @click.stop="$router.push(`/authorisations/${auth.id}`)" class="text-primary-600 hover:text-primary-900 text-sm font-medium">View</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Live Balance Tab -->
      <div v-else-if="activeTab === 'balance'" class="p-6">
        <div v-if="!benefitBalances.length" class="text-center py-8 text-gray-400 text-sm">No benefit balances found for this year</div>
        <div v-else class="space-y-4">
          <div v-for="b in benefitBalances" :key="b.id" class="space-y-1">
            <div class="flex justify-between text-sm">
              <span class="font-medium text-gray-800">{{ b.benefit_category.replace(/_/g, ' ') }}</span>
              <span class="text-gray-500">{{ formatCents(b.used_cents) }} / {{ formatCents(b.opening_balance_cents) }}</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2.5">
              <div
                :style="`width: ${Math.min(b.pct_used, 100)}%`"
                :class="[
                  'h-2.5 rounded-full transition-all',
                  b.pct_used >= 90 ? 'bg-red-500' : b.pct_used >= 70 ? 'bg-orange-400' : 'bg-primary-600'
                ]"
              ></div>
            </div>
            <div class="flex justify-between text-xs text-gray-400">
              <span>{{ b.pct_used }}% used</span>
              <span>{{ formatCents(b.available_cents) }} available</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Contributions Tab -->
      <div v-else-if="activeTab === 'contributions'" class="p-6">
        <div class="flex items-center justify-between mb-5">
          <h3 class="text-sm font-semibold text-gray-700">Contribution Ledger</h3>
          <div class="flex items-center space-x-2">
            <button
              v-for="y in [new Date().getFullYear() - 1, new Date().getFullYear(), new Date().getFullYear() + 1]"
              :key="y"
              @click="changeContributionYear(y)"
              :class="[
                'px-3 py-1 rounded text-sm font-medium border transition-colors',
                contributionYear === y
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
              ]"
            >{{ y }}</button>
          </div>
        </div>
        <div v-if="contributionLoading" class="text-center py-8 text-gray-400 text-sm">Loading...</div>
        <div v-else-if="!contributionMonths.length" class="text-center py-8 text-gray-400 text-sm">No contributions generated for this year. Run billing from the Finance screen.</div>
        <div v-else>
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Month</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Principal</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Adult Dep.</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Children</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">LJP</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Due</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Paid</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-100">
              <tr
                v-for="m in contributionMonths"
                :key="m.billing_month"
                :class="[
                  'transition-colors',
                  isNextCollectionMonth(m.billing_month) ? 'bg-blue-50' : 'hover:bg-gray-50'
                ]"
              >
                <td class="px-4 py-3 text-sm text-gray-900">
                  {{ formatMonthLabel(m.billing_month) }}
                  <span v-if="isNextCollectionMonth(m.billing_month)" class="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">Next collection</span>
                </td>
                <td class="px-4 py-3 text-sm text-gray-700 text-right">{{ formatCents(m.principal_cents) }}</td>
                <td class="px-4 py-3 text-sm text-gray-700 text-right">{{ m.adult_dependant_count > 0 ? formatCents(m.adult_dependant_cents) : '—' }}</td>
                <td class="px-4 py-3 text-sm text-gray-700 text-right">
                  {{ m.child_count > 0 ? formatCents(m.child_cents) : '—' }}
                  <span v-if="m.child_cap_applied" class="ml-1 text-xs text-orange-500" title="3-child cap applied">*</span>
                </td>
                <td class="px-4 py-3 text-sm text-right" :class="m.late_joiner_surcharge_cents > 0 ? 'text-orange-600 font-medium' : 'text-gray-400'">
                  {{ m.late_joiner_surcharge_cents > 0 ? formatCents(m.late_joiner_surcharge_cents) : '—' }}
                </td>
                <td class="px-4 py-3 text-sm font-semibold text-gray-900 text-right">{{ formatCents(m.amount_due_cents) }}</td>
                <td class="px-4 py-3 text-sm text-right" :class="m.amount_paid_cents > 0 ? 'text-green-700 font-medium' : 'text-gray-400'">
                  {{ m.amount_paid_cents > 0 ? formatCents(m.amount_paid_cents) : '—' }}
                </td>
                <td class="px-4 py-3">
                  <span :class="contributionStatusClass(m.status)">{{ m.status.replace(/_/g, ' ') }}</span>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="contributionMonths.some(m => m.child_cap_applied)" class="mt-2 text-xs text-orange-500">* MSA 3-child cap applied — children beyond 3 covered at no charge</p>
        </div>
      </div>

      <!-- CDL Tab -->
      <div v-else-if="activeTab === 'cdl'" class="p-6">
        <div v-if="!cdlRegistrations.length" class="text-center py-8 text-gray-400 text-sm">No CDL registrations</div>
        <div v-else class="space-y-3">
          <div v-for="reg in cdlRegistrations" :key="reg.id" class="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div>
              <p class="text-sm font-medium text-gray-900">{{ reg.icd10?.cdl_condition_name?.replace(/_/g, ' ') || reg.icd10?.code || '-' }}</p>
              <p class="text-xs text-gray-500 font-mono">{{ reg.icd10?.code }} &bull; Applied {{ reg.application_date }}</p>
            </div>
            <div class="flex items-center space-x-3">
              <span :class="`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cdlStatusClass(reg.status)}`">
                {{ reg.status }}
              </span>
              <router-link :to="`/chronic/${reg.id}`" class="text-primary-600 text-sm hover:underline">View</router-link>
            </div>
          </div>
        </div>
      </div>

      <!-- Communication Preferences Tab -->
      <div v-else-if="activeTab === 'communication'" class="p-6 space-y-5">
        <div class="flex items-start justify-between gap-4">
          <div>
            <h3 class="text-sm font-semibold text-gray-700">Communication Preferences</h3>
            <p class="text-sm text-gray-500 mt-1">Manage how this member receives billing, wellness, and general communications.</p>
          </div>
          <div v-if="canEditCommunicationPreferences" class="flex items-center gap-3">
            <button @click="resetCommunicationPreferences" class="btn-secondary text-sm" :disabled="loadingPrefs || savingPrefs">Reset</button>
            <button @click="saveCommunicationPreferences" class="btn-primary text-sm" :disabled="loadingPrefs || savingPrefs">
              {{ savingPrefs ? 'Saving...' : 'Save Preferences' }}
            </button>
          </div>
        </div>

        <div v-if="loadingPrefs" class="text-center py-8 text-gray-400 text-sm">Loading communication preferences...</div>
        <div v-else class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg overflow-hidden">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th v-for="channel in communicationChannels" :key="channel" class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {{ channel }}
                </th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-100">
              <tr v-for="category in communicationCategories" :key="category">
                <td class="px-4 py-3 text-sm font-medium text-gray-900">{{ formatPreferenceLabel(category) }}</td>
                <td v-for="channel in communicationChannels" :key="`${category}-${channel}`" class="px-4 py-3 text-center">
                  <label class="inline-flex items-center justify-center" :class="{ 'cursor-pointer': canEditCommunicationPreferences, 'cursor-default': !canEditCommunicationPreferences }">
                    <input
                      :checked="isPreferenceOptedIn(channel, category)"
                      type="checkbox"
                      class="sr-only peer"
                      :disabled="!canEditCommunicationPreferences"
                      @change="toggleCommunicationPreference(channel, category, $event.target.checked)"
                    />
                    <div
                      class="relative w-11 h-6 rounded-full transition-colors"
                      :class="isPreferenceOptedIn(channel, category) ? 'bg-primary-600' : 'bg-gray-300'"
                    >
                      <span
                        class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                        :class="isPreferenceOptedIn(channel, category) ? 'translate-x-5' : 'translate-x-0'"
                      ></span>
                    </div>
                  </label>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-if="prefsError" class="text-sm text-red-600">{{ prefsError }}</p>
        <p v-else-if="!canEditCommunicationPreferences" class="text-sm text-gray-500">Only admins can edit these preferences.</p>
      </div>

      <!-- Death Benefits Tab -->
      <div v-else-if="activeTab === 'death_benefits'" class="p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-semibold text-gray-700">Beneficiary Nominations</h3>
          <button v-if="canManageNominees" @click="startNominateBeneficiary" :disabled="isTerminated" class="btn-primary text-sm" :title="isTerminated ? 'Cannot nominate for terminated members' : ''">Nominate Beneficiary</button>
        </div>
        <div v-if="!nominees.length" class="text-center py-8 text-gray-400 text-sm">No beneficiaries nominated</div>
        <div v-else class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div v-for="nominee in nominees" :key="nominee.id" class="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <div class="flex justify-between items-start">
                <div>
                  <p class="text-sm font-bold text-gray-900">{{ nominee.full_name }}</p>
                  <p class="text-xs text-gray-500 capitalize">{{ nominee.relationship.toLowerCase() }}</p>
                  <p class="text-xs font-mono mt-1 text-gray-600 flex items-center">
                    {{ revealedIdNumbers.has(nominee.id) ? nominee.id_number : maskIdNumber(nominee.id_number) }}
                    <button @click="toggleIdReveal(nominee.id)" class="ml-2 text-primary-600 hover:text-primary-800">
                      <svg v-if="!revealedIdNumbers.has(nominee.id)" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      <svg v-else class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                    </button>
                  </p>
                </div>
                <div class="text-right">
                  <span class="text-lg font-bold text-primary-600">{{ nominee.allocation_pct }}%</span>
                  <p class="text-[10px] text-gray-400 uppercase tracking-wider">Allocation</p>
                </div>
              </div>
            </div>
          </div>
          <div class="mt-4 pt-4 border-t border-gray-100 flex justify-end">
            <p class="text-sm font-medium text-gray-700">
              Total Allocation: <span :class="nominees.reduce((s, n) => s + n.allocation_pct, 0) === 100 ? 'text-green-600' : 'text-red-600'">{{ nominees.reduce((s, n) => s + n.allocation_pct, 0) }}%</span>
            </p>
          </div>
        </div>
      </div>

      <!-- History Tab -->
      <div v-else-if="activeTab === 'history'" class="p-6">
        <div v-if="!history.length" class="text-center py-8 text-gray-400 text-sm">No status history</div>
        <ol v-else class="relative border-l border-gray-200 space-y-6 ml-4">
          <li v-for="h in history" :key="h.id" class="ml-6">
            <span class="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 ring-4 ring-white">
              <svg class="h-3 w-3 text-primary-600" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
            </span>
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-medium text-gray-900">
                  Status changed to <span :class="`badge-${h.new_status} ml-1`">{{ h.new_status }}</span>
                  <span v-if="h.old_status" class="text-gray-500 ml-1">from {{ h.old_status }}</span>
                </p>
                <p v-if="h.reason" class="text-xs text-gray-500 mt-0.5">{{ h.reason }}</p>
              </div>
              <time class="text-xs text-gray-400">{{ formatDate(h.changed_at) }}</time>
            </div>
          </li>
        </ol>
      </div>
    </div>

    <!-- Status Change Modal -->
    <div v-if="showStatusModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Change Member Status</h3>
        <div class="space-y-4">
          <div>
            <label class="form-label">New Status *</label>
            <select v-model="statusChange.status" class="form-input">
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
              <option value="lapsed">Lapsed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label class="form-label">Reason</label>
            <textarea v-model="statusChange.reason" rows="3" class="form-input" placeholder="Reason for status change..."></textarea>
          </div>
          <div v-if="statusError" class="text-sm text-red-600">{{ statusError }}</div>
          <div class="flex justify-end space-x-3">
            <button @click="showStatusModal = false" class="btn-secondary">Cancel</button>
            <button @click="submitStatusChange" :disabled="saving" class="btn-primary">
              {{ saving ? 'Saving...' : 'Update Status' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Dependant Modal -->
    <div v-if="showDependantModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Add Dependant</h3>
        <form @submit.prevent="submitDependant" class="space-y-4">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="form-label">First Name *</label>
              <input v-model="newDep.first_name" type="text" required class="form-input" />
            </div>
            <div>
              <label class="form-label">Surname *</label>
              <input v-model="newDep.surname" type="text" required class="form-input" />
            </div>
          </div>
          <div>
            <label class="form-label">Relationship *</label>
            <select v-model="newDep.dependant_relationship" required class="form-input">
              <option value="">Select...</option>
              <option value="spouse">Spouse</option>
              <option value="child">Child</option>
              <option value="parent">Parent</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="form-label">Date of Birth *</label>
              <input v-model="newDep.date_of_birth" type="date" required class="form-input" />
            </div>
            <div>
              <label class="form-label">Gender *</label>
              <select v-model="newDep.gender" required class="form-input">
                <option value="">Select...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>
          <div>
            <label class="form-label">SA ID Number</label>
            <input v-model="newDep.id_number" type="text" maxlength="13" class="form-input font-mono" />
          </div>
          <div class="flex justify-end space-x-3">
            <button type="button" @click="showDependantModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="saving" class="btn-primary">Add Dependant</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Assign Employer Modal -->
    <div v-if="showEmployerModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Assign Employer</h3>
        <p class="text-sm text-gray-500 mb-4">If the member has a current employer, it will be automatically ended the day before the new effective date.</p>
        <form @submit.prevent="submitAssignEmployer" class="space-y-4">
          <div>
            <label class="form-label">Employer Group *</label>
            <select v-model="newEmployer.employer_group_id" required class="form-input">
              <option value="">Select employer...</option>
              <option v-for="eg in employerGroups.filter(e => e.is_active)" :key="eg.id" :value="eg.id">{{ eg.company_name }}</option>
            </select>
          </div>
          <div>
            <label class="form-label">Effective Date *</label>
            <input v-model="newEmployer.effective_date" type="date" required class="form-input" />
          </div>
          <div>
            <label class="form-label">Notes</label>
            <textarea v-model="newEmployer.notes" rows="2" class="form-input" placeholder="Optional notes..."></textarea>
          </div>
          <div class="flex justify-end space-x-3">
            <button type="button" @click="showEmployerModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="saving" class="btn-primary">{{ saving ? 'Saving...' : 'Assign' }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- End Employer Modal -->
    <div v-if="showEndEmployerModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">End Employment</h3>
        <p class="text-sm text-gray-500 mb-4">Ending employment at <span class="font-medium">{{ endingEmployer?.employer_name }}</span></p>
        <form @submit.prevent="submitEndEmployer" class="space-y-4">
          <div>
            <label class="form-label">End Date *</label>
            <input v-model="endEmployerData.end_date" type="date" required class="form-input" />
          </div>
          <div>
            <label class="form-label">Status *</label>
            <select v-model="endEmployerData.employment_status" required class="form-input">
              <option value="RESIGNED">Resigned</option>
              <option value="RETRENCHED">Retrenched</option>
              <option value="RETIRED">Retired</option>
              <option value="DISMISSED">Dismissed</option>
              <option value="DECEASED">Deceased</option>
            </select>
          </div>
          <div>
            <label class="form-label">Reason</label>
            <textarea v-model="endEmployerData.termination_reason" rows="2" class="form-input" placeholder="Reason for ending employment..."></textarea>
          </div>
          <div class="flex justify-end space-x-3">
            <button type="button" @click="showEndEmployerModal = false" class="btn-secondary">Cancel</button>
            <button type="submit" :disabled="saving" class="btn-primary">{{ saving ? 'Saving...' : 'End Employment' }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Nominate Beneficiary Modal -->
    <div v-if="showNomineeModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="text-lg font-semibold text-gray-900">Nominate Beneficiary</h3>
            <p class="text-sm text-gray-500">nominees for savings and death benefits</p>
          </div>
          <button @click="showNomineeModal = false" class="text-gray-400 hover:text-gray-600">
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div class="space-y-4">
          <div v-for="(n, index) in tempNominees" :key="index" class="p-4 border border-gray-200 rounded-lg bg-gray-50 relative">
            <button @click="removeTempNominee(index)" class="absolute top-2 right-2 text-gray-400 hover:text-red-500">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </button>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="form-label">Full Name *</label>
                <input v-model="n.full_name" type="text" required class="form-input" />
              </div>
              <div>
                <label class="form-label">ID / Passport Number *</label>
                <input v-model="n.id_number" type="text" required class="form-input font-mono" />
              </div>
              <div>
                <label class="form-label">Relationship *</label>
                <select v-model="n.relationship" required class="form-input">
                  <option value="SPOUSE">Spouse</option>
                  <option value="CHILD">Child</option>
                  <option value="PARENT">Parent</option>
                  <option value="SIBLING">Sibling</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label class="form-label">Allocation (%) *</label>
                <input v-model.number="n.allocation_pct" type="number" min="0" max="100" required class="form-input" />
              </div>
            </div>
          </div>

          <button v-if="tempNominees.length < 4" @click="addTempNominee" type="button" class="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-primary-400 hover:text-primary-600 transition-colors flex items-center justify-center space-x-2">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
            <span>Add Nominee</span>
          </button>

          <div class="flex items-center justify-between pt-4 border-t border-gray-200">
            <div>
              <p class="text-sm font-medium" :class="tempNomineesTotal === 100 ? 'text-green-600' : 'text-orange-600'">
                Running Total: {{ tempNomineesTotal }}%
                <span v-if="tempNomineesTotal !== 100" class="text-xs font-normal ml-1">(Must be 100%)</span>
              </p>
            </div>
            <div class="flex space-x-3">
              <button @click="showNomineeModal = false" class="btn-secondary">Cancel</button>
              <button @click="submitNominees" :disabled="saving || (tempNomineesTotal !== 100 && tempNomineesTotal !== 0)" class="btn-primary">
                {{ saving ? 'Saving...' : 'Save Nominations' }}
              </button>
            </div>
          </div>
          <p v-if="nomineeError" class="text-sm text-red-600 mt-2 text-right">{{ nomineeError }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api, { formatDate, formatCents } from '@/utils/api'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const memberId = route.params.id

const member = ref(null)
const benefitBalances = ref([])
const cdlRegistrations = ref([])
const nominees = ref([])
const loading = ref(true)
const dependants = ref([])
const benefits = ref([])
const history = ref([])
const memberClaims = ref([])
const memberAuths = ref([])
const underwritingDecision = ref(null)
const contributionMonths = ref([])
const nextCollection = ref(null)
const contributionYear = ref(new Date().getFullYear())
const contributionLoading = ref(false)
const activeTab = ref('profile')
const editMode = ref(false)
const showNomineeModal = ref(false)
const tempNominees = ref([])
const nomineeError = ref('')
const revealedIdNumbers = ref(new Set())
const editData = ref({})
const saving = ref(false)
const showStatusModal = ref(false)
const showDependantModal = ref(false)
const statusError = ref('')
const statusChange = ref({ status: 'active', reason: '' })
const newDep = ref({ first_name: '', surname: '', dependant_relationship: '', date_of_birth: '', gender: '', id_number: '', dependant_code: '01' })
const employerHistory = ref([])
const employerGroups = ref([])
const showEmployerModal = ref(false)
const showEndEmployerModal = ref(false)
const endingEmployer = ref(null)
const newEmployer = ref({ employer_group_id: '', effective_date: '', notes: '' })
const endEmployerData = ref({ end_date: '', employment_status: 'RESIGNED', termination_reason: '' })
const communicationPreferences = ref([])
const originalCommunicationPreferences = ref([])
const loadingPrefs = ref(false)
const savingPrefs = ref(false)
const prefsError = ref('')

const communicationChannels = ['SMS', 'EMAIL', 'POST']
const communicationCategories = ['BILLING', 'WELLNESS', 'GENERAL']

const tabs = [
  { key: 'profile', label: 'Profile' },
  { key: 'employer', label: 'Employer' },
  { key: 'underwriting', label: 'Underwriting' },
  { key: 'dependants', label: 'Dependants' },
  { key: 'benefits', label: 'Benefits' },
  { key: 'communication', label: 'Communication Preferences' },
  { key: 'balance', label: 'Live Balance' },
  { key: 'contributions', label: 'Contributions' },
  { key: 'cdl', label: 'CDL' },
  { key: 'claims', label: 'Claims' },
  { key: 'authorisations', label: 'Authorisations' },
  { key: 'death_benefits', label: 'Death Benefits' },
  { key: 'history', label: 'History' },
]

const loadedTabs = ref(new Set(['profile']))

async function handleTabClick(key) {
  activeTab.value = key
  if (!loadedTabs.value.has(key)) {
    await loadTabData(key)
    loadedTabs.value.add(key)
  }
}

async function loadTabData(key) {
  try {
    switch (key) {
      case 'employer':
        const empHistRes = await api.get('/member-employer-history', { params: { member_id: memberId } })
        employerHistory.value = empHistRes.data
        if (!employerGroups.value.length) {
          const egRes = await api.get('/employer-group')
          employerGroups.value = egRes.data
        }
        break
      case 'underwriting':
        const uwRes = await api.get(`/underwriting/members/${memberId}`).catch(() => ({ data: null }))
        underwritingDecision.value = uwRes.data
        break
      case 'dependants':
        const dRes = await api.get(`/members/${memberId}/dependants`)
        dependants.value = dRes.data
        break
      case 'benefits':
        const bRes = await api.get(`/members/${memberId}/benefits`)
        benefits.value = bRes.data
        break
      case 'communication':
        await loadCommunicationPreferences()
        break
      case 'balance':
        const balRes = await api.get(`/members/${memberId}/benefit-balance`).catch(() => ({ data: [] }))
        benefitBalances.value = balRes.data
        break
      case 'contributions':
        await loadContributions(contributionYear.value)
        break
      case 'cdl':
        const cdlRes = await api.get('/chronic-registrations', { params: { member_id: memberId, page_size: 20 } }).catch(() => ({ data: { items: [] } }))
        cdlRegistrations.value = cdlRes.data.items || []
        break
      case 'claims':
        const cRes = await api.get('/claims', { params: { member_id: memberId, page_size: 10 } })
        memberClaims.value = cRes.data.items
        break
      case 'authorisations':
        const aRes = await api.get('/authorisations', { params: { member_id: memberId, page_size: 10 } })
        memberAuths.value = aRes.data.items
        break
      case 'death_benefits':
        await loadNominees()
        break
      case 'history':
        await loadHistory()
        break
    }
  } catch (e) {
    console.error(`Failed to load tab data for ${key}:`, e)
  }
}

function formatMonthLabel(monthStr) {
  const [year, month] = monthStr.split('-')
  return new Date(year, month - 1, 1).toLocaleString('en-ZA', { month: 'long', year: 'numeric' })
}

function isNextCollectionMonth(monthStr) {
  return nextCollection.value?.billing_month === monthStr
}

function contributionStatusClass(status) {
  return {
    generated: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600',
    paid: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800',
    partially_paid: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800',
    overdue: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800',
    written_off: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-400 line-through',
  }[status] || 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600'
}

function cdlStatusClass(status) {
  return {
    PENDING:  'bg-yellow-100 text-yellow-800',
    APPROVED: 'bg-green-100 text-green-800',
    DECLINED: 'bg-red-100 text-red-800',
    EXPIRED:  'bg-gray-100 text-gray-600',
  }[status] || 'bg-gray-100 text-gray-600'
}

const initials = computed(() => {
  if (!member.value) return ''
  return `${member.value.first_name[0]}${member.value.surname[0]}`.toUpperCase()
})

const canEditCommunicationPreferences = computed(() => {
  return ['super_admin', 'scheme_admin'].includes(authStore.user?.role)
})

const isTerminated = computed(() => {
  return ['cancelled', 'lapsed'].includes(member.value?.status)
})

const canManageNominees = computed(() => {
  return ['super_admin', 'scheme_admin', 'call_centre_agent'].includes(authStore.user?.role)
})

function usagePercent(benefit) {
  if (!benefit.limit_value) return 0
  return Math.round(benefit.applied_value / benefit.limit_value * 100)
}

function formatPreferenceLabel(value) {
  return value.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function clonePreferences(preferences) {
  return preferences.map((pref) => ({ ...pref }))
}

function isPreferenceOptedIn(channel, category) {
  const pref = communicationPreferences.value.find((item) => item.channel === channel && item.category === category)
  return pref ? pref.is_opted_in : false
}

function toggleCommunicationPreference(channel, category, checked) {
  const pref = communicationPreferences.value.find((item) => item.channel === channel && item.category === category)
  if (pref) {
    pref.is_opted_in = checked
  }
}

function resetCommunicationPreferences() {
  communicationPreferences.value = clonePreferences(originalCommunicationPreferences.value)
  prefsError.value = ''
}

async function loadCommunicationPreferences() {
  loadingPrefs.value = true
  prefsError.value = ''
  try {
    const response = await api.get(`/members/${memberId}/communication-preferences`)
    communicationPreferences.value = clonePreferences(response.data.preferences)
    originalCommunicationPreferences.value = clonePreferences(response.data.preferences)
  } catch (e) {
    prefsError.value = e.response?.data?.detail || 'Failed to load communication preferences'
  } finally {
    loadingPrefs.value = false
  }
}

async function saveCommunicationPreferences() {
  savingPrefs.value = true
  prefsError.value = ''
  try {
    const response = await api.put(`/members/${memberId}/communication-preferences`, {
      preferences: communicationPreferences.value.map((pref) => ({
        channel: pref.channel,
        category: pref.category,
        is_opted_in: pref.is_opted_in,
      })),
    })
    communicationPreferences.value = clonePreferences(response.data.preferences)
    originalCommunicationPreferences.value = clonePreferences(response.data.preferences)
  } catch (e) {
    prefsError.value = e.response?.data?.detail || 'Failed to save communication preferences'
  } finally {
    savingPrefs.value = false
  }
}

function startEdit() {
  editData.value = { ...member.value }
  editMode.value = true
}

function cancelEdit() {
  editMode.value = false
  editData.value = {}
}

async function saveEdit() {
  saving.value = true
  try {
    const response = await api.patch(`/members/${memberId}`, {
      first_name: editData.value.first_name,
      surname: editData.value.surname,
      email: editData.value.email,
      cell_number: editData.value.cell_number,
    })
    member.value = response.data
    editMode.value = false
  } catch (e) {
    console.error(e)
  } finally {
    saving.value = false
  }
}

async function submitStatusChange() {
  saving.value = true
  statusError.value = ''
  try {
    const response = await api.post(`/members/${memberId}/status`, statusChange.value)
    member.value = response.data
    showStatusModal.value = false
    await loadHistory()
  } catch (e) {
    statusError.value = e.response?.data?.detail || 'Failed to update status'
  } finally {
    saving.value = false
  }
}

async function submitDependant() {
  saving.value = true
  try {
    const response = await api.post(`/members/${memberId}/dependants`, newDep.value)
    dependants.value.push(response.data)
    showDependantModal.value = false
    newDep.value = { first_name: '', surname: '', dependant_relationship: '', date_of_birth: '', gender: '', id_number: '', dependant_code: `0${dependants.value.length + 1}` }
  } catch (e) {
    console.error(e)
  } finally {
    saving.value = false
  }
}

function startEndEmployer(eh) {
  endingEmployer.value = eh
  endEmployerData.value = { end_date: '', employment_status: 'RESIGNED', termination_reason: '' }
  showEndEmployerModal.value = true
}

async function submitAssignEmployer() {
  saving.value = true
  try {
    await api.post('/member-employer-history', {
      scheme_id: member.value.scheme_id,
      member_id: parseInt(memberId),
      employer_group_id: parseInt(newEmployer.value.employer_group_id),
      effective_date: newEmployer.value.effective_date,
      employment_status: 'ACTIVE',
      notes: newEmployer.value.notes || null,
    })
    showEmployerModal.value = false
    newEmployer.value = { employer_group_id: '', effective_date: '', notes: '' }
    const res = await api.get('/member-employer-history', { params: { member_id: memberId } })
    employerHistory.value = res.data
  } catch (e) {
    console.error(e)
  } finally {
    saving.value = false
  }
}

async function submitEndEmployer() {
  if (!endingEmployer.value) return
  saving.value = true
  try {
    await api.patch(`/member-employer-history/${endingEmployer.value.id}`, {
      end_date: endEmployerData.value.end_date,
      employment_status: endEmployerData.value.employment_status,
      termination_reason: endEmployerData.value.termination_reason || null,
    })
    showEndEmployerModal.value = false
    endingEmployer.value = null
    const res = await api.get('/member-employer-history', { params: { member_id: memberId } })
    employerHistory.value = res.data
  } catch (e) {
    console.error(e)
  } finally {
    saving.value = false
  }
}

async function loadHistory() {
  const r = await api.get(`/members/${memberId}/history`)
  history.value = r.data
}

async function loadNominees() {
  try {
    const res = await api.get('/beneficiary-nomination', { params: { member_id: memberId } })
    nominees.value = res.data
  } catch (e) {
    console.error('Failed to load nominees:', e)
  }
}

function startNominateBeneficiary() {
  tempNominees.value = nominees.value.map(n => ({ ...n }))
  // Ensure we have at least one empty nominee if list is empty
  if (tempNominees.value.length === 0) {
    tempNominees.value.push({ full_name: '', id_number: '', relationship: 'OTHER', allocation_pct: 0, member_id: parseInt(memberId) })
  }
  nomineeError.value = ''
  showNomineeModal.value = true
}

function addTempNominee() {
  if (tempNominees.value.length < 4) {
    tempNominees.value.push({ full_name: '', id_number: '', relationship: 'OTHER', allocation_pct: 0, member_id: parseInt(memberId) })
  }
}

function removeTempNominee(index) {
  tempNominees.value.splice(index, 1)
}

const tempNomineesTotal = computed(() => {
  return tempNominees.value.reduce((sum, n) => sum + (parseInt(n.allocation_pct) || 0), 0)
})

async function submitNominees() {
  if (tempNomineesTotal.value !== 100 && tempNomineesTotal.value !== 0) {
    nomineeError.value = 'Total allocation must be exactly 100% (or 0% if removing all).'
    return
  }

  saving.value = true
  nomineeError.value = ''
  try {
    // Filter out empty rows if any (though we should probably validate they are filled if percentage > 0)
    const payload = tempNominees.value.filter(n => n.full_name && n.id_number)
    
    await api.put(`/beneficiary-nomination/sync/${memberId}`, payload)
    await loadNominees()
    showNomineeModal.value = false
  } catch (e) {
    nomineeError.value = e.response?.data?.detail || 'Failed to save nominees'
  } finally {
    saving.value = false
  }
}

function toggleIdReveal(id) {
  if (revealedIdNumbers.value.has(id)) {
    revealedIdNumbers.value.delete(id)
  } else {
    revealedIdNumbers.value.add(id)
  }
}

function maskIdNumber(idNumber) {
  if (!idNumber) return ''
  return idNumber.substring(0, 2) + '*******' + idNumber.substring(idNumber.length - 4)
}

async function loadContributions(year) {
  contributionLoading.value = true
  try {
    const r = await api.get(`/members/${memberId}/contributions`, { params: { year } })
    contributionMonths.value = r.data.months
    nextCollection.value = r.data.next_collection
  } catch (e) {
    console.error(e)
  } finally {
    contributionLoading.value = false
  }
}

async function changeContributionYear(year) {
  contributionYear.value = year
  await loadContributions(year)
}

onMounted(async () => {
  loading.value = true
  try {
    const mRes = await api.get(`/members/${memberId}`)
    member.value = mRes.data
    statusChange.value.status = member.value.status
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }

  // Phase 2: load remaining tab data in background — doesn't block render
  Promise.all([
    api.get(`/members/${memberId}/dependants`).then(r => { dependants.value = r.data }),
    api.get(`/members/${memberId}/benefits`).then(r => { benefits.value = r.data }),
    api.get(`/members/${memberId}/communication-preferences`).then(r => {
      communicationPreferences.value = clonePreferences(r.data.preferences)
      originalCommunicationPreferences.value = clonePreferences(r.data.preferences)
    }).catch(() => {}),
    api.get(`/members/${memberId}/history`).then(r => { history.value = r.data }),
    api.get('/claims', { params: { member_id: memberId, page_size: 10 } }).then(r => { memberClaims.value = r.data.items }),
    api.get('/authorisations', { params: { member_id: memberId, page_size: 10 } }).then(r => { memberAuths.value = r.data.items }),
    api.get(`/members/${memberId}/benefit-balance`).then(r => { benefitBalances.value = r.data }).catch(() => {}),
    api.get('/chronic-registrations', { params: { member_id: memberId, page_size: 20 } }).then(r => { cdlRegistrations.value = r.data.items || [] }).catch(() => {}),
    api.get(`/underwriting/members/${memberId}`).then(r => { underwritingDecision.value = r.data }).catch(() => {}),
    api.get(`/members/${memberId}/contributions`, { params: { year: contributionYear.value } }).then(r => { contributionMonths.value = r.data.months; nextCollection.value = r.data.next_collection }).catch(() => {}),
    api.get('/beneficiary-nomination', { params: { member_id: memberId } }).then(r => { nominees.value = r.data }).catch(() => {}),
  ]).catch(() => {})
})
</script>
