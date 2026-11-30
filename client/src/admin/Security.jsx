import { useEffect, useState } from 'react';
import { ShieldCheck, ShieldWarning, Copy, DownloadSimple, DeviceMobile, SignOut } from '@phosphor-icons/react';
import { api } from '../lib/api.js';
import { isOwnerDevice, markOwnerDevice, forgetOwnerDevice, ADMIN_BASE } from '../lib/owner.js';
import { Button } from '../components/ui.jsx';
import { inputCls, Switch } from './Field.jsx';
import { useToast } from './Toast.jsx';
import { useAuth } from './AdminApp.jsx';

function Card({ title, sub, children, icon: Icon }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-6">
      <h2 className="flex items-center gap-2 font-display text-base font-semibold">
        {Icon && <Icon size={18} className="text-accent" />} {title}
      </h2>
      {sub && <p className="mb-5 mt-1 text-sm text-muted">{sub}</p>}
      {children}
    </section>
  );
}

/* ---------------- Two-factor authentication ---------------- */

export function TwoFactorCard() {
  const toast = useToast();
  const [me, setMe] = useState(null);
  const [stage, setStage] = useState('idle'); // idle | password | scan | codes | disable | regen
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState(null); // { secret, otpauth, qr }
  const [codes, setCodes] = useState([]);
  const [busy, setBusy] = useState(false);

  const refresh = () => api('/auth/me', { auth: true }).then(setMe).catch(() => {});
  useEffect(() => {
    refresh();
  }, []);

  const reset = () => {
    setStage('idle');
    setPassword('');
    setCode('');
    setSetup(null);
  };

  async function run(fn) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const startSetup = () =>
    run(async () => {
      const r = await api('/auth/2fa/setup', { method: 'POST', auth: true, body: { password } });
      let qr = '';
      try {
        const QRCode = (await import('qrcode')).default;
        qr = await QRCode.toDataURL(r.otpauth, { margin: 1, width: 220 });
      } catch {
        /* manual key still works */
      }
      setSetup({ ...r, qr });
      setPassword('');
      setStage('scan');
    });

  const enable = () =>
    run(async () => {
      const r = await api('/auth/2fa/enable', { method: 'POST', auth: true, body: { code } });
      setCodes(r.recoveryCodes);
      setCode('');
      setStage('codes');
      refresh();
      toast('Two-factor is on');
    });

  const disable = () =>
    run(async () => {
      await api('/auth/2fa/disable', { method: 'POST', auth: true, body: { password, code } });
      reset();
      refresh();
      toast('Two-factor turned off');
    });

  const regen = () =>
    run(async () => {
      const r = await api('/auth/2fa/recovery', { method: 'POST', auth: true, body: { password, code } });
      setCodes(r.recoveryCodes);
      setPassword('');
      setCode('');
      setStage('codes');
      refresh();
    });

  const codeInput = (
    <input
      value={code}
      onChange={(e) => setCode(e.target.value.slice(0, 12))}
      placeholder="6-digit code"
      inputMode="numeric"
      autoComplete="one-time-code"
      aria-label="Authenticator code"
      className={`${inputCls} font-mono tracking-widest`}
    />
  );
  const passwordInput = (
    <input
      type="password"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      placeholder="Your password"
      autoComplete="current-password"
      aria-label="Password"
      className={inputCls}
    />
  );

  const on = me?.twoFactor;

  return (
    <Card
      title="Two-factor authentication"
      icon={on ? ShieldCheck : ShieldWarning}
      sub={
        on
          ? `On. Signing in needs your password and a code from your phone. ${me.recoveryLeft} recovery code${me.recoveryLeft === 1 ? '' : 's'} left.`
          : 'Off. Turn it on so a stolen password alone can never open your dashboard.'
      }
    >
      {stage === 'idle' &&
        (on ? (
          <div className="flex flex-wrap gap-3">
            <Button variant="ghost" onClick={() => setStage('regen')}>New recovery codes</Button>
            <Button variant="danger" onClick={() => setStage('disable')}>Turn off</Button>
          </div>
        ) : (
          <Button onClick={() => setStage('password')}>
            <ShieldCheck size={16} /> Turn on two-factor
          </Button>
        ))}

      {stage === 'password' && (
        <div className="grid max-w-md gap-3">
          <p className="text-sm text-muted">Confirm your password to start.</p>
          {passwordInput}
          <div className="flex gap-3">
            <Button onClick={startSetup} disabled={busy || !password}>Continue</Button>
            <Button variant="subtle" onClick={reset}>Cancel</Button>
          </div>
        </div>
      )}

      {stage === 'scan' && setup && (
        <div className="grid gap-6 md:grid-cols-[auto_1fr]">
          <div className="grid size-[220px] place-items-center rounded-2xl bg-white p-2">
            {setup.qr ? <img src={setup.qr} alt="QR code for your authenticator app" className="size-full" /> : <span className="text-xs text-black/60">Use the key instead</span>}
          </div>
          <div className="grid content-start gap-3 text-sm">
            <p>
              <span className="font-medium">1.</span> Open an authenticator app (Google Authenticator, Microsoft Authenticator, Authy or 1Password) and scan the QR code.
            </p>
            <p className="text-muted">Can&apos;t scan? Enter this key manually:</p>
            <code className="break-all rounded-xl border border-line bg-bg px-3 py-2 font-mono text-xs">{setup.secret}</code>
            <p>
              <span className="font-medium">2.</span> Enter the 6-digit code the app shows:
            </p>
            <div className="flex max-w-sm gap-3">
              {codeInput}
              <Button onClick={enable} disabled={busy || code.length < 6}>Verify</Button>
            </div>
            <button onClick={reset} className="justify-self-start text-xs text-muted hover:text-fg">Cancel</button>
          </div>
        </div>
      )}

      {stage === 'codes' && <RecoveryCodes codes={codes} onDone={() => { setCodes([]); reset(); }} />}

      {(stage === 'disable' || stage === 'regen') && (
        <div className="grid max-w-md gap-3">
          <p className="text-sm text-muted">
            {stage === 'disable' ? 'To turn off two-factor, confirm your password and a current code.' : 'Confirm your password and a current code. Your old recovery codes will stop working.'}
          </p>
          {passwordInput}
          {codeInput}
          <div className="flex gap-3">
            <Button variant={stage === 'disable' ? 'danger' : 'primary'} onClick={stage === 'disable' ? disable : regen} disabled={busy || !password || !code}>
              {stage === 'disable' ? 'Turn off' : 'Generate codes'}
            </Button>
            <Button variant="subtle" onClick={reset}>Cancel</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function RecoveryCodes({ codes, onDone }) {
  const toast = useToast();
  const text = `Portfolio dashboard recovery codes\nEach code works once.\n\n${codes.join('\n')}\n`;
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = 'dashboard-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="grid gap-4">
      <p className="rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
        Save these recovery codes somewhere safe. Each one works once if you lose your phone. They will not be shown again.
      </p>
      <ul className="grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-4">
        {codes.map((c) => (
          <li key={c} className="rounded-lg border border-line bg-bg px-3 py-2 text-center">{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button variant="ghost" onClick={() => navigator.clipboard?.writeText(text).then(() => toast('Copied'))}>
          <Copy size={16} /> Copy
        </Button>
        <Button variant="ghost" onClick={download}>
          <DownloadSimple size={16} /> Download
        </Button>
        <Button onClick={onDone}>I saved them</Button>
      </div>
    </div>
  );
}

/* ---------------- Devices & sessions ---------------- */

export function DevicesCard() {
  const toast = useToast();
  const { logout } = useAuth();
  const [owner, setOwner] = useState(isOwnerDevice);

  const toggleOwner = (v) => {
    if (v) markOwnerDevice();
    else forgetOwnerDevice();
    setOwner(v);
  };

  async function signOutEverywhere() {
    if (!confirm('Sign out on every device, including this one?')) return;
    try {
      await api('/auth/logout-all', { method: 'POST', auth: true });
      toast('Signed out everywhere');
      logout();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  return (
    <Card title="Devices & access" icon={DeviceMobile} sub="Control where your dashboard shortcut appears and who stays signed in.">
      <div className="grid gap-4">
        <label className="flex items-center justify-between gap-4 rounded-xl border border-line bg-bg px-4 py-3">
          <span className="text-sm">
            Show the owner Dashboard button on my site on this device
            <span className="block text-xs text-muted">Visitors never see it. Turn off on shared or public computers.</span>
          </span>
          <Switch checked={owner} onChange={toggleOwner} label="Owner button on this device" />
        </label>
        <div className="rounded-xl border border-line bg-bg px-4 py-3 text-sm">
          <p>Your dashboard address</p>
          <code className="mt-1 block font-mono text-xs text-accent">{window.location.origin}{ADMIN_BASE}</code>
          <p className="mt-2 text-xs text-muted">
            On a new device, open this address, or just type your secret word (<kbd className="rounded border border-line px-1 font-mono">{import.meta.env.VITE_OWNER_WORD || 'batcave'}</kbd> by default) anywhere on your site.
          </p>
        </div>
        <div>
          <Button variant="danger" onClick={signOutEverywhere}>
            <SignOut size={16} /> Sign out of all devices
          </Button>
        </div>
      </div>
    </Card>
  );
}
