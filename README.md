# DayMark

A local-first personal productivity web app for daily work logs, tasks, time-blocked planning, custom-unit habits with streaks & reminders, and visual analytics.

Runs **100% in your browser** via `localStorage` — no backend, account, or API key required. For a beginner-friendly architecture walkthrough, see [PROJECT_GUIDE.md](./PROJECT_GUIDE.md).

---

## Features

- **Overview** — Activity rings, daily progress, and a 0–100 productivity score.
- **Tasks** — Priorities, categories, duration estimates, and one-click planner scheduling.
- **Planner** — Time-blocked schedule with overlap detection and task/work-log sync.
- **Habits** — Custom units (`time`, `pages`, `volume`, `count`, `distance`, `custom`), streaks, and multi-time reminders (banner, snooze, optional chime & browser notifications).
- **Work Log** — Sessions with category, duration, focus rating (1–5), and notes.
- **Analytics** — Deterministic daily score, Recharts charts, peak focus window, and rule-based tips.
- **Customization & Privacy** — Dark/Light mode, 6 accent themes, responsive desktop/mobile nav, undo on delete, JSON/CSV export, cross-tab sync, and optional salted SHA-256 PIN lock.

---

## Installation Guide

### 1. Prerequisites

Install **Node.js LTS** (includes `npm`) or **[Bun](https://bun.sh)** (`bun.lock` is included):

- **Windows:** `winget install --id OpenJS.NodeJS.LTS --source winget`
- **macOS (Homebrew):** `brew install node` *(or `brew install oven-sh/bun/bun` for Bun)*
- **All platforms:** Download Node.js LTS from [nodejs.org](https://nodejs.org/)
- **Verify:** Restart your terminal and run `node -v` and `npm -v` (or `bun -v`)

### 2. Clone the Repository

```bash
git clone https://github.com/dev-pranjal08/DayMark.git
cd DayMark
```

### 3. Install Dependencies (Choose a Mode)

| Mode | Command | When to Use |
| --- | --- | --- |
| **npm (standard)** | `npm install` | Default local setup |
| **npm (clean / exact lockfile)** | `npm ci` | Fresh install matching `package-lock.json` |
| **Bun** | `bun install` | Faster install using `bun.lock` |

> **macOS / Linux:** All commands above work identically in Terminal (`zsh`/`bash`), including `npm run clean`.
>
> **Windows PowerShell tip:** If `npm.ps1 cannot be loaded` appears, use `npm.cmd` and `npx.cmd` instead (for example, `npm.cmd install`).
>
> **No `.env` or API key needed:** `.env.example` and starter packages (`@google/genai`, `express`, `dotenv`) are unused remnants from the project template; DayMark makes no external API calls.

### 4. Verify & Run

```bash
# Start the dev server (http://localhost:3000)
npm run dev

# Optional: type-check and run unit tests
npm run lint
npx tsx --test src/utils/logic.test.ts
```

For a production build, run `npm run build` followed by `npm run preview`.

---

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server at `http://localhost:3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Type-check with TypeScript (`tsc --noEmit`) |
| `npx tsx --test src/utils/logic.test.ts` | Run unit tests |
| `npm run clean` | Remove `dist/` and `server.js` (POSIX shell) |

---

## Tech Stack

React 19 · TypeScript 7 · Vite 8 · Tailwind CSS v4 · Recharts 3 · Lucide React · Web Crypto & Web Audio APIs · `node:test` + `tsx`

---

## Project Structure

```text
DayMark/
├── index.html          # Entry point & Google Fonts
├── package.json        # Dependencies & scripts
├── package-lock.json   # npm lockfile (bun.lock also included)
├── vite.config.ts      # Vite + React + Tailwind v4 config
├── tsconfig.json       # TypeScript config
├── PROJECT_GUIDE.md    # Detailed beginner's guide
├── public/             # Static assets
└── src/
    ├── main.tsx        # React root mount
    ├── index.css       # Theme tokens (light/dark + 6 accents)
    ├── types.ts        # Shared data interfaces
    ├── App.tsx         # State, layout, reminders & tab sync
    ├── components/     # Views, modals, sidebar, week strip & charts (14 files)
    └── utils/          # Logic, storage, security, theme & tests (8 files)
```

---

## Storage & Privacy

| `localStorage` Key | Purpose |
| --- | --- |
| `daymark.app.v2` | Primary save (`{ checksum, savedAt, data }`) |
| `daymark.backup.v2` | Rolling backup for automatic recovery |
| `daymark.app.v1` | Legacy key auto-migrated to `v2` |

- Clearing site data erases local records — use **Settings → Export JSON Backup** for backups.
- The optional 4–6 digit PIN lock is stored as a salted SHA-256 hash to prevent casual shoulder-surfing on a shared screen.

---

## Troubleshooting

| Issue | Fix |
| --- | --- |
| `node` / `npm` not found | Install Node.js LTS and restart your terminal |
| `npm.ps1 cannot be loaded` (PowerShell) | Run `npm.cmd` / `npx.cmd` instead of `npm` / `npx` |
| `ERESOLVE` conflict on older clones | Update `package.json` (`esbuild@^0.28.0` & `react-is@^19.3.1`) or run `npm install --legacy-peer-deps` |
| Port `3000` already in use | Run `npx vite --port=3001 --host=0.0.0.0` |
| `npm run clean` fails in PowerShell | Run `Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue` |
| Reset app data | Use **Settings** in the app, or clear `localStorage` for `localhost:3000` |
