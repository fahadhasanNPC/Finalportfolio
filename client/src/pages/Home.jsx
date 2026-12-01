import { useCallback, useEffect, useMemo, useState } from 'react';
import { SECTIONS, DEFAULT_SETTINGS, withAllSections } from '@shared/schemas.js';
import { usePortfolio, trackVisit } from '../lib/usePortfolio.js';
import { useTheme } from '../lib/theme.jsx';
import Nav from '../components/Nav.jsx';
import Hero from '../components/Hero.jsx';
import { About, Experience, Education, Skills } from '../components/Sections.jsx';
import Projects from '../components/Projects.jsx';
import Interests from '../components/Interests.jsx';
import Contact from '../components/Contact.jsx';
import Footer from '../components/Footer.jsx';
import CommandPalette from '../components/CommandPalette.jsx';
import SignalOverlay from '../components/SignalOverlay.jsx';
import LaserField from '../components/LaserField.jsx';
import Skyline from '../components/Skyline.jsx';
import GitHub, { githubUser } from '../components/GitHub.jsx';
import Watchlist from '../components/Watchlist.jsx';
import Suggest from '../components/Suggest.jsx';
import OwnerButton from '../components/OwnerButton.jsx';
import { useNavigate } from 'react-router-dom';
import { ADMIN_BASE } from '../lib/owner.js';

const SECRET = 'batman';
const OWNER_WORD = import.meta.env.VITE_OWNER_WORD || 'batcave';

export default function Home() {
  const { data, loading } = usePortfolio();
  const { setDefaultTheme } = useTheme();
  const [palette, setPalette] = useState(false);
  const [signal, setSignal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (data?.settings?.theme) setDefaultTheme(data.settings.theme);
    if (data && !data.demo) trackVisit();
  }, [data, setDefaultTheme]);

  // SEO basics from your profile.
  useEffect(() => {
    if (!data) return;
    const { profile, settings } = data;
    const title = [profile.name, profile.title].filter(Boolean).join(' | ');
    const desc = settings.seoDescription || profile.tagline || '';
    document.title = title || 'Portfolio';
    for (const [sel, val] of [
      ['meta[name="description"]', desc],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', desc],
    ]) {
      document.querySelector(sel)?.setAttribute('content', val);
    }
  }, [data]);

  // Cmd/Ctrl + K opens the command menu; typing the secret word lights the signal.
  useEffect(() => {
    let buffer = '';
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      if (e.key.length === 1) {
        buffer = (buffer + e.key.toLowerCase()).slice(-12);
        if (buffer.endsWith(SECRET)) {
          buffer = '';
          setSignal(true);
        } else if (buffer.endsWith(OWNER_WORD)) {
          // Hidden owner shortcut: type "batcave" to open the dashboard sign-in.
          buffer = '';
          navigate(ADMIN_BASE);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  const openSignal = useCallback(() => setSignal(true), []);
  const closeSignal = useCallback(() => setSignal(false), []);

  const visible = useMemo(() => {
    if (!data) return [];
    const { items } = data;
    const hasContent = {
      about: Boolean(data.profile.bio),
      experience: items.experience.length > 0,
      projects: items.project.length > 0,
      github: Boolean(githubUser(data.profile.github)),
      education: items.education.length + items.certification.length > 0,
      skills: items.skill.length > 0,
      interests: items.interest.length > 0,
      watchlist: Boolean(data.meta?.watchlist),
      suggest: Boolean(data.meta?.suggest),
      contact: true,
    };
    const order = withAllSections(data.settings.sections?.length ? data.settings.sections : DEFAULT_SETTINGS.sections);
    return order.filter((s) => s.visible && hasContent[s.key]).map((s) => SECTIONS.find((x) => x.key === s.key)).filter(Boolean);
  }, [data]);

  if (loading) return <HomeSkeleton />;

  const { profile, items } = data;
  const render = {
    about: () => <About profile={profile} items={items} />,
    experience: () => <Experience items={items.experience} />,
    projects: () => <Projects items={items.project} />,
    github: () => <GitHub url={profile.github} />,
    education: () => <Education education={items.education} certifications={items.certification} />,
    skills: () => <Skills items={items.skill} />,
    interests: () => <Interests items={items.interest} />,
    watchlist: () => <Watchlist />,
    suggest: () => <Suggest />,
    contact: () => <Contact profile={profile} />,
  };

  return (
    <div className="grain relative min-h-[100dvh]">
      <LaserField />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg">
        Skip to content
      </a>
      <Nav name={profile.name} links={visible} onOpenPalette={() => setPalette(true)} />
      <main id="main" className="relative">
        <Hero profile={profile} hasProjects={visible.some((s) => s.key === 'projects')} lines={items.quote} lineSource={data.settings.lineSource} />
        {visible.map((s) => (
          <div key={s.key}>{render[s.key]()}</div>
        ))}
      </main>
      <Skyline />
      <Footer name={profile.name} />
      <CommandPalette open={palette} onClose={() => setPalette(false)} links={visible} profile={profile} onSignal={openSignal} />
      <SignalOverlay open={signal} onClose={closeSignal} name={profile.name} emblem={profile.signalEmblem} />
      <OwnerButton />
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto grid min-h-[100dvh] max-w-6xl items-center gap-12 px-5 pt-24 md:grid-cols-[1.3fr_0.7fr] md:px-8" aria-busy="true">
      <div className="space-y-5">
        <div className="skeleton h-6 w-44 rounded-full" />
        <div className="skeleton h-16 w-4/5 rounded-2xl" />
        <div className="skeleton h-6 w-1/2 rounded-full" />
        <div className="skeleton h-5 w-3/4 rounded-full" />
        <div className="flex gap-3 pt-4">
          <div className="skeleton h-11 w-40 rounded-full" />
          <div className="skeleton h-11 w-32 rounded-full" />
        </div>
      </div>
      <div className="skeleton mx-auto aspect-[4/5] w-full max-w-sm rounded-3xl" />
    </div>
  );
}
