import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { usePortalAuthStore } from '@/stores/portalAuth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/portal/login',
    name: 'PortalLogin',
    component: () => import('@/portal/views/PortalLoginView.vue'),
    meta: { requiresPortalGuest: true },
  },
  {
    path: '/portal',
    component: () => import('@/portal/PortalShell.vue'),
    meta: { requiresPortalAuth: true },
    children: [
      {
        path: '',
        redirect: '/portal/dashboard',
      },
      {
        path: 'dashboard',
        name: 'PortalDashboard',
        component: () => import('@/portal/views/PortalDashboardView.vue'),
      },
      {
        path: 'benefits',
        name: 'PortalBenefits',
        component: () => import('@/portal/views/PortalBenefitsView.vue'),
      },
      {
        path: 'claims',
        name: 'PortalClaims',
        component: () => import('@/portal/views/PortalClaimsView.vue'),
      },
    ],
  },
  {
    path: '/password-reset-request',
    name: 'PasswordResetRequest',
    component: () => import('@/views/PasswordResetRequestView.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/password-reset',
    name: 'PasswordReset',
    component: () => import('@/views/PasswordResetView.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/',
    component: () => import('@/components/AppShell.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('@/views/DashboardView.vue'),
      },
      {
        path: 'members',
        name: 'Members',
        component: () => import('@/views/MembersView.vue'),
      },
      {
        path: 'members/:id',
        name: 'MemberDetail',
        component: () => import('@/views/MemberDetailView.vue'),
      },
      {
        path: 'members/:memberId/dependants/:dependantId',
        name: 'DependantDetail',
        component: () => import('@/views/DependantDetailView.vue'),
      },
      {
        path: 'members/:id/consents',
        name: 'MemberConsents',
        component: () => import('@/views/MemberConsentsView.vue'),
      },
      {
        path: 'authorisations',
        name: 'Authorisations',
        component: () => import('@/views/AuthorisationsView.vue'),
      },
      {
        path: 'authorisations/:id',
        name: 'AuthorisationDetail',
        component: () => import('@/views/AuthorisationDetailView.vue'),
      },
      {
        path: 'claims',
        name: 'Claims',
        component: () => import('@/views/ClaimsView.vue'),
      },
      {
        path: 'claims/:id',
        name: 'ClaimDetail',
        component: () => import('@/views/ClaimDetailView.vue'),
      },
      {
        path: 'providers',
        name: 'Providers',
        component: () => import('@/views/ProvidersView.vue'),
      },
      {
        path: 'providers/:id',
        name: 'ProviderDetail',
        component: () => import('@/views/ProviderDetailView.vue'),
      },
      {
        path: 'call-centre',
        name: 'CallCentre',
        component: () => import('@/views/CallCentreView.vue'),
      },
      {
        path: 'finance',
        name: 'Finance',
        component: () => import('@/views/FinanceView.vue'),
      },
      {
        path: 'reports',
        name: 'Reports',
        component: () => import('@/views/ReportsView.vue'),
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/SettingsView.vue'),
      },
      {
        path: 'contribution-calculator',
        name: 'ContributionCalculator',
        component: () => import('@/views/ContributionCalculatorView.vue'),
      },
      {
        path: 'chronic',
        name: 'ChronicRegistrations',
        component: () => import('@/views/ChronicRegistrationView.vue'),
      },
      {
        path: 'chronic/:id',
        name: 'ChronicRegistrationDetail',
        component: () => import('@/views/ChronicRegistrationDetailView.vue'),
      },
      {
        path: 'disputes',
        name: 'Disputes',
        component: () => import('@/views/DisputesView.vue'),
      },
      {
        path: 'recovery-cases',
        name: 'RecoveryCases',
        component: () => import('@/views/RecoveryCasesListView.vue'),
        meta: { roles: ['super_admin', 'scheme_admin', 'claims_processor', 'finance_officer'] },
      },
      {
        path: 'recovery-cases/:id',
        name: 'RecoveryCaseDetail',
        component: () => import('@/views/RecoveryCaseDetailView.vue'),
        meta: { roles: ['super_admin', 'scheme_admin', 'claims_processor', 'finance_officer'] },
      },
      // ── Underwriting ─────────────────────────────────────────────────────
      {
        path: 'underwriting',
        name: 'Underwriting',
        component: () => import('@/views/UnderwritingView.vue'),
      },
      {
        path: 'underwriting/new',
        name: 'UnderwritingNew',
        component: () => import('@/views/UnderwritingNewView.vue'),
      },
      {
        path: 'underwriting/questionnaire',
        name: 'UnderwritingQuestionnaire',
        component: () => import('@/views/UnderwritingQuestionnaireView.vue'),
      },
      {
        path: 'underwriting/preview',
        name: 'UnderwritingPreview',
        component: () => import('@/views/UnderwritingPreviewView.vue'),
      },
      {
        path: 'underwriting/:id',
        name: 'UnderwritingDetail',
        component: () => import('@/views/UnderwritingDetailView.vue'),
      },
      // ── Scheme Governance ──────────────────────────────────────────────
      {
        path: 'governance',
        name: 'Governance',
        component: () => import('@/views/admin/GovernanceView.vue'),
      },
      {
        path: 'governance/trustees',
        name: 'Trustees',
        component: () => import('@/views/admin/TrusteeView.vue'),
      },
      {
        path: 'governance/principal-officer',
        name: 'PrincipalOfficer',
        component: () => import('@/views/admin/PrincipalOfficerView.vue'),
      },
      {
        path: 'governance/administrator',
        name: 'Administrator',
        component: () => import('@/views/admin/AdministratorView.vue'),
      },
      {
        path: 'governance/mco',
        name: 'ManagedCareOrganisation',
        component: () => import('@/views/admin/ManagedCareOrganisationView.vue'),
      },
      {
        path: 'governance/external-auditor',
        name: 'ExternalAuditor',
        component: () => import('@/views/admin/ExternalAuditorView.vue'),
      },
      {
        path: 'governance/actuary',
        name: 'StatutoryActuary',
        component: () => import('@/views/admin/StatutoryActuaryView.vue'),
      },
      {
        path: 'governance/compliance-officer',
        name: 'ComplianceOfficer',
        component: () => import('@/views/admin/ComplianceOfficerView.vue'),
      },
      {
        path: 'governance/information-officer',
        name: 'InformationOfficer',
        component: () => import('@/views/admin/InformationOfficerView.vue'),
      },
      // ── Employers ─────────────────────────────────────────────────────
      {
        path: 'employers',
        name: 'Employers',
        component: () => import('@/views/admin/EmployersView.vue'),
      },
      {
        path: 'employers/groups',
        name: 'EmployerGroups',
        component: () => import('@/views/admin/EmployerGroupView.vue'),
      },
      // ── Intermediaries (Brokers) ────────────────────────────────────────
      {
        path: 'intermediaries',
        name: 'Intermediaries',
        component: () => import('@/views/admin/IntermediariesView.vue'),
      },
      {
        path: 'intermediaries/brokerages',
        name: 'Brokerages',
        component: () => import('@/views/admin/BrokerageView.vue'),
      },
      {
        path: 'intermediaries/brokers',
        name: 'Brokers',
        component: () => import('@/views/admin/BrokerView.vue'),
      },
      {
        path: 'intermediaries/commission-scales',
        name: 'CommissionScales',
        component: () => import('@/views/admin/BrokerCommissionScaleView.vue'),
      },
      {
        path: 'intermediaries/appointments',
        name: 'BrokerAppointments',
        component: () => import('@/views/admin/BrokerAppointmentView.vue'),
      },
      // ── Reference Data ──────────────────────────────────────────────────
      {
        path: 'reference-data',
        name: 'ReferenceData',
        component: () => import('@/views/ReferenceDataView.vue'),
      },
      {
        path: 'reference-data/icd10',
        name: 'ICD10Codes',
        component: () => import('@/views/ICD10CodesView.vue'),
      },
      {
        path: 'reference-data/tariffs',
        name: 'TariffCodes',
        component: () => import('@/views/TariffCodesView.vue'),
      },
      {
        path: 'reference-data/nappi',
        name: 'NappiCodes',
        component: () => import('@/views/NappiCodesView.vue'),
      },
      {
        path: 'reference-data/rejection-codes',
        name: 'RejectionCodes',
        component: () => import('@/views/RejectionCodesView.vue'),
      },
      {
        path: 'reference-data/discipline-codes',
        name: 'DisciplineCodes',
        component: () => import('@/views/DisciplineCodesView.vue'),
      },
      // ── Plan Configuration ───────────────────────────────────────────────
      {
        path: 'plan-config',
        name: 'PlanConfig',
        component: () => import('@/views/PlanConfigView.vue'),
      },
      {
        path: 'plan-config/plans',
        name: 'PlanOptions',
        component: () => import('@/views/PlanOptionsView.vue'),
      },
      {
        path: 'plan-config/benefit-limits',
        name: 'BenefitLimits',
        component: () => import('@/views/BenefitLimitsView.vue'),
      },
      {
        path: 'plan-config/contribution-rates',
        name: 'ContributionRates',
        component: () => import('@/views/ContributionRatesView.vue'),
      },
      {
        path: 'plan-config/copayment-rules',
        name: 'CopaymentRules',
        component: () => import('@/views/CopaymentRulesView.vue'),
      },
      {
        path: 'plan-config/formulary',
        name: 'Formulary',
        component: () => import('@/views/FormularyView.vue'),
      },
      {
        path: 'plan-config/provider-networks',
        name: 'ProviderNetworks',
        component: () => import('@/views/ProviderNetworksView.vue'),
      },
      {
        path: 'users',
        name: 'UsersList',
        component: () => import('@/views/UsersListView.vue'),
        meta: { roles: ['super_admin'] },
      },
      {
        path: 'users/:id',
        name: 'UserDetail',
        component: () => import('@/views/UserDetailView.vue'),
        meta: { roles: ['super_admin'] },
      },
      {
        path: 'audit-log',
        name: 'AuditLog',
        component: () => import('@/views/AuditLogListView.vue'),
        meta: { roles: ['super_admin', 'scheme_admin'] },
      },
      {
        path: 'account-security',
        name: 'AccountSecurity',
        component: () => import('@/views/AccountSecurityView.vue'),
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const portalAuthStore = usePortalAuthStore()

  if (!authStore.user && sessionStorage.getItem('access_token')) {
    await authStore.init()
  }

  if (!portalAuthStore.member && sessionStorage.getItem('portal_token')) {
    await portalAuthStore.init()
  }

  if (to.meta.requiresPortalAuth && !portalAuthStore.isAuthenticated) {
    next('/portal/login')
  } else if (to.meta.requiresPortalGuest && portalAuthStore.isAuthenticated) {
    next('/portal/dashboard')
  } else if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next('/login')
  } else if (to.meta.requiresGuest && authStore.isAuthenticated) {
    next('/')
  } else if (to.meta.roles && (!authStore.user || !to.meta.roles.includes(authStore.user.role))) {
    next('/')
  } else {
    next()
  }
})

export default router
