import Link from 'next/link';
import { FOOTER_GROUPS } from '@/data/site';
import { getPublicConfig } from '@/lib/public-config';

export function Footer() {
  const { supportEmail, legalEntity, siteUrl } = getPublicConfig();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-deep-line bg-deep text-deep-muted">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr] lg:gap-14">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-deep-soft ring-1 ring-white/10"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 7h6a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h12" className="text-accent" />
                </svg>
              </span>
              <span className="text-sm font-semibold text-white">
                Schematics<span className="text-accent"> Board</span>
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-6">
              Licensed hardware diagnostics and circuit reference software for
              independent repair engineers. Board layout viewing, measurement
              baselines and structured reference material in one desktop
              workspace.
            </p>
            <a
              href={`mailto:${supportEmail}`}
              className="mt-4 inline-block text-sm font-medium text-white underline-offset-4 hover:underline"
            >
              {supportEmail}
            </a>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-xs font-semibold uppercase tracking-caps text-white/70">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 border-t border-deep-line pt-6">
          <p className="text-xs leading-6">
            <span className="font-medium text-white/80">Responsible use.</span>{' '}
            Schematics Board provides diagnostic reference material for
            legitimate independent repair work. Reference content is descriptive
            technical information only. Always verify measurements against the
            specific board you are servicing, and comply with applicable law and
            the rights of hardware manufacturers.
          </p>
          <div className="mt-5 flex flex-col gap-2 text-xs sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {year} {legalEntity}. All rights reserved.
            </p>
            <p className="font-mono text-[0.7rem] tracking-tight">
              {siteUrl.replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
