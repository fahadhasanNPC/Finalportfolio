import { ArrowUp } from '@phosphor-icons/react';

export default function Footer({ name }) {
  return (
    <footer className="relative border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-muted sm:flex-row sm:items-center md:px-8">
        <p>
          © {new Date().getFullYear()} {name}. Built with MongoDB, Express, React and Node.
        </p>
        <div className="flex items-center gap-4">
          <span className="hidden font-mono text-xs md:inline">Tip: type "batman"</span>
          <a href="#top" className="inline-flex items-center gap-1.5 hover:text-fg">
            Back to top <ArrowUp size={14} />
          </a>
        </div>
      </div>
    </footer>
  );
}
