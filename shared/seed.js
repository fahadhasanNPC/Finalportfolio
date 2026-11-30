// Starting point on first run: a blank profile and no items.
// Nothing here is real data. Everything you see on the site comes from
// what you enter in the dashboard (/admin). Empty sections stay hidden.
import { DEFAULT_SETTINGS } from './schemas.js';

export const DEFAULT_PROFILE = {
  name: 'Your Name',
  title: 'CSE Graduate',
  tagline: 'Sign in to the dashboard to add your intro, photo, projects and story.',
  bio: '',
  avatar: '',
  location: '',
  email: '',
  phone: '',
  resumeUrl: '',
  available: true,
  github: '',
  linkedin: '',
  x: '',
  facebook: '',
  website: '',
};

export { DEFAULT_SETTINGS };

export const DEFAULT_ITEMS = [];
