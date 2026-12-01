// Single source of truth for content types. Used by the API (validation)
// and the dashboard (auto-generated forms). Add a field here and it shows up
// in the dashboard editor automatically.

export const THEMES = [
  { id: 'neon', name: 'Neon Night', mode: 'dark', swatch: ['#0b0e17', '#5ce1ee'] },
  { id: 'knight', name: 'Dark Knight', mode: 'dark', swatch: ['#0a0a0b', '#f2c230'] },
  { id: 'signal', name: 'Signal', mode: 'dark', swatch: ['#070b14', '#ffd34d'] },
  { id: 'asylum', name: 'Asylum', mode: 'dark', swatch: ['#090d0b', '#8fd16a'] },
  { id: 'manor', name: 'Manor', mode: 'light', swatch: ['#f3f4f6', '#8a6406'] },
];

export const SECTIONS = [
  { key: 'about', label: 'About' },
  { key: 'experience', label: 'Experience' },
  { key: 'projects', label: 'Projects' },
  { key: 'github', label: 'GitHub' },
  { key: 'education', label: 'Education' },
  { key: 'skills', label: 'Skills' },
  { key: 'interests', label: 'Interests' },
  { key: 'watchlist', label: 'Watchlist' },
  { key: 'suggest', label: 'Suggest' },
  { key: 'contact', label: 'Contact' },
];

export const INTEREST_CATEGORIES = ['Movies', 'Music', 'Sports', 'Books & Learning', 'Other'];
export const SKILL_CATEGORIES = ['Languages', 'Frontend', 'Backend', 'Database', 'DevOps & Cloud', 'Tools', 'Other'];

export const PROFILE_FIELDS = [
  { name: 'name', label: 'Full name', type: 'text', required: true },
  { name: 'title', label: 'Headline / role', type: 'text', help: 'e.g. Full-stack developer' },
  { name: 'tagline', label: 'Short intro (max ~20 words)', type: 'textarea', rows: 2 },
  { name: 'bio', label: 'About me', type: 'textarea', rows: 6, help: 'Blank line = new paragraph' },
  { name: 'avatar', label: 'Profile photo', type: 'image' },
  { name: 'location', label: 'Location', type: 'text' },
  { name: 'email', label: 'Public email', type: 'email' },
  { name: 'phone', label: 'Phone (optional)', type: 'text' },
  { name: 'resumeUrl', label: 'Resume (PDF)', type: 'file', accept: 'application/pdf' },
  { name: 'available', label: 'Show "Open to opportunities" badge', type: 'boolean' },
  { name: 'signalEmblem', label: 'Signal emblem', type: 'image', help: 'Your own logo, projected in the searchlight. A dark logo on a white or transparent background works best. Leave empty to show your initials.' },
  { name: 'github', label: 'GitHub URL', type: 'url' },
  { name: 'myanimelist', label: 'MyAnimeList username', type: 'text', max: 40, help: 'Your public anime list appears in the Watchlist section. Needs MAL_CLIENT_ID set on the server.' },
  { name: 'linkedin', label: 'LinkedIn URL', type: 'url' },
  { name: 'x', label: 'X / Twitter URL', type: 'url' },
  { name: 'facebook', label: 'Facebook URL', type: 'url' },
  { name: 'website', label: 'Other website', type: 'url' },
];

export const SUGGEST_CATEGORIES = ['Movie', 'Show', 'Anime', 'Game', 'Music', 'Book', 'Other'];
export const WATCH_STATUSES = [
  { id: 'all', label: 'All' },
  { id: 'watching', label: 'Watching' },
  { id: 'watched', label: 'Watched' },
  { id: 'want', label: 'Want to watch' },
];

export const LINE_KINDS = ['Poetry', 'Advice', 'Motivation', 'Thought'];
export const LINE_SOURCES = [
  { id: 'web', label: 'From the internet', help: 'Fresh quotes fetched live, refreshed every hour' },
  { id: 'mine', label: 'My lines only', help: 'Only the lines you add in Dashboard > Lines' },
  { id: 'both', label: 'Mix of both', help: 'Your lines mixed in with quotes from the internet' },
];
export const LINE_MAX = 180; // about three lines in the hero, so the layout never jumps

