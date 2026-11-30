import { useEffect, useState } from 'react';
import { api } from './api.js';
import { DEFAULT_PROFILE, DEFAULT_ITEMS } from '@shared/seed.js';
import { DEFAULT_SETTINGS, groupItems } from '@shared/schemas.js';

const demoData = () => ({
  profile: DEFAULT_PROFILE,
  settings: DEFAULT_SETTINGS,
  items: groupItems(DEFAULT_ITEMS),
  demo: true,
});

export function usePortfolio() {
  const [state, setState] = useState({ data: null, loading: true });

  useEffect(() => {
    let alive = true;
    api('/portfolio')
      .then((data) => alive && setState({ data, loading: false }))
      // If the API is unreachable (e.g. static preview), show sample content.
      .catch(() => alive && setState({ data: demoData(), loading: false }));
    return () => {
      alive = false;
    };
  }, []);

  return state;
}

// Count one visit per browser session.
export function trackVisit() {
  try {
    if (sessionStorage.getItem('pf_visit')) return;
    sessionStorage.setItem('pf_visit', '1');
  } catch {
    return;
  }
  api('/visit', { method: 'POST', body: {} }).catch(() => {});
}
