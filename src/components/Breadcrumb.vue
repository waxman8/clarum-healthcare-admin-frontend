<template>
  <nav class="flex items-center space-x-1 text-sm mb-5" aria-label="Breadcrumb">
    <template v-for="(crumb, i) in crumbs" :key="i">
      <router-link
        v-if="crumb.to"
        :to="crumb.to"
        class="text-primary-600 hover:text-primary-800 font-medium transition-colors"
      >
        {{ crumb.label }}
      </router-link>
      <span v-else class="text-gray-500 font-medium">{{ crumb.label }}</span>

      <svg
        v-if="i < crumbs.length - 1"
        class="h-4 w-4 text-gray-400 flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
    </template>
  </nav>
</template>

<script setup>
defineProps({
  crumbs: {
    type: Array,
    required: true,
    // Each item: { label: String, to?: String }
    // Last item should have no `to` (it's the current page)
  },
})
</script>