export const SCHEMAS = {
  experience: {
    label: 'Experience',
    singular: 'role',
    title: 'role',
    subtitle: 'company',
    fields: [
      { name: 'role', label: 'Role', type: 'text', required: true },
      { name: 'company', label: 'Company', type: 'text', required: true },
      { name: 'employment', label: 'Type', type: 'select', options: ['Full-time', 'Part-time', 'Internship', 'Freelance', 'Contract', 'Volunteer'] },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'start', label: 'Start', type: 'month' },
      { name: 'end', label: 'End', type: 'month', help: 'Leave empty if you work here now' },
      { name: 'description', label: 'Highlights', type: 'textarea', rows: 5, help: 'One highlight per line' },
      { name: 'tech', label: 'Tech used', type: 'tags' },
      { name: 'url', label: 'Company website', type: 'url' },
      { name: 'logo', label: 'Logo', type: 'image' },
    ],
  },
  project: {
    label: 'Projects',
    singular: 'project',
    title: 'title',
    subtitle: 'summary',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'summary', label: 'One-line summary', type: 'text' },
      { name: 'description', label: 'Full description', type: 'textarea', rows: 6, help: 'Shown in the project popup' },
      { name: 'tags', label: 'Tags / stack', type: 'tags' },
      { name: 'cover', label: 'Cover image', type: 'image' },
      { name: 'repo', label: 'Source code URL', type: 'url' },
      { name: 'live', label: 'Live demo URL', type: 'url' },
      { name: 'year', label: 'Year', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: ['Completed', 'In progress', 'Archived'] },
      { name: 'featured', label: 'Featured (shown larger)', type: 'boolean' },
    ],
  },
  education: {
    label: 'Education',
    singular: 'entry',
    title: 'degree',
    subtitle: 'institution',
    fields: [
      { name: 'degree', label: 'Degree', type: 'text', required: true },
      { name: 'field', label: 'Field of study', type: 'text' },
      { name: 'institution', label: 'Institution', type: 'text', required: true },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'start', label: 'Start', type: 'month' },
      { name: 'end', label: 'End', type: 'month' },
      { name: 'grade', label: 'Result / CGPA', type: 'text' },
      { name: 'description', label: 'Notes (thesis, activities)', type: 'textarea', rows: 4 },
      { name: 'logo', label: 'Logo', type: 'image' },
    ],
  },
  certification: {
    label: 'Certifications',
    singular: 'certificate',
    title: 'title',
    subtitle: 'issuer',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'issuer', label: 'Issuer', type: 'text' },
      { name: 'date', label: 'Date', type: 'month' },
      { name: 'url', label: 'Credential URL', type: 'url' },
    ],
  },
  skill: {
    label: 'Skills',
    singular: 'skill',
    title: 'name',
    subtitle: 'category',
    fields: [
      { name: 'name', label: 'Skill', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'select', options: SKILL_CATEGORIES },
      { name: 'level', label: 'Comfort level', type: 'select', options: ['Learning', 'Comfortable', 'Strong'] },
    ],
  },
  interest: {
    label: 'Interests',
    singular: 'interest',
    title: 'title',
    subtitle: 'category',
    fields: [
      { name: 'category', label: 'Category', type: 'select', options: INTEREST_CATEGORIES, required: true },
      { name: 'title', label: 'Title', type: 'text', required: true, help: 'Movie, album, team, book, hobby...' },
      { name: 'subtitle', label: 'Subtitle', type: 'text', help: 'Director, artist, league, author...' },
      { name: 'note', label: 'Why I like it', type: 'textarea', rows: 3 },
      { name: 'image', label: 'Image', type: 'image' },
      { name: 'link', label: 'Link', type: 'url' },
      { name: 'rating', label: 'Rating (1-5)', type: 'number', min: 1, max: 5 },
    ],
  },
  quote: {
    label: 'Lines',
    singular: 'line',
    title: 'text',
    subtitle: 'author',
    fields: [
      {
        name: 'text',
        label: 'Line',
        type: 'textarea',
        rows: 3,
        required: true,
        max: LINE_MAX,
        help: 'A poem fragment, advice or a motivating thought. Up to 180 characters keeps it to about three lines on your homepage.',
      },
      { name: 'author', label: 'Author', type: 'text', max: 60, help: 'Leave empty if the words are your own' },
      { name: 'kind', label: 'Kind', type: 'select', options: LINE_KINDS },
    ],
  },
};

export const DEFAULT_SETTINGS = {
  theme: 'neon',
  lineSource: 'web',
  seoDescription: '',
  sections: SECTIONS.map((s) => ({ key: s.key, visible: true })),
};

// Saved section lists from older versions may miss newer sections: add them
// right after their neighbour in the default order so nothing disappears.
export function withAllSections(list) {
  const out = (Array.isArray(list) && list.length ? list : []).filter((x) => SECTIONS.some((s) => s.key === x.key));
  SECTIONS.forEach((sec, i) => {
    if (out.some((x) => x.key === sec.key)) return;
    const prev = i === 0 ? -1 : out.findIndex((x) => x.key === SECTIONS[i - 1].key);
    out.splice(i === 0 ? 0 : prev >= 0 ? prev + 1 : out.length, 0, { key: sec.key, visible: true });
  });
  return out;
}

// Turn a flat list of items into { type: [ {_id, ...data} ] }
export function groupItems(items) {
  const out = Object.fromEntries(Object.keys(SCHEMAS).map((k) => [k, []]));
  for (const it of items) {
    if (!out[it.type]) continue;
    out[it.type].push({ _id: String(it._id), ...it.data });
  }
  return out;
}
