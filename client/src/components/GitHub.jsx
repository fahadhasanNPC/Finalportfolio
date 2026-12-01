import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, GitFork, GithubLogo, Star } from '@phosphor-icons/react';
import { Section, SectionHeading, Reveal } from './ui.jsx';

// Live GitHub activity: an animated contribution grid with a scanner line,
// a few numbers and the repositories pushed to most recently.
// Data comes straight from public APIs in the visitor's browser and is
// cached for an hour so the page stays well under GitHub's rate limit.

export function githubUser(url) {
  if (!url) return '';
  const m = String(url).trim().match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})\/?/i);
  if (m) return m[1];
  return /^[A-Za-z0-9-]{1,39}$/.test(url.trim()) ? url.trim() : '';
}

const TTL = 60 * 60 * 1000;

async function cached(key, url) {
  try {
    const hit = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (hit && Date.now() - hit.t < TTL) return hit.v;
  } catch {}
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  const v = await res.json();
  try {
    sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v }));
  } catch {}
  return v;
}

function useGitHub(user) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const u = encodeURIComponent(user);
    Promise.allSettled([
      cached(`gh_user_${user}`, `https://api.github.com/users/${u}`),
      cached(`gh_repos_${user}`, `https://api.github.com/users/${u}/repos?sort=pushed&per_page=30`),
      cached(`gh_contrib_${user}`, `https://github-contributions-api.jogruber.de/v4/${u}?y=last`),
    ]).then(([p, r, c]) => {
      if (!alive) return;
      setState({
        loading: false,
        profile: p.status === 'fulfilled' ? p.value : null,
        repos: r.status === 'fulfilled' && Array.isArray(r.value) ? r.value.filter((x) => !x.fork) : [],
        contrib: c.status === 'fulfilled' ? c.value : null,
      });
    });
    return () => {
      alive = false;
    };
  }, [user]);
  return state;
}

// Arrange days into week columns, Sunday first, padding the first week.
function toWeeks(days) {
  if (!days?.length) return [];
  const weeks = [];
  let week = new Array(new Date(days[0].date + 'T00:00:00').getDay()).fill(null);
  for (const d of days) {
    week.push(d);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) weeks.push(week);
  return weeks;
}

function ContributionGrid({ contrib }) {
  const ref = useRef(null);
  const [go, setGo] = useState(false);
  const weeks = toWeeks(contrib.contributions);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Show the most recent weeks first on small screens.
    el.scrollLeft = el.scrollWidth;
    if (!('IntersectionObserver' in window)) return setGo(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setGo(true), io.disconnect()), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="overflow-x-auto pb-2 [scrollbar-width:thin]">
      <div className={`gh-grid relative flex w-full gap-[3px]${go ? ' go' : ''}`}>
        {weeks.map((w, wi) => (
          <div key={wi} className="flex min-w-[11px] max-w-[18px] flex-1 flex-col gap-[3px]">
            {w.map((d, di) =>
              d ? (
                <span
                  key={d.date}
                  title={`${d.count} contribution${d.count === 1 ? '' : 's'} on ${d.date}`}
                  className={`gh-cell l${d.level}`}
                  style={{ transitionDelay: `${wi * 16 + di * 9}ms` }}
                />
              ) : (
                <span key={`e${di}`} className="aspect-square w-full" />
              ),
            )}
          </div>
        ))}
        <span aria-hidden className="gh-scan" />
      </div>
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div>
      <p className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{value}</p>
      <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{label}</p>
    </div>
  );
}

export default function GitHub({ url }) {
  const user = githubUser(url);
  const { loading, profile, repos, contrib } = useGitHub(user);
  if (!user) return null;

  const total = contrib?.total ? Object.values(contrib.total).reduce((a, b) => a + b, 0) : null;
  const stars = repos?.reduce((a, r) => a + (r.stargazers_count || 0), 0) ?? 0;
  const langs = Object.entries(
    (repos || []).reduce((acc, r) => (r.language ? ((acc[r.language] = (acc[r.language] || 0) + 1), acc) : acc), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([l]) => l);
  const top = (repos || []).slice(0, 4);
  const failed = !loading && !profile && !contrib && !top.length;

  return (
    <Section id="github">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading title="On GitHub" sub={`Live from @${user}. This updates on its own whenever I push code.`} />
        <Reveal className="mb-12 md:mb-16">
          <a
            href={`https://github.com/${user}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm transition hover:border-accent/60 hover:bg-surface"
          >
            <GithubLogo size={16} weight="fill" /> View profile <ArrowUpRight size={14} />
          </a>
        </Reveal>
      </div>

      {failed ? (
        <p className="text-muted">GitHub activity could not be loaded right now. The profile link above still works.</p>
      ) : (
        <Reveal>
          <div className="rounded-3xl border border-line bg-surface p-6 md:p-8">
            {loading ? (
              <div className="skeleton h-[104px] w-full rounded-xl" />
            ) : contrib ? (
              <ContributionGrid contrib={contrib} />
            ) : null}

            <div className="mt-8 grid grid-cols-2 gap-6 border-t border-line pt-8 md:grid-cols-4">
              <Stat value={loading ? '...' : total ?? '-'} label="Contributions, past year" />
              <Stat value={loading ? '...' : profile?.public_repos ?? repos.length} label="Public repos" />
              <Stat value={loading ? '...' : stars} label="Stars earned" />
              <Stat value={loading ? '...' : profile?.followers ?? '-'} label="Followers" />
            </div>
            {langs.length > 0 && (
              <p className="mt-6 font-mono text-xs text-muted">
                Mostly writing: <span className="text-fg">{langs.join(', ')}</span>
              </p>
            )}
          </div>
        </Reveal>
      )}

      {top.length > 0 && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {top.map((r, i) => (
            <Reveal key={r.id} delay={i * 0.05}>
              <a
                href={r.html_url}
                target="_blank"
                rel="noreferrer"
                className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition hover:border-accent/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-mono text-sm font-medium group-hover:text-accent">{r.name}</p>
                  <ArrowUpRight size={14} className="shrink-0 text-muted transition group-hover:text-accent" />
                </div>
                {r.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{r.description}</p>}
                <div className="mt-auto flex items-center gap-4 pt-4 font-mono text-xs text-muted">
                  {r.language && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-accent" /> {r.language}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1"><Star size={12} /> {r.stargazers_count}</span>
                  <span className="inline-flex items-center gap-1"><GitFork size={12} /> {r.forks_count}</span>
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      )}
    </Section>
  );
}
