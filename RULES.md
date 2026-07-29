# Frontend Rules — SA Healthcare Admin

> Read before writing code. Follow without exception. When in doubt, read an existing view file for the pattern.

## Hard Constraints

1. **No PII/PHI in console** — never log member names, ID numbers, or health data.
2. **All HTTP goes through `src/utils/api.js`** — no raw fetch, no second Axios instance. It handles auth tokens and refresh automatically.
3. **No hardcoded hex for brand colours** — use `primary-*` Tailwind classes. They resolve to CSS variables the branding system swaps per scheme at runtime.
4. **No unprotected routes** — every page under AppShell has `requiresAuth`. Login is `requiresGuest`. No exceptions.
5. **Money displays use `formatCents()`** — backend sends cents as `int`. Never divide by 100 inline.
6. **No Options API, no TypeScript** — `<script setup>` with Composition API, JavaScript only.
7. **List pages use a "View" button** — not clickable rows, not chevrons. Keep it consistent.

## Stack

Vue 3.4 (`<script setup>`), Vite 5, Pinia 2, Vue Router 4, Axios, Tailwind CSS 3, Chart.js + vue-chartjs, @heroicons/vue. All JavaScript — no TypeScript.

## Structure

```
src/
├── components/    # Shared across 3+ views only (AppShell, Breadcrumb, BrandingPanel, MemberSearchInput)
├── views/         # Page-level components (~54 files) — self-contained, own data loading
├── stores/        # Pinia: auth.js (login/tokens/scheme), branding.js (palette CSS vars)
├── utils/api.js   # Axios instance + formatCents, formatDate, statusBadgeClass
├── router/        # Route definitions + auth guard
└── assets/main.css # Tailwind base + component-layer classes (btn-primary, card, form-input, badge-*)
```

## Key Patterns

**Pages are self-contained.** Each view loads its own data, manages its own state. No shared composables for data fetching. Don't extract to `components/` unless used in 3+ views.

**Data loading** — every page follows: `loading = ref(true)`, fetch in `try/finally`, `onMounted(load)`. Search uses 300ms debounce. Pagination: `page` (1-based) + `page_size` params.

**Modals** — controlled by a `ref(false)` boolean. Fixed overlay + centered card. Save button shows loading text + disabled state. Delete modals include "cannot be undone" warning.

**Stores** — Composition API syntax (`defineStore('name', () => { ... })`). Auth store manages full lifecycle: login, scheme picker (TPA/multi-scheme), token refresh, logout. Branding store injects CSS vars on `:root`.

**Routing** — all authenticated routes are lazy-loaded children of `/` (which renders `AppShell.vue`). Auth guard in `beforeEach` checks `sessionStorage.access_token` and inits auth store.

## Page Types

- **List page**: header + count → filter card → table (`bg-gray-50` header, `hover:bg-gray-50` rows) → pagination → create/edit modal.
- **Detail page**: breadcrumb → hero (avatar, name, status badge) → tabbed sections → inline edit toggle.
- **Dashboard**: KPI grid → charts (vue-chartjs Line/Doughnut) → recent items.

## Styling Rules

- `primary-*` for anything matching the scheme brand. `gray-*` for neutral.
- Use component-layer classes: `btn-primary`, `btn-secondary`, `btn-danger`, `card`, `form-input`, `form-label`, `badge-active`, `badge-pending`, etc.
- Tailwind utilities for layout (grid, flex, spacing). Responsive with `sm:`/`md:`/`lg:` (mobile-first).

## Adding a New Page

1. Create `src/views/<Name>View.vue` — follow the list/detail/form pattern from existing views
2. Add route to `router/index.js` as lazy-loaded child of AppShell
3. Add nav entry to `ALL_NAV_ITEMS` in `AppShell.vue` with role restrictions
4. Add page title to `PAGE_TITLES` in `AppShell.vue`
5. Use `api` for HTTP, `formatCents`/`formatDate` for display, `statusBadgeClass` for badges
6. Role strings must exactly match backend `Role` constants

## Auth & Multi-Scheme

Tokens in `sessionStorage`, managed by auth store only. Axios interceptor attaches Bearer token; on 401 tries refresh, then redirects to `/login`. TPA users see a scheme picker at login (pre_auth_token flow) and can switch schemes after login via `switchScheme()`.
