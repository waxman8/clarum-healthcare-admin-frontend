<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-lg font-semibold text-gray-900">Employers & Groups</h2>
      <p class="text-sm text-gray-500">Manage employer groups and payroll deduction sources</p>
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
const EmployerIcon = { template: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>` }

const tiles = [
  {
    to: '/employers/groups',
    title: 'Employer Groups',
    description: 'Group purchasers and payroll deduction sources',
    icon: EmployerIcon,
  },
]
</script>
