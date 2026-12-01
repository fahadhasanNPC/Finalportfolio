import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Routes, Route, Navigate, NavLink, useNavigate, Link } from 'react-router-dom';
import {
  Gauge, User, Briefcase, Code, GraduationCap, Certificate, Lightning, FilmSlate, Quotes, Television, Lightbulb, Tray, Gear, SignOut, ArrowSquareOut, List, X,
} from '@phosphor-icons/react';
import { api, getToken, setToken } from '../lib/api.js';
import { cx } from '../lib/utils.js';
import ThemePicker from '../components/ThemePicker.jsx';
import Login from './Login.jsx';
import Overview from './Overview.jsx';
import ProfileEditor from './ProfileEditor.jsx';
import Watchlist from './Watchlist.jsx';
import Suggestions from './Suggestions.jsx';
import ItemsManager from './ItemsManager.jsx';
import Messages from './Messages.jsx';
import Settings from './Settings.jsx';
import { ToastProvider } from './Toast.jsx';
import { adminPath, markOwnerDevice, hasLiveSession } from '../lib/owner.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const NAV = [
  { to: '', label: 'Overview', icon: Gauge, end: true },
  { to: 'profile', label: 'Profile', icon: User },
  { to: 'experience', label: 'Experience', icon: Briefcase },
  { to: 'projects', label: 'Projects', icon: Code },
  { to: 'education', label: 'Education', icon: GraduationCap },
  { to: 'certifications', label: 'Certifications', icon: Certificate },
  { to: 'skills', label: 'Skills', icon: Lightning },
  { to: 'interests', label: 'Interests', icon: FilmSlate },
  { to: 'lines', label: 'Lines', icon: Quotes },
  { to: 'watchlist', label: 'Watchlist', icon: Television },
  { to: 'messages', label: 'Messages', icon: Tray },
  { to: 'suggestions', label: 'Suggestions', icon: Lightbulb },
  { to: 'settings', label: 'Settings', icon: Gear },
];

export default function AdminApp() {
  const [token, setTok] = useState(() => (hasLiveSession() ? getToken() : null));
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Dashboard';
    const onLogout = () => setTok(null);
    window.addEventListener('pf:logout', onLogout);
    return () => window.removeEventListener('pf:logout', onLogout);
  }, []);

  const login = useCallback((t) => {
    setToken(t);
    setTok(t);
    markOwnerDevice(); // your site will now show you the Dashboard button
  }, []);
  const logout = useCallback(() => {
    setToken(null);
    setTok(null);
    navigate(adminPath('login'));
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ token, login, logout }}>
      <ToastProvider>
        <Routes>
          <Route path="login" element={token ? <Navigate to={adminPath()} replace /> : <Login />} />
          <Route path="*" element={token ? <Shell /> : <Navigate to={adminPath('login')} replace />} />
        </Routes>
      </ToastProvider>
    </AuthContext.Provider>
  );
}

function Shell() {
  const { logout } = useAuth();
  const [unread, setUnread] = useState(0);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    api('/admin/stats', { auth: true })
      .then((s) => setUnread(s.unread))
      .catch(() => {});
  }, []);

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-3">
      <Link to={adminPath()} className="mb-4 px-3 pt-2 font-mono text-sm font-semibold">
        Dashboard<span className="text-accent">.</span>
      </Link>
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={label}
          to={adminPath(to)}
          end={end}
          onClick={() => setMenu(false)}
          className={({ isActive }) =>
            cx('flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition', isActive ? 'bg-accent/15 text-fg' : 'text-muted hover:bg-surface hover:text-fg')
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={18} weight={isActive ? 'fill' : 'regular'} className={isActive ? 'text-accent' : undefined} />
              <span className="flex-1">{label}</span>
              {label === 'Messages' && unread > 0 && (
                <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-fg">{unread}</span>
              )}
            </>
          )}
        </NavLink>
      ))}
      <div className="mt-auto space-y-1 border-t border-line pt-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted hover:bg-surface hover:text-fg">
          <ArrowSquareOut size={18} /> View site
        </a>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted hover:bg-surface hover:text-fg">
          <SignOut size={18} /> Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-[100dvh]">
      <aside className="sticky top-0 hidden h-[100dvh] w-60 shrink-0 border-r border-line bg-surface/40 lg:block">{sidebar}</aside>

      {menu && (
        <div className="fixed inset-0 z-50 bg-black/50 lg:hidden" onClick={() => setMenu(false)}>
          <aside className="h-full w-64 border-r border-line bg-elevated" onClick={(e) => e.stopPropagation()}>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/80 px-4 backdrop-blur-xl md:px-8">
          <button className="grid size-9 place-items-center rounded-full text-muted lg:hidden" onClick={() => setMenu((m) => !m)} aria-label="Menu">
            {menu ? <X size={20} /> : <List size={20} />}
          </button>
          <span className="hidden text-sm text-muted lg:block">Manage everything visitors see on your portfolio.</span>
          <ThemePicker />
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
          <Routes>
            <Route index element={<Overview />} />
            <Route path="profile" element={<ProfileEditor />} />
            <Route path="experience" element={<ItemsManager type="experience" />} />
            <Route path="projects" element={<ItemsManager type="project" />} />
            <Route path="education" element={<ItemsManager type="education" />} />
            <Route path="certifications" element={<ItemsManager type="certification" />} />
            <Route path="skills" element={<ItemsManager type="skill" />} />
            <Route path="interests" element={<ItemsManager type="interest" />} />
            <Route path="lines" element={<ItemsManager type="quote" />} />
            <Route path="watchlist" element={<Watchlist />} />
            <Route path="suggestions" element={<Suggestions />} />
            <Route path="messages" element={<Messages onUnreadChange={setUnread} />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to={adminPath()} replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, sub, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
