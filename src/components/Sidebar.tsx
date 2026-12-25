import {
  BarChart3,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Flame,
  LayoutGrid,
  Moon,
  Plus,
  Settings,
  Sun,
} from 'lucide-react';
import { AccentTheme, ActiveView, ThemeMode } from '../types';
import { ACCENT_OPTIONS } from '../utils/theme';

interface NavItem {
  id: ActiveView;
  label: string;
  shortLabel: string;
  icon: typeof LayoutGrid;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Home', shortLabel: 'Home', icon: LayoutGrid },
  { id: 'tasks', label: 'My Tasks', shortLabel: 'Tasks', icon: CheckSquare },
  { id: 'planner', label: 'Planner', shortLabel: 'Plan', icon: CalendarClock },
  { id: 'habits', label: 'Habits', shortLabel: 'Habits', icon: Flame },
  { id: 'worklog', label: 'Work Log', shortLabel: 'Log', icon: ClipboardList },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
];

const MOBILE_NAV_ITEMS: NavItem[] = [
  NAV_ITEMS[0],
  NAV_ITEMS[1],
  NAV_ITEMS[2],
  NAV_ITEMS[3],
  NAV_ITEMS[5],
];

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onOpenQuickAdd: () => void;
  onOpenSettings: () => void;
  pendingTaskCount: number;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  accentTheme: AccentTheme;
  onSelectAccent: (accent: AccentTheme) => void;
}

export function Sidebar({
  activeView,
  onSelectView,
  onOpenQuickAdd,
  onOpenSettings,
  pendingTaskCount,
  themeMode,
  onToggleTheme,
  accentTheme,
  onSelectAccent,
}: SidebarProps) {
  return (
    <aside
      aria-label="Primary sidebar"
      className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-6 backdrop-blur-xl lg:flex"
    >
      {/* Brand + Theme Toggle */}
      <div className="flex items-center justify-between px-2 pb-6">
        <span className="text-[20px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
          Daymark
        </span>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${themeMode === 'dark' ? 'light' : 'dark'} mode`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text-primary)] active:scale-95"
        >
          {themeMode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      {/* Primary Action — understated matte button with gentle accent icon */}
      <button
        type="button"
        onClick={onOpenQuickAdd}
        className="dm-subtle-btn mb-6 flex h-11 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-medium whitespace-nowrap"
      >
        <Plus className="h-4 w-4" strokeWidth={2.25} style={{ color: 'var(--accent)' }} />
        <span>Create Entry</span>
      </button>

      {/* Main Navigation */}
      <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex h-11 w-full items-center justify-between rounded-2xl px-3.5 text-sm font-medium transition-all duration-150 whitespace-nowrap active:scale-[0.98] ${
                isActive
                  ? 'bg-[var(--surface-2)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className="h-[18px] w-[18px]"
                  style={{ color: isActive ? 'var(--accent)' : 'var(--text-tertiary)' }}
                />
                <span>{item.label}</span>
              </span>
              {item.id === 'tasks' && pendingTaskCount > 0 && (
                <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                  {pendingTaskCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Subtle Accent Swatches */}
      <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
        <p className="mb-2.5 px-2 text-xs text-[var(--text-tertiary)]">Accent Color</p>
        <div className="flex items-center justify-between px-2">
          {ACCENT_OPTIONS.map((opt) => {
            const active = accentTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectAccent(opt.id)}
                aria-label={`Use ${opt.label} accent theme`}
                aria-pressed={active}
                title={opt.label}
                className={`h-6 w-6 rounded-full transition-transform duration-150 hover:scale-110 ${
                  active ? 'scale-110 ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-canvas)]' : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: opt.primary }}
              />
            );
          })}
        </div>
      </div>

      {/* Settings */}
      <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex h-10 w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)] whitespace-nowrap"
        >
          <Settings className="h-[18px] w-[18px] text-[var(--text-tertiary)]" />
          <span>Settings & Security</span>
        </button>
      </div>
    </aside>
  );
}

export function MobileBottomNav({
  activeView,
  onSelectView,
}: {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
}) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="dm-glass fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] pb-safe lg:hidden"
    >
      <div className="grid h-14 grid-cols-5 items-center">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-all duration-150 active:scale-95 ${
                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.3 : 1.75} />
              <span className="text-[10px] font-medium leading-none">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
