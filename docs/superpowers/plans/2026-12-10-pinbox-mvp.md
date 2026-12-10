# PinBox MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the PinBox MVP — a synchronized personal board replacing WhatsApp self-chat — with Supabase (Auth, PostgreSQL, RLS via MCP) and React + Vite + TypeScript + Tailwind CSS under the "Lienzo Arquitectónico de Puntos" aesthetic.

**Architecture:** Backend lives in a new Supabase project (`PinBox` in org `builderday`) with `public.categories` and `public.items` protected by strict `TO authenticated` RLS policies using `(select auth.uid()) = user_id`. Frontend is a React + Vite + TypeScript + Tailwind SPA with React Router (`/` Landing, `/login`, `/register`, `/board`), `AuthContext` managing session and automatic `"General"` category creation, a sticky-note category canvas on a dot-grid board, and a slide-over Category Drawer. **Part 3 (Realtime) is explicitly excluded until requested.**

**Tech Stack:** Supabase (MCP, Auth, PostgreSQL, RLS), React 19, Vite, TypeScript, Tailwind CSS v4, `react-router-dom`, `@supabase/supabase-js`, `lucide-react`, Vitest.

**Spec:** [2026-12-10-pinbox-mvp-design.md](file:///c:/Users/usuario/Repositorios%20GitHub/septimo/PinBox/docs/superpowers/specs/2026-12-10-pinbox-mvp-design.md)

## Global Constraints
- Spanish UI copy throughout; product name `PinBox`.
- No Supabase Realtime subscriptions or `supabase_realtime` publication changes (Part 3 is deferred).
- Craft floor: no eyebrow/kicker labels above headings, no one-sided borders on rounded boxes, no emoji as UI icons (`lucide-react` only), themed browser surfaces (`::selection`, `focus-visible`, scrollbars, `tabular-nums`).
- Every category on the board renders as a pinned paper note (solid top color band, subtle dog-ear corner, crisp contact shadow) over a dot-grid canvas (`#F7F7F5`).

## Review Focus
1. **Duplicate or missing `"General"` category on signup / first login**: If `signUp` or a page refresh happens mid-onboarding, the user must still have a `"General"` category without creating duplicates.
2. **Non-URL or mixed-text links in items**: An item like `"Banco: https://banco.com/acceso clave 123"` should extract `https://banco.com/acceso` cleanly for the "Abrir enlace" button without treating non-HTTP text or `javascript:` URLs as openable links.
3. **Empty / whitespace-only submissions**: Both QuickCaptureBar and CategoryDrawer direct input must ignore whitespace-only input and show clear feedback on errors.
4. **Cascade delete of a category with items**: Deleting a category that has items must warn the user and update both the board and open drawer state cleanly without dangling references.
5. **Sorting invariant**: Items inside a category must always stay sorted by `is_pinned DESC, created_at DESC` immediately after creating, pinning, or unpinning.

---

### Task 1: Provision Supabase Project, Schema, and RLS via MCP

**Files:**
- Create: `.env.local` (gitignored, with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`)
- Create: `.env.example`

**Interfaces:**
- Produces: Active Supabase project `PinBox` with `public.categories`, `public.items`, indexes, RLS policies, and generated TypeScript types.

- [ ] **Step 1:** Check existing projects with `list_projects` and create project `PinBox` in org `otlstslwtfcjfjcunixh` (`us-east-1`). Poll `get_project` until `ACTIVE_HEALTHY`.
- [ ] **Step 2:** Apply initial migration `create_pinbox_schema` creating `public.categories`, `public.items`, indexes (`idx_categories_user_id`, `idx_items_user_id`, `idx_items_category_sort`), enabling RLS, and adding `SELECT`, `INSERT`, `UPDATE`, `DELETE` policies for `authenticated` using `(select auth.uid()) = user_id` (plus category ownership check on `items` INSERT/UPDATE).
- [ ] **Step 3:** Run `get_advisors` (security & performance) and fix any findings.
- [ ] **Step 4:** Fetch `get_project_url`, `get_publishable_keys`, and `generate_typescript_types`.

---

### Task 2: Scaffold React + Vite + TypeScript + Tailwind + Vitest Project

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`, `src/main.tsx`, `.gitignore`, `.env.example`, `.env.local`
- Create: `src/types/database.ts`, `src/lib/supabase.ts`

**Interfaces:**
- Produces: `supabase` client (`src/lib/supabase.ts`), `Category`, `Item`, `CategoryWithCount` types (`src/types/database.ts`).

- [ ] **Step 1:** Initialize Vite React-TS app and install `@supabase/supabase-js`, `react-router-dom`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`.
- [ ] **Step 2:** Configure Google Fonts (`Bricolage Grotesque`, `Source Sans 3`, `JetBrains Mono`) in `index.html` and design tokens + dot-grid + sticky-note dog-ear + browser surface styling in `src/index.css`.
- [ ] **Step 3:** Write `src/types/database.ts` (from Supabase MCP types) and `src/lib/supabase.ts`.
- [ ] **Step 4:** Verify `npm run build` succeeds.

---

### Task 3: Core Utilities (URL extraction & Item sorting) with TDD

**Files:**
- Create: `src/utils/links.ts`
- Create: `src/utils/items.ts`
- Test: `src/utils/links.test.ts`, `src/utils/items.test.ts`

**Interfaces:**
- Produces:
  - `extractFirstHttpUrl(content: string): string | null`
  - `sortItems(items: Item[]): Item[]`
  - `ensureGeneralCategoryName(categories: Category[]): boolean`

- [ ] **Step 1:** Write failing unit tests for `extractFirstHttpUrl` (pure URL, URL embedded in text, trailing punctuation stripped, rejects `javascript:` / plain text) and `sortItems` (pinned first, newest first within each group, immutable).
- [ ] **Step 2:** Run `npx vitest run` and confirm tests fail.
- [ ] **Step 3:** Implement `src/utils/links.ts` and `src/utils/items.ts`.
- [ ] **Step 4:** Run `npx vitest run` and confirm all tests pass.

---

### Task 4: Authentication Context, Protected Routes, Landing Page, and Auth Pages

**Files:**
- Create: `src/context/AuthContext.tsx`
- Create: `src/components/ProtectedRoute.tsx`
- Create: `src/pages/LandingPage.tsx`
- Create: `src/pages/AuthPage.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `supabase` (`src/lib/supabase.ts`)
- Produces: `useAuth()` hook exposing `{ user, session, loading, signIn, signUp, signOut }`, routes `/`, `/login`, `/register`, `/board`.

- [ ] **Step 1:** Build `AuthContext.tsx` with session persistence, `onAuthStateChange`, `signIn`, `signOut`, and `signUp` that automatically creates the `"General"` (`#3b82f6`) category when a new user registers.
- [ ] **Step 2:** Build `ProtectedRoute.tsx` redirecting unauthenticated users to `/login`.
- [ ] **Step 3:** Build `LandingPage.tsx` on the dot-grid canvas with PinBox positioning, 3 tactile sticky-note examples (*General*, *Datos Bancarios*, *Links por leer*), and CTAs to `/register` and `/login` (or `/board` if signed in).
- [ ] **Step 4:** Build `AuthPage.tsx` handling both Login and Register modes with friendly Spanish errors and loading states.

---

### Task 5: El Pizarrón, Sticky Category Cards, Quick Capture Bar, and Category Drawer

**Files:**
- Create: `src/constants/colors.ts`
- Create: `src/components/QuickCaptureBar.tsx`
- Create: `src/components/StickyCategoryCard.tsx`
- Create: `src/components/NewCategoryModal.tsx`
- Create: `src/components/ItemRow.tsx`
- Create: `src/components/CategoryDrawer.tsx`
- Create: `src/pages/BoardPage.tsx`

**Interfaces:**
- Consumes: `useAuth`, `supabase`, `extractFirstHttpUrl`, `sortItems`.
- Produces: Full interactive PinBox board and slide-over category drawer (no Realtime).

- [ ] **Step 1:** Create curated Japanese stationery color palette in `src/constants/colors.ts`.
- [ ] **Step 2:** Build `QuickCaptureBar.tsx` (`"Suelta un link, dato o nota rápida..."`, category dropdown defaulting to `"General"`, `"Guardar"` button, Enter submit, success feedback).
- [ ] **Step 3:** Build `StickyCategoryCard.tsx` (solid top color band, subtle center pin mark, crisp dog-ear folded corner, contact shadow, category name, monospace note count, pinned badge, hover lift).
- [ ] **Step 4:** Build `NewCategoryModal.tsx` for creating new categories with name + curated swatches + custom hex input.
- [ ] **Step 5:** Build `ItemRow.tsx` (pinned tint & pin icon without one-sided border, monospace link/data styling, Pin/Unpin, Copy to clipboard with `"Copiado"` feedback, Open link button for HTTP(S) URLs, Delete).
- [ ] **Step 6:** Build `CategoryDrawer.tsx` (slide-over right panel keeping the board visible behind, direct entry bar `"Agregar directamente a [Nombre]..."` + `"Agregar"`, sorted list, empty state, category delete with confirmation).
- [ ] **Step 7:** Assemble `BoardPage.tsx` with automatic `"General"` safeguard if a signed-in user somehow has 0 categories, clean loading/error states, and full CRUD synced with Supabase.

---

### Task 6: Verification (Tests, Build, Live Browser QA, and Git Commit)

- [ ] **Step 1:** Run `npx vitest run` and `npm run build` — verify zero errors.
- [ ] **Step 2:** Start dev server and inspect the live app via browser subagent (Landing, Register/Login, Board sticky notes, Quick Capture, New Category, Category Drawer, Pin/Copy/Open/Delete).
- [ ] **Step 3:** Write `DESIGN.md` documenting the built visual system and verify `git status` is clean (no `.env.local` tracked).
