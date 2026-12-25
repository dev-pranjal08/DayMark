# Daymark — Beginner's Guide to the Project Build Cycle, Architecture & Tech Stack

Welcome! This guide explains **how Daymark was built**, **how all the pieces fit together**, and **why each technology was chosen** (plus what alternatives exist if you ever want to expand it). Everything is written in plain language so even a complete beginner can follow along.

---

## 1. What Daymark Is (In One Paragraph)

Daymark is a **local-first personal productivity web app** that runs entirely in your browser. It helps you:
- **Record daily work** (what you worked on, how long, focus rating, notes)
- **Manage a to-do list** (priorities, check/uncheck, inline editing, schedule directly to planner)
- **Time-block your day** in a visual planner with overlap detection and auto-logging to your work log
- **Track customizable habits** with flexible units (`min`, `hr`, `pages`, `ml`, `L`, `glasses`, `km`, `reps`, or custom), streaks, and multi-time reminders
- **Analyze your day** with a 0–100 productivity score, trend charts, 28-day heatmap, and actionable tips
- **Keep your data safe offline** using checksum-verified browser storage, automatic backups, JSON/CSV export, and an optional privacy PIN lock

---

## 2. The Full Project Building Cycle (Step by Step)

Real software projects are rarely finished in one giant leap. Daymark was built in clear stages, verifying each step before moving forward:

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ 1. Plan &    │───▶│ 2. Data Model│───▶│ 3. Pure Logic│───▶│ 4. Core UI   │
│    Scope     │    │  & Storage   │    │  & Math      │    │  & Views     │
└──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘
                                                                   │
┌──────────────┐    ┌──────────────┐    ┌──────────────┐           ▼
│ 8. Ship &    │◀───│ 7. Automated │◀───│ 6. Visual    │◀───┌──────────────┐
│    Document  │    │  & Visual QA │    │  Refinement  │    │ 5. Security  │
└──────────────┘    └──────────────┘    └──────────────┘    │  & Dual Theme│
                                                            └──────────────┘
