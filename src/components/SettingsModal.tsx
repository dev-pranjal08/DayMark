import { ChangeEvent, useRef, useState } from 'react';
import { Bell, Download, FileSpreadsheet, Lock, Moon, Palette, RotateCcw, Sun, Trash2, Upload, X } from 'lucide-react';
import { AccentTheme, AppData, AppSettings } from '../types';
import { exportWorkRecordsCsv, validateImportedData } from '../utils/storage';
import { generateSalt, hashPin } from '../utils/security';
import { ACCENT_OPTIONS } from '../utils/theme';

interface SettingsModalProps {
  data: AppData;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportData: (imported: AppData) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
  onTestReminder: () => void;
  onLockNow: () => void;
  onClose: () => void;
}

export function SettingsModal({
  data,
  onUpdateSettings,
  onImportData,
  onResetDemo,
  onClearAll,
  onTestReminder,
  onLockNow,
  onClose,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [newPin, setNewPin] = useState('');

  const notifSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [notifPerm, setNotifPerm] = useState<string>(
    notifSupported ? Notification.permission : 'unsupported'
  );

  async function requestBrowserNotifications() {
    if (!notifSupported) {
      setStatusMsg('Browser notifications are unavailable here. In-app banners remain active.');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
      onUpdateSettings({ browserNotificationsEnabled: result === 'granted' });
      setStatusMsg(
        result === 'granted'
          ? 'Browser notifications enabled.'
          : 'Permission not granted — in-app reminder banners remain active.'
      );
    } catch {
      setStatusMsg('Unable to request notification permission in this context.');
    }
  }

  async function handleEnablePin() {
    const cleaned = newPin.replace(/\D/g, '');
    if (cleaned.length < 4 || cleaned.length > 6) {
      setStatusMsg('Choose a 4 to 6 digit numeric PIN.');
      return;
    }
    const salt = generateSalt();
    const hash = await hashPin(cleaned, salt);
    onUpdateSettings({ pinLock: { enabled: true, salt, hash } });
    setNewPin('');
    setStatusMsg('Privacy PIN enabled (stored as a salted SHA-256 hash).');
  }

  function handleDisablePin() {
    onUpdateSettings({ pinLock: undefined });
    setStatusMsg('Privacy PIN removed.');
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daymark-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded.');
  }

  function handleExportCsv() {
    const csv = exportWorkRecordsCsv(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daymark-work-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Work Log CSV exported safely.');
  }

  function handleFileImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const validated = validateImportedData(String(reader.result ?? ''));
      if (!validated) {
        setStatusMsg('Invalid backup file format.');
        return;
      }
      onImportData(validated);
      setStatusMsg('Backup restored and verified.');
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="animate-sheet-up flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-[var(--border-strong)] bg-[var(--surface-1)] sm:rounded-[28px]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <h2 id="settings-title" className="text-lg font-semibold text-[var(--text-primary)]">
            Settings & Security
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {statusMsg && (
            <p
              className="rounded-2xl px-3.5 py-2.5 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              {statusMsg}
            </p>
          )}

          {/* Appearance: Theme Mode & Accent Colors */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Palette className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <span>Appearance</span>
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              {([
                { id: 'dark', label: 'Dark Mode', icon: Moon },
                { id: 'light', label: 'Light Mode', icon: Sun },
              ] as const).map((m) => {
                const Icon = m.icon;
                const active = data.settings.themeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdateSettings({ themeMode: m.id })}
                    className={`flex h-11 items-center justify-center gap-2 rounded-2xl text-xs font-semibold transition-all ${
                      active ? 'text-[var(--accent-ink)]' : 'dm-subtle-btn'
                    }`}
                    style={
                      active
                        ? { backgroundColor: 'var(--accent)' }
                        : undefined
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <p className="mb-2 text-xs text-[var(--text-secondary)]">Accent Color</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {ACCENT_OPTIONS.map((opt) => {
                  const active = data.settings.accentTheme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ accentTheme: opt.id as AccentTheme })}
                      aria-pressed={active}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl p-2 text-[11px] font-medium transition-all ${
                        active
                          ? 'bg-[var(--surface-2)] ring-2 ring-[var(--accent)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--hover-tint)]'
                      }`}
                    >
                      <span
                        className="h-6 w-6 rounded-full"
                        style={{ backgroundColor: opt.primary }}
                      />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Daily Focus Goal */}
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-5">
            <div className="flex items-center justify-between">
              <label htmlFor="focus-goal-range" className="text-sm font-semibold text-[var(--text-primary)]">
                Daily Focus Goal
              </label>
              <span className="font-mono text-sm font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                {data.settings.dailyFocusGoalMinutes} min
              </span>
            </div>
            <input
              id="focus-goal-range"
              type="range"
              min={30}
              max={480}
              step={15}
              value={data.settings.dailyFocusGoalMinutes}
              onChange={(e) => onUpdateSettings({ dailyFocusGoalMinutes: Number(e.target.value) })}
              className="w-full"
              style={{ accentColor: 'var(--accent)' }}
            />
          </div>

          {/* Privacy PIN Lock */}
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Lock className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span>Local Privacy PIN</span>
              </h3>
              <span className="text-xs text-[var(--text-tertiary)]">
                {data.settings.pinLock?.enabled ? 'Protected' : 'Off'}
              </span>
            </div>

            {data.settings.pinLock?.enabled ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onLockNow}
                  className="dm-accent-btn h-9 rounded-xl px-4 text-xs font-semibold"
                >
                  Lock App Now
                </button>
                <button
                  type="button"
                  onClick={handleDisablePin}
                  className="dm-subtle-btn h-9 rounded-xl px-4 text-xs font-medium"
                >
                  Remove PIN
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="4–6 digit PIN"
                  aria-label="Set 4 to 6 digit privacy PIN"
                  className="dm-input h-10 flex-1 rounded-xl px-3 font-mono text-sm tracking-widest"
                />
                <button
                  type="button"
                  onClick={handleEnablePin}
                  className="dm-accent-btn h-10 rounded-xl px-4 text-xs font-semibold whitespace-nowrap"
                >
                  Enable Lock
                </button>
              </div>
            )}
            <p className="text-xs text-[var(--text-tertiary)]">
              Stored locally as a salted SHA-256 hash — your PIN is never saved in plain text.
            </p>
          </div>

          {/* Reminders */}
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Bell className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <span>Reminders & Alerts</span>
            </h3>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-[var(--surface-2)] px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Reminder Chime Sound</p>
                <p className="text-xs text-[var(--text-secondary)]">Play a subtle tone when a reminder fires</p>
              </div>
              <input
                type="checkbox"
                checked={data.settings.soundEnabled}
                onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                className="h-4 w-4"
                style={{ accentColor: 'var(--accent)' }}
              />
            </label>

            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Browser Notifications</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Status: {notifPerm === 'granted' ? 'Enabled' : notifPerm === 'denied' ? 'Blocked' : notifPerm === 'unsupported' ? 'In-app only' : 'Not enabled'}
                </p>
              </div>
              <button
                type="button"
                onClick={requestBrowserNotifications}
                className="dm-subtle-btn h-9 shrink-0 rounded-xl px-3 text-xs font-medium whitespace-nowrap"
              >
                {notifPerm === 'granted' ? 'Enabled' : 'Enable'}
              </button>
            </div>

            <button
              type="button"
              onClick={onTestReminder}
              className="dm-subtle-btn flex h-10 w-full items-center justify-center rounded-2xl text-xs font-semibold"
            >
              Preview Habit Reminder Alert
            </button>
          </div>

          {/* Local Backup & Integrity */}
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Persistence & Backup</h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Protected with automatic checksum verification and rolling backup recovery.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="dm-subtle-btn flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="dm-subtle-btn flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-medium"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="dm-subtle-btn flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-medium"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Restore</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                onChange={handleFileImport}
                className="hidden"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setStatusMsg('Sample 14-day dataset restored.');
                }}
                className="flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Demo Data</span>
              </button>

              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                      setStatusMsg('All records cleared.');
                    }}
                    className="h-9 rounded-xl bg-[var(--status-danger)] px-3 text-xs font-semibold text-white"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="dm-subtle-btn h-9 rounded-xl px-3 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger)]/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear All Data</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
