
# Checklist: Integrating New UI into Existing Frontend

This checklist provides a detailed, step-by-step guide for implementing Option 1 from the architectural plan: integrating the new UI components into the existing frontend application while preserving the current business logic and data persistence layers.

## Phase 1: Preparation & File Migration

- [*] **1.1. Backup Project:** Before starting, create a backup of the entire `httprest.dev` project directory or commit all current changes to a new git branch.
- [*] **1.2. Install New Dependencies:**
    - [*] Review `UI/package.json` and identify dependencies not present in `frontend/package.json` (e.g., `lucide-vue-next`).
    - [*] In the `frontend` directory, run `npm install` to add the missing dependencies.
- [*] **1.3. Copy UI Assets:**
    - [*] Copy the component files from `UI/src/components` to `frontend/src/components`.
    - [*] Copy any public assets from `UI/public` (like `logo-small.png`) to `frontend/public` if they are not already present.
- [*] **1.4. Copy Type Definitions:**
    - [*] Copy the type definitions from `UI/src/types/index.ts` to `frontend/src/types/`. This will help with adapting the components.

## Phase 2: Core Integration

- [*] **2.1. Create a Tab Management Store:**
    - [ ] Create a new Pinia store file: `frontend/src/stores/tabsStore.ts`.
    - [ ] This store will manage the state of open tabs, including an array of `tabs` and the `activeTabId`.
    - [ ] Implement actions in the store for `addTab`, `closeTab`, `setActiveTab`, and `updateTabState`.
- [*] **2.2. Replace Main Layout:**
    - [ ] Open `UI/src/App.vue` and copy its `<template>` section.
    - [ ] Paste the copied template into `frontend/src/components/layout/MainLayout.vue`, replacing its existing template.
    - [ ] Copy the `<script setup>` content from `UI/src/App.vue` to `MainLayout.vue`.
- [*] **2.3. Connect `MainLayout.vue` to Pinia Stores:**
    - [ ] Remove all local state `ref`s that are now managed by Pinia (e.g., `collections`, `history`, `environments`).
    - [ ] Import and instantiate `useDataStore`, `useRequestStore`, and the new `useTabsStore`.
    - [ ] Replace all direct data manipulations with calls to Pinia store getters and actions.
        - *Example:* Replace `collections.value` with `dataStore.collections`.
        - *Example:* Replace `handleCreateCollection()` logic with a call to `dataStore.createCollection(...)`.

## Phase 3: Component Adaptation

- [*] **3.1. Adapt `Sidebar.vue`:**
    - [ ] Modify the component to receive `collections` and `history` as props from `MainLayout.vue` (which gets them from `dataStore`).
    - [ ] Ensure the `@select-request` event handler in `MainLayout.vue` calls the `tabsStore.addTab` action.
- [*] **3.2. Adapt `Navbar.vue`:**
    - [ ] Modify the component to receive `environments` and `activeEnvironment` as props from `MainLayout.vue` (which gets them from `dataStore`).
    - [ ] Connect the environment-related event handlers (`@environment-create`, etc.) in `MainLayout.vue` to the corresponding `dataStore` actions.
    - [ ] Connect the theme toggle button to the `uiStore` to manage the application's theme.
- [*] **3.3. Adapt `TabBar.vue`:**
    - [ ] Modify the component to get `tabs` and `activeTabId` as props from `MainLayout.vue` (which gets them from `tabsStore`).
    - [ ] Connect the tab-related event handlers (`@tab-select`, `@tab-close`, etc.) in `MainLayout.vue` to the corresponding `tabsStore` actions.
- [*] **3.4. Adapt `RequestPanel.vue`:**
    - [ ] Modify the component to receive all its props (method, url, headers, etc.) from the active tab object in the `tabsStore` (via `MainLayout.vue`).
    - [ ] Change the event emitters (`@method-change`, etc.) to call the `tabsStore.updateTabState` action in `MainLayout.vue`.
    - [ ] **Crucially**, replace the `fetch` API call in the `@send-request` handler. Instead, call a `requestStore.sendRequest()` action. You will need to adapt `requestStore` to get the request details from the active tab in `tabsStore`.
- [*] **3.5. Adapt `ResponsePanel.vue`:**
    - [ ] Modify the component to receive the `response` and `isLoading` props from `MainLayout.vue`, which should source them from the `requestStore`'s execution state.

## Phase 4: Data Mapping & Cleanup

- [*] **4.1. Reconcile Data Structures:**
    - [*] Compare the data structures in `frontend/src/lib/db.ts` with those in `frontend/src/types/index.ts` (from the new UI).
    - [*] Create data mapping functions if necessary to ensure the data from `dataStore` fits the props expected by the new UI components. Pay close attention to the `collections` and `folders` structure.
- [*] **4.2. Remove Old Components:**
    - [*] Identify all the old, now unused, Vue components in `frontend/src/components`.
    - [*] Delete the identified component files.
- [*] **4.3. Prune Dependencies:**
    - [*] Review `frontend/package.json` and identify any dependencies that were only used by the old components (e.g., `shadcn-vue` if it's no longer used).
    - [*] Run `npm uninstall` for any identified unused dependencies.

## Phase 5: Verification & Testing

- [ ] **5.1. Run the Application:**
    - [ ] Start the development server using `npm run dev` in the `frontend` directory.
    - [ ] Verify that the application loads without any console errors.
- [ ] **5.2. Manual End-to-End Testing:**
    - [ ] Test all primary user flows:
        - [ ] Creating, updating, and deleting collections and requests.
        - [ ] Sending various types of HTTP requests (GET, POST, etc.).
        - [ ] Opening, closing, and switching between multiple tabs.
        - [ ] Creating and switching between environments.
        - [ ] Checking the request history.
- [ ] **5.3. Run Automated Checks:**
    - [ ] Execute the project's linter with `npm run lint` and fix any issues.
    - [ ] Execute the project's formatter with `npm run format`.
    - [ ] Run the unit tests with `npm run test:unit`. Update any tests that are broken due to the UI changes.
