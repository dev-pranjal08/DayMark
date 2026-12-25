# Daymark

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

## Quick Start

**Prerequisites:** Node.js (LTS recommended) and npm — or [Bun](https://bun.sh) (`bun.lock` is included).

```bash
# 1. Clone and enter the project
git clone <repository-url>
cd DayMark

# 2. Install dependencies
npm install --legacy-peer-deps   # or: bun install

# 3. Start the dev server
npm run dev                      # http://localhost:3000
```

> **No `.env` or API key needed.** `.env.example` and starter packages (`@google/genai`, `express`, `dotenv`) are unused remnants from the project template; Daymark makes no external API calls.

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
| `node` / `npm` not found | Install Node.js LTS from [nodejs.org](https://nodejs.org/) and restart your terminal |
| `npm.ps1 cannot be loaded` (PowerShell) | Run `npm.cmd` / `npx.cmd` instead of `npm` / `npx` |
| `ERESOLVE` conflict on `npm install` | Use `npm install --legacy-peer-deps` (`esbuild@^0.25.0` vs `vite@8` optional peer) |
| Missing `react-is` error in Vite | Run `npm install react-is@^19.3.1 --legacy-peer-deps` (already saved in `package.json`) |
| Port `3000` already in use | Run `npx vite --port=3001 --host=0.0.0.0` |
| `npm run clean` fails in PowerShell | Run `Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue` |
| Reset app data | Use **Settings** in the app, or clear `localStorage` for `localhost:3000` |
