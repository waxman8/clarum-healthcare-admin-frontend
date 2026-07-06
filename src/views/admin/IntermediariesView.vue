<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-lg font-semibold text-gray-900">Intermediaries (Brokers)</h2>
      <p class="text-sm text-gray-500">Manage brokerages, individual brokers, commission scales, and member appointments</p>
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
const BrokerageIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>` }
const BrokerIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>` }
const CommissionIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>` }
const AppointmentIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>` }

const tiles = [
  {
    to: '/intermediaries/brokerages',
    title: 'Brokerages (FSP)',
    description: 'FSCA-licensed financial service providers',
    icon: BrokerageIcon,
  },
  {
    to: '/intermediaries/brokers',
    title: 'Brokers',
    description: 'Individual accredited broker representatives',
    icon: BrokerIcon,
  },
  {
    to: '/intermediaries/commission-scales',
    title: 'Commission Scales',
    description: 'Statutory max commission per member per month',
    icon: CommissionIcon,
  },
  {
    to: '/intermediaries/appointments',
    title: 'Broker Appointments',
    description: 'Member-to-broker allocation and servicing',
    icon: AppointmentIcon,
  },
]
</script>
