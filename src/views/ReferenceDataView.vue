<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-lg font-semibold text-gray-900">Reference Data</h2>
      <p class="text-sm text-gray-500">Manage industry-wide code tables used across all schemes</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <router-link
        v-for="item in tiles"
        :key="item.to"
        :to="item.to"
        class="card p-5 hover:shadow-md transition-shadow group"
      >
        <div class="flex items-start space-x-4">
          <div class="flex-shrink-0 h-10 w-10 rounded-lg bg-primary-100 flex items-center justify-center group-hover:bg-primary-200 transition-colors">
            <component :is="item.icon" class="h-5 w-5 text-primary-700" />
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-gray-900">{{ item.title }}</p>
            <p class="text-xs text-gray-500 mt-1">{{ item.description }}</p>
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup>
const IcdIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>` }
const TariffIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>` }
const NappiIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>` }
const RejectionIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>` }
const DisciplineIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>` }
const TerminationIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7a4 4 0 11-8 0 4 4 0 018 0zM9 14a6 6 0 00-6 6v1h12v-1a6 6 0 00-6-6zM21 12h-6" /></svg>` }

const tiles = [
  {
    to: '/reference-data/icd10',
    title: 'ICD-10 Codes',
    description: 'Diagnosis codes with PMB and CDL flags',
    icon: IcdIcon,
  },
  {
    to: '/reference-data/tariffs',
    title: 'Tariff Codes',
    description: 'NHRPL procedure and service codes',
    icon: TariffIcon,
  },
  {
    to: '/reference-data/nappi',
    title: 'NAPPI Codes',
    description: 'Pharmaceutical product codes and schedules',
    icon: NappiIcon,
  },
  {
    to: '/reference-data/rejection-codes',
    title: 'Rejection Codes',
    description: 'Claim rejection reason codes by category',
    icon: RejectionIcon,
  },
  {
    to: '/reference-data/discipline-codes',
    title: 'Discipline Codes',
    description: 'BHF standard provider discipline codes',
    icon: DisciplineIcon,
  },
  {
    to: '/reference-data/termination-reasons',
    title: 'Termination Reasons',
    description: 'Dependant termination reasons for CMS',
    icon: TerminationIcon,
  },
]
</script>
