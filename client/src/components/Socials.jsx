import { GithubLogo, LinkedinLogo, XLogo, FacebookLogo, Globe } from '@phosphor-icons/react';
import { cx } from '../lib/utils.js';

const LINKS = [
  ['github', 'GitHub', GithubLogo],
  ['linkedin', 'LinkedIn', LinkedinLogo],
  ['x', 'X', XLogo],
  ['facebook', 'Facebook', FacebookLogo],
  ['website', 'Website', Globe],
];

export default function Socials({ profile, className }) {
  const items = LINKS.filter(([k]) => profile[k]);
  if (!items.length) return null;
  return (
    <div className={cx('flex items-center gap-1', className)}>
      {items.map(([k, label, Icon]) => (
        <a
          key={k}
          href={profile[k]}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          className="grid size-10 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-accent"
        >
          <Icon size={20} />
        </a>
      ))}
    </div>
  );
}
