# SA Healthcare Administration Platform — Frontend

A modern, responsive, and feature-rich administrative dashboard for healthcare medical schemes. Built with **Vue 3**, **Vite**, and **Tailwind CSS**, this frontend provides a seamless interface for managing members, claims, authorisations, and scheme-specific configurations.

## 🏗️ Architecture Overview

The frontend is a Single Page Application (SPA) designed to interface with a sophisticated FastAPI-based adjudication engine. It leverages a modular component architecture for maintainability and scalability.

- **Framework**: Vue 3 (Composition API)
- **State Management**: Pinia (Modules for Auth and Branding)
- **Routing**: Vue Router with Navigation Guards for RBAC
- **Styling**: Tailwind CSS with PostCSS
- **Data Visualisation**: Chart.js for financial and operational reporting

## 🚀 Key Frontend Features

### 🎨 Dynamic Multi-Scheme Branding
- **Runtime Theming**: Fetches scheme-specific branding (colors, logos, names) upon login.
- **Persistent State**: Branding preferences are managed via Pinia and persisted across sessions.

### 📋 Operations Management
- **Claims Dashboard**: Interactive views for monitoring the 7-stage adjudication pipeline.
- **Authorisation Engine**: Streamlined workflows for hospital and chronic pre-authorisation requests.
- **Member 360 View**: Comprehensive member management including family trees, benefit tracking, and SA ID validation.

### ⚙️ Scheme Administration
- **Plan Configuration**: UI for managing complex benefit options and contribution rates.
- **Reference Data**: Searchable interfaces for ICD-10, NAPPI, and Tariff code clinical datasets.
- **Network Management**: Tools for configuring Designated Service Providers (DSP) and network rules.

### 🔐 Security & Compliance
- **Role-Based Access Control (RBAC)**: Interface adaptively shows/hides functionality based on 6 distinct functional roles.
- **Audit Visibility**: UI components for viewing immutable system logs and dispute trails.

## 📂 Project Structure

```text
src/
├── assets/         # Global styles and static assets
├── components/     # Reusable UI components (Breadcrumbs, Branding, etc.)
├── router/         # Vue Router configuration and RBAC guards
├── stores/         # Pinia state stores (Auth, Branding)
├── utils/          # API interceptors and formatting helpers
└── views/          # Page components (Dashboard, Members, Claims, etc.)
    └── admin/      # Governance and statutory reporting views
```

## 🛠️ Technical Stack

- **Core**: [`vue`](https://vuejs.org/), [`vue-router`](https://router.vuejs.org/), [`pinia`](https://pinia.vuejs.org/)
- **Build**: [`vite`](https://vitejs.dev/)
- **UI/UX**: [`tailwindcss`](https://tailwindcss.com/), [`@heroicons/vue`](https://heroicons.com/)
- **Charts**: [`chart.js`](https://www.chartjs.org/), [`vue-chartjs`](https://vue-chartjs.org/)
- **Utilities**: [`axios`](https://axios-http.com/), [`@vueuse/core`](https://vueuse.org/), [`date-fns`](https://date-fns.org/)

## 💻 Local Development

### Prerequisites
- **Node.js**: v18.x or later
- **Backend API**: This frontend expects a running instance of the [Healthcare Admin Backend](https://github.com/your-repo/backend) at `http://localhost:8000`.

### Setup
1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start Development Server**:
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:5173`.

3. **Backend Proxy**:
   Vite is configured to proxy `/api` requests to `http://localhost:8000`. This can be adjusted in `vite.config.js`.

### Production Build
```bash
npm run build
```

## 🌐 Deployment

This project is optimised for **Vercel**. 

- **Routing**: The `vercel.json` ensures all frontend routes are handled by `index.html`.
- **API Rewrites**: In production, API calls are automatically routed to the production backend environment.

---
*Note: This project was originally part of a monorepo and has been decoupled to focus on the frontend delivery.*