```

### Stage 1: Planning & Deciding the Scope
- Listed the core user needs: Work Log, To-Do List, Daily Planner, Custom-Unit Habits, Multi-Time Reminders, and Visual Analytics.
- Decided **where data lives**: Since no cloud account/backend was chosen (Firebase setup was declined), the app was designed as **local-first** — fast, private, and works without login.
- Defined a clean **app shell**: left sidebar on laptop screens, compact top header + bottom navigation bar on phones.

### Stage 2: Designing the Data Model (`src/types.ts`)
Before drawing buttons, we defined strict TypeScript shapes for every object in the app:
- `WorkRecord`, `TaskItem`, `PlannerBlock`, `Habit`, `HabitReminder`, `HabitLogs`, `AppSettings`, and the top-level `AppData`.
- **Why first?** When every screen agrees on the exact shape of a "Habit" or "Task", you prevent bugs where one screen expects `minutes` and another expects `duration`.

### Stage 3: Writing Pure Logic First (`src/utils/`)
We separated **thinking/math** from **UI rendering**:
- `dates.ts`: formatting dates, week ranges, converting `"09:30"` to minutes (`570`)
- `habits.ts`: formatting units (`15 min`, `20 pages`, `1.75 L`), calculating current & best streaks, checking which reminders are due right now
- `analytics.ts`: calculating the deterministic 0–100 daily productivity score, category totals, peak focus window, and personalized tips
- `audio.ts`: optional gentle Web Audio chime for reminders (no external MP3 files needed!)
- **Beginner tip:** Putting math inside plain TypeScript files makes it easy to test automatically without even opening a browser!

### Stage 4: Building the UI Components (`src/components/`)
We built small, reusable pieces (like building with LEGO bricks) and connected them inside `src/App.tsx`:
- Navigation (`Sidebar.tsx`, `WeekStrip.tsx`)
- Dashboards & Views (`OverviewView.tsx`, `TasksView.tsx`, `PlannerView.tsx`, `HabitsView.tsx`, `WorkLogView.tsx`, `AnalyticsView.tsx`)
- Visualizations (`ActivityRings.tsx` + Recharts charts inside `AnalyticsView.tsx`)
- Dialogs & Alerts (`QuickAddModal.tsx`, `HabitModal.tsx`, `SettingsModal.tsx`, `ReminderToast.tsx`, `LockScreen.tsx`)

### Stage 5: Hardening Persistence & Security
When moving from a quick prototype to a reliable daily app, we upgraded storage and privacy:
- Migrated from `daymark.app.v1` to `daymark.app.v2` wrapped in a **checksum envelope** (`FNV-1a` 32-bit hash) so corrupted or truncated browser data is caught immediately.
- Added a **rolling backup key** (`daymark.backup.v2`) for automatic recovery if the primary save ever fails.
- Added **cross-tab sync** using the browser's `storage` event so changes in one tab reflect in another.
- Added **input sanitization**, **CSV formula-injection protection** (`=`, `+`, `-`, `@` cells are escaped so Excel/Sheets won't run dangerous formulas), **undo on delete** (5-second toast), and an optional **salted SHA-256 PIN lock** (`LockScreen.tsx`).

### Stage 6: Visual Design Iterations (Dual Theme & Softening)
UI design improves through feedback cycles:
1. **Initial dark UI** inspired by clean OS-like cards and rings.
2. **Dual-theme adaptation**: Added proper Light Mode + Dark Mode using CSS variables (`:root` and `.dark`), 6 customizable accent colors, hidden vertical & horizontal scrollbars, and a smooth snap-scrolling 21-day `WeekStrip`.
3. **Softening pass**: Toned down loud orange gradients and bright glow shadows into **soft matte charcoal/stone surfaces** with ultra-subtle borders and a flat, calm burnt-terracotta accent (`#D96226`) used sparingly.

### Stage 7: Testing, Type-Checking, Building & Real Browser QA
Every change cycle ended with four checks:
1. **Unit Tests** (`npx tsx --test src/utils/logic.test.ts`) — verifies dates, units, streaks, reminders, overlaps, scoring, backup validation, checksums, CSV safety, and PIN hashing (8/8 passing).
2. **Type Check / Lint** (`tsc --noEmit`) — catches typos, missing props, or bad imports before users ever see them.
3. **Production Build** (`vite build`) — bundles everything into optimized static files.
4. **Headless Browser Inspection** (desktop `1440×900` dark & light, Planner, Analytics, and phone `390×844`) — checks actual screenshots, zero console errors, chart rendering, and zero horizontal overflow on mobile.

### Stage 8: Documentation & Deployment
Writing this guide (`PROJECT_GUIDE.md`) and serving the compiled `dist/` bundle via Vite / static hosting.

---

## 3. System Architecture (How Everything Connects)

Daymark uses a **client-side unidirectional data flow** architecture. Think of `src/App.tsx` as the "brain" (single source of truth): data flows **down** to components, and user actions flow **up** as callback functions.

