<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-lg font-semibold text-gray-900">Scheme Governance</h2>
      <p class="text-sm text-gray-500">Manage trustees, officers, and service providers appointed to the scheme</p>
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
const BoardIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>` }
const OfficerIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>` }
const BuildingIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>` }
const ShieldIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>` }
const ClipboardIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>` }
const ChartIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>` }
const LockIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>` }
const SearchIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>` }

const tiles = [
  {
    to: '/governance/trustees',
    title: 'Board of Trustees',
    description: 'Elected and appointed trustees with vetting status',
    icon: BoardIcon,
  },
  {
    to: '/governance/principal-officer',
    title: 'Principal Officer',
    description: 'CEO / accounting officer appointed by the Board',
    icon: OfficerIcon,
  },
  {
    to: '/governance/administrator',
    title: 'Administrator',
    description: 'CMS-accredited administration company',
    icon: BuildingIcon,
  },
  {
    to: '/governance/mco',
    title: 'Managed Care Organisation',
    description: 'Accredited managed-care providers and programmes',
    icon: ShieldIcon,
  },
  {
    to: '/governance/external-auditor',
    title: 'External Auditor',
    description: 'Statutory auditor and engagement tracking',
    icon: SearchIcon,
  },
  {
    to: '/governance/actuary',
    title: 'Statutory Actuary',
    description: 'Actuarial appointments and certifications',
    icon: ChartIcon,
  },
  {
    to: '/governance/compliance-officer',
    title: 'Compliance Officer',
    description: 'Regulatory compliance monitoring',
    icon: ClipboardIcon,
  },
  {
    to: '/governance/information-officer',
    title: 'Information Officer (POPIA)',
    description: 'POPIA-designated officer per scheme',
    icon: LockIcon,
  },
]
</script>
