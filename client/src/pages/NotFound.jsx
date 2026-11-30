import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="grid min-h-[100dvh] place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-sm text-accent">404</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-6xl">Nothing in this alley.</h1>
        <p className="mt-4 text-muted">The page you are looking for does not exist.</p>
        <Link to="/" className="mt-8 inline-flex rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg">
          Back home
        </Link>
      </div>
    </main>
  );
}