```
┌─────────────────────────────────────────────────────────────────┐
│                    USER'S BROWSER (100% Local)                  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                     src/App.tsx                           │  │
│  │  • Holds live React state (AppData, selectedDate, view)   │  │
│  │  • Syncs dark/light class + [data-accent] on <html>       │  │
│  │  • Runs 15s reminder check timer                          │  │
│  │  • Listens for cross-tab `storage` events                 │  │
│  │  • Gates app behind LockScreen if PIN is enabled          │  │
│  └───────────────┬───────────────────────────▲───────────────┘  │
│                  │ passes data down          │ sends actions up │
│                  ▼                           │                  │
│  ┌──────────────────────────┐  ┌─────────────┴───────────────┐  │
│  │   UI Views & Modals      │  │   Pure Logic Utilities      │  │
│  │  • OverviewView          │  │  • dates.ts                 │  │
│  │  • TasksView             │  │  • habits.ts                │  │
│  │  • PlannerView           │  │  • analytics.ts (0-100)     │  │
│  │  • HabitsView            │  │  • theme.ts (6 accents)     │  │
│  │  • WorkLogView           │  │  • audio.ts (Web Audio)     │  │
│  │  • AnalyticsView         │  │  • security.ts (SHA-256)    │  │
│  │  • Sidebar & WeekStrip   │  └─────────────────────────────┘  │
│  └──────────────────────────┘                                   │
│                  │ every state update saves through             │
│                  ▼                                              │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                 src/utils/storage.ts                      │  │
│  │  sanitizeAppData() → computeChecksum() → JSON envelope    │  │
│  │     ├── Primary: localStorage['daymark.app.v2']           │  │
│  │     ├── Backup:  localStorage['daymark.backup.v2']        │  │
│  │     └── Legacy:  migrates 'daymark.app.v1' automatically  │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Folder & File Map
```
/
├── index.html                 # HTML entry point, fonts (Plus Jakarta Sans, JetBrains Mono), title/meta
├── package.json               # Dependencies and npm scripts (dev, build, lint)
├── vite.config.ts             # Bundler & dev server config (React + Tailwind plugin)
├── tsconfig.json              # TypeScript compiler rules
├── metadata.json              # App name and platform metadata
├── PROJECT_GUIDE.md           # This beginner-friendly guide
└── src/
    ├── main.tsx               # Mounts <App /> into <div id="root">
    ├── index.css              # Design system tokens (light/dark colors, 6 accents, animations, scrollbar hiding)
    ├── types.ts               # Shared TypeScript interfaces for all data
    ├── App.tsx                # Central state, layout shell, routing between views, timers, sync
    ├── components/            # 14 modular UI pieces (views, modals, sidebar, week strip, rings, lock screen)
    └── utils/                 # 8 pure helper files (dates, habits, analytics, theme, audio, security, storage, tests)
