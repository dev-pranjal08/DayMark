import { FormEvent, useState } from 'react';
import { Lock } from 'lucide-react';
import { PinLockConfig } from '../types';
import { verifyPin } from '../utils/security';

interface LockScreenProps {
  pinLock: PinLockConfig;
  onUnlock: () => void;
}

export function LockScreen({ pinLock, onUnlock }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (pin.length < 4) {
      setError('Enter your 4-6 digit PIN.');
      return;
    }
    setChecking(true);
    const ok = await verifyPin(pin, pinLock.salt, pinLock.hash);
    setChecking(false);
    if (ok) {
      setError('');
      onUnlock();
    } else {
      setError('Incorrect PIN. Try again.');
      setPin('');
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] px-4">
      <form
        onSubmit={handleSubmit}
        className="dm-card-glow animate-sheet-up w-full max-w-sm rounded-3xl p-7 text-center"
      >
        <div
          className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-ink)',
          }}
        >
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="relative mt-4 text-xl font-bold text-[var(--text-primary)]">
          Daymark Locked
        </h1>
        <p className="relative mt-1 text-xs text-[var(--text-secondary)]">
          Enter your local privacy PIN to view your daily records.
        </p>

        <div className="relative mt-6">
          <label htmlFor="unlock-pin" className="sr-only">Enter PIN</label>
          <input
            id="unlock-pin"
            autoFocus
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ''));
              if (error) setError('');
            }}
            placeholder="••••"
            className="dm-input h-12 w-full rounded-2xl text-center font-mono text-xl tracking-[0.5em] tabular-nums"
          />
        </div>

        {error && (
          <p role="alert" className="relative mt-2.5 text-xs text-[var(--status-danger)]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={checking}
          className="dm-accent-btn relative mt-5 flex h-11 w-full items-center justify-center rounded-2xl text-sm font-semibold disabled:opacity-60"
        >
          {checking ? 'Verifying...' : 'Unlock'}
        </button>
      </form>
    </div>
  );
}
