import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LockKey, ShieldCheck, WarningCircle, ArrowLeft } from '@phosphor-icons/react';
import { api } from '../lib/api.js';
import { useAuth } from './AdminApp.jsx';
import { Button } from '../components/ui.jsx';
import { inputCls } from './Field.jsx';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('password'); // 'password' | 'code'
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const codeRef = useRef(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, code: step === 'code' ? code : '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return login(data.token);
      if (data.twoFactor && step === 'password') {
        setStep('code');
        setTimeout(() => codeRef.current?.focus(), 30);
        return;
      }
      setError(data.error || 'Sign-in failed.');
      if (data.twoFactor) setCode('');
    } catch {
      setError('Could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-[100dvh] place-items-center px-5">
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-0 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, color-mix(in oklab, var(--accent) 18%, transparent), transparent 65%)' }}
      />
      <form onSubmit={submit} className="relative w-full max-w-sm rounded-3xl border border-line bg-surface p-8">
        <div className="grid size-11 place-items-center rounded-2xl bg-accent/15 text-accent">
          {step === 'code' ? <ShieldCheck size={22} /> : <LockKey size={22} />}
        </div>

        {step === 'password' ? (
          <>
            <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight">Owner sign in</h1>
            <p className="mt-1 text-sm text-muted">This dashboard is private to the site owner.</p>
            <div className="mt-7 grid gap-4">
              <label className="grid gap-2 text-sm">
                <span className="text-muted">Email</span>
                <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
              </label>
              <label className="grid gap-2 text-sm">
                <span className="text-muted">Password</span>
                <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
              </label>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight">Two-factor check</h1>
            <p className="mt-1 text-sm text-muted">
              {useRecovery ? 'Enter one of your saved recovery codes.' : 'Enter the 6-digit code from your authenticator app.'}
            </p>
            <label className="mt-7 grid gap-2 text-sm">
              <span className="text-muted">{useRecovery ? 'Recovery code' : 'Code'}</span>
              <input
                ref={codeRef}
                required
                value={code}
                onChange={(e) => setCode(useRecovery ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode={useRecovery ? 'text' : 'numeric'}
                autoComplete="one-time-code"
                placeholder={useRecovery ? 'xxxx-xxxx' : '123456'}
                className={`${inputCls} text-center font-mono text-lg tracking-[0.3em]`}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setUseRecovery((r) => !r);
                setCode('');
                setError('');
              }}
              className="mt-3 text-xs text-muted underline-offset-4 hover:text-fg hover:underline"
            >
              {useRecovery ? 'Use authenticator code instead' : 'Lost your phone? Use a recovery code'}
            </button>
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-danger">
            <WarningCircle size={16} className="mt-0.5 shrink-0" /> {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="mt-6 w-full">
          {busy ? 'Checking...' : step === 'code' ? 'Verify' : 'Sign in'}
        </Button>

        {step === 'code' ? (
          <button
            type="button"
            onClick={() => {
              setStep('password');
              setCode('');
              setError('');
            }}
            className="mx-auto mt-6 flex items-center gap-1.5 text-sm text-muted hover:text-fg"
          >
            <ArrowLeft size={14} /> Back
          </button>
        ) : (
          <Link to="/" className="mt-6 block text-center text-sm text-muted hover:text-fg">
            Back to site
          </Link>
        )}
      </form>
    </main>
  );
}