```

### Key Architectural Ideas (Beginner-Friendly)

1. **Dynamic Productivity Score (`analytics.ts`)**
   - Total = **Focus Time (30 pts)** + **Tasks Done (25 pts)** + **Habits Met (25 pts)** + **Planner Followed (20 pts)**.
   - Smart weighting: If you have 0 tasks scheduled today, those 25 points aren't treated as a failure — the remaining categories scale cleanly to 100%.

2. **Reminder Engine (`App.tsx` + `habits.ts`)**
   - Every few seconds, checks the current day-of-week and `HH:mm` time against enabled reminders for unfinished habits.
   - Prevents duplicate buzzing for the same habit + time slot on the same day.
   - Supports in-app banner, snooze (10 min), quick log, optional Web Audio chime, and optional browser `Notification` API.

3. **Planner ↔ Task Sync**
   - Tasks can be pushed directly into a time block on the Planner.
   - Checking off a linked planner block automatically completes the linked task (and optionally records a work log entry).

4. **CSS Variable Dual-Theme System (`index.css`)**
   - Instead of writing `dark:bg-black bg-white` on hundreds of elements, every component reads semantic variables like `var(--bg-canvas)`, `var(--surface-1)`, `var(--text-primary)`, and `var(--accent)`.
   - Toggling Dark ↔ Light just flips one class (`.dark`) on `<html>`.
   - Switching accent color just changes one attribute (`data-accent="ember"` / `"cobalt"` / `"jade"` / etc.) on `<html>`.

5. **Safe Local Security (`security.ts`)**
   - Plaintext PINs are **never** saved. A random **salt** is combined with your PIN and hashed via Web Crypto **SHA-256**, then checked with a constant-time comparison.
   - *Important beginner note:* A client-side PIN lock protects against casual shoulder-surfing on a shared device — it is **not** full server-side encryption or account authentication.

---

## 4. Tech Stack: What We Used, Why, and Alternatives

Here is every major tool in `package.json` and the architecture, explained clearly alongside what else could have been used:

| Layer | What We Used | Why We Used It | Alternatives (What Could Be Used Instead) |
|---|---|---|---|
| **UI Library** | **React 19** (`react`, `react-dom`) | Component-based, huge ecosystem, fast updates, great for interactive dashboards and forms. | **Vue 3** (gentle learning curve), **Svelte** (less boilerplate), **SolidJS** (ultra-fast fine-grained updates), **Plain HTML/JS** (simpler for tiny static pages, harder to scale). |
| **Language** | **TypeScript 7** | Catches bugs while coding (wrong field names, missing properties), gives strong editor autocomplete, and documents data shapes cleanly. | **JavaScript** (faster to start for absolute beginners, but easier to introduce silent typos as an app grows). |
| **Build Tool / Dev Server** | **Vite 8** (`@vitejs/plugin-react`) | Near-instant startup and fast production builds with minimal configuration. | **Next.js** (better if you need SEO, server rendering, or API routes/auth), **Webpack** (older, heavier config), **Parcel** (zero-config alternative). |
| **Styling** | **Tailwind CSS v4** (`@tailwindcss/vite`) + CSS custom properties | Fast utility classes right in JSX, tiny final CSS bundle, and clean `@custom-variant dark` support paired with CSS variables for instant theme switching. | **Plain CSS / CSS Modules** (classic, great for learning core CSS), **styled-components / Emotion** (CSS-in-JS, adds runtime overhead), **shadcn/ui / MUI / Chakra** (pre-built component kits — faster for generic enterprise UIs, harder to match a custom soft design). |
| **Icons** | **Lucide React** (`lucide-react`) | Crisp, consistent, tree-shakable vector icons (only the icons you import end up in the final bundle). | **Heroicons**, **Phosphor Icons**, **Font Awesome** (larger legacy bundles), or **custom inline SVGs**. |
| **Charts & Graphs** | **Recharts 3** (`recharts`) | Built specifically for React with responsive containers, tooltips, AreaCharts, and BarCharts — super readable JSX syntax. (The hero completion ring uses a lightweight custom SVG for exact control.) | **Chart.js** (very popular canvas-based charts), **ECharts** (powerful for massive datasets), **D3.js** (maximum control, steep learning curve), **Visx**. |
| **Data Persistence** | **Browser `localStorage`** (with JSON checksum envelope + rolling backup) | Zero setup, zero hosting cost, instant offline reads/writes, complete privacy, and works when cloud setup is declined. | **IndexedDB** (via Dexie — better for huge datasets/images/attachments), **Firebase Firestore** (real-time cloud sync & multi-device login — declined for this app), **PostgreSQL / Supabase / Cloud SQL** (best for relational multi-user SaaS apps). |
| **State Management** | **Built-in React Hooks** (`useState`, `useMemo`, `useEffect`) | For a single-user app with one top-level `AppData` tree, React's built-in state is clean, zero-dependency, and easy for beginners to trace. | **Zustand** (lightweight global store if component nesting gets deep), **Redux Toolkit** (enterprise-scale predictable state + dev tools), **TanStack Query** (when fetching/caching from a backend server). |
| **Routing / Navigation** | **Simple state-based view switching** (`activeView` state) | Instant tab transitions with zero page reloads and no URL complexity for a single-screen dashboard app. | **React Router** or **TanStack Router** (recommended if you want shareable URLs like `/planner` or browser Back/Forward history between tabs). |
| **Typography** | **Plus Jakarta Sans** + **JetBrains Mono** | Soft, modern sans-serif UI text + monospace numbers (`tabular-nums`) so timers, streaks, and scores line up cleanly without jitter. | **Inter**, **SF Pro / system fonts** (zero font download time), **Geist**, **DM Sans**. |
| **Audio Chimes** | **Web Audio API** | Generates gentle reminder tones directly in code — zero audio files to host or fail to load. | **HTML `<audio>` with `.mp3`/`.wav` files** (richer custom sounds, requires hosting asset files). |
| **Security & Hashing** | **Web Crypto API** (`crypto.subtle.digest` SHA-256 + random salt) + `FNV-1a` checksum | Built right into modern browsers; no third-party crypto library needed for local PIN hashing and corruption checks. | **Server-side Auth** (Firebase Auth, Auth.js, Clerk, bcrypt/Argon2 on a backend) — required for real multi-user accounts and high-security secrets. |
| **Unit Testing** | **Node.js built-in `node:test` + `node:assert`** run via **`tsx`** | Zero heavy test-framework setup; runs TypeScript tests in under a second directly from the terminal. | **Vitest** (best Vite-integrated test runner with watch mode & mocking), **Jest** (classic standard), **React Testing Library** (for testing rendered components). |
| **Browser Verification** | **Playwright CLI** (headless Chromium) | Opens the real running app, clicks through views, resizes to phone/laptop ratios, checks console errors, and captures screenshots. | **Cypress** (interactive GUI test runner), **Manual testing** in Chrome DevTools Device Toolbar. |

### Note on Starter Template Packages in `package.json`
You may notice a few packages already installed in `package.json` from the base starter template:
- **`express` & `dotenv` & `@types/express`**: Intended for projects that need a Node.js backend API server (`server.ts`). Daymark runs 100% in the browser, so these aren't currently used.
- **`@google/genai`**: Included in the starter template for apps that add Gemini AI features. Daymark intentionally uses **deterministic math and rule-based tips** instead of AI calls so analytics stay instant, offline, and free of API keys.
- **`esbuild` & `autoprefixer`**: Supporting build tooling used behind the scenes by Vite/CSS toolchains.

---

## 5. How Data Is Stored & Protected (`localStorage` Layout)

| Storage Key | Purpose |
|---|---|
| `daymark.app.v2` | Main app save wrapped as `{ checksum, savedAt, data }` |
| `daymark.backup.v2` | Rolling backup copy used to auto-recover if the main save fails validation |
| `daymark.app.v1` | Legacy key automatically migrated to `v2` if found |

**Limits to keep in mind (good beginner lesson):**
- `localStorage` holds ~5 MB per website and only lives inside **that specific browser on that specific device**.
- Clearing browser site data deletes local storage — that's why **Settings & Security → Export JSON Backup** is built in!
- To sync across phone and laptop automatically, the next logical upgrade would be adding a cloud database (like **Firebase Firestore** or **PostgreSQL / Supabase**) plus user authentication.

---

## 6. Common Commands (Quick Reference)

```bash
# Start local development server
npm run dev

# Check TypeScript types (no errors = clean code)
npm run lint

# Run unit tests for dates, habits, scoring, and security
npx tsx --test src/utils/logic.test.ts

# Build optimized production bundle into /dist
npm run build

# Preview the production build locally
npm run preview
```

---

## 7. Where to Go Next (If You Want to Learn More)

1. **Read `src/types.ts`** first — it's the shortest map of the whole app.
2. **Read `src/utils/analytics.ts`** to see how plain TypeScript turns raw logs into scores and tips.
3. **Read `src/index.css`** to see how a few CSS variables power both light and dark modes + 6 accent themes.
4. **Future upgrade ideas:**
   - **URL Routing** (`react-router-dom`) so browser Back/Forward works between views.
   - **PWA / Service Worker** so Daymark can be installed on your phone's home screen and work offline without a browser bar.
   - **Cloud Sync + Login** (Firestore or Supabase/Postgres) to share data seamlessly between phone and laptop.
   - **Recurring Tasks & Pomodoro Timer** integrated right into the Planner and Work Log.
