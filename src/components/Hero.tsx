import { ButtonLink } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { DownloadButton } from '@/components/DownloadButton';

const HERO_STATS = [
  { value: '95+', label: 'Reference families' },
  { value: '2,000+', label: 'Board layouts' },
  { value: '12,000+', label: 'Measurement baselines' }
];

export function Hero() {
  return (
    <div className="relative overflow-hidden bg-deep text-white">
      <div
        aria-hidden="true"
        className="sb-grid-texture pointer-events-none absolute inset-0 opacity-[0.35] sb-fade-bottom"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand/20 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <Badge tone="onDark">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              Desktop workspace for board-level repair
            </Badge>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Structured hardware reference,
              <span className="block text-accent">built for repair work.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-deep-muted sm:text-lg">
              Schematics Board brings board layout viewing, circuit reference,
              diode and voltage measurement baselines and component maps into a
              single licensed desktop application — so you can diagnose at board
              level without switching between scattered notes.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-start">
              <DownloadButton variant="inverse" showPendingHint={false} />
              <ButtonLink
                href="/pricing"
                variant="secondary"
                size="lg"
                className="border-white/20 bg-transparent text-white hover:border-white/40 hover:text-white"
              >
                View pricing
              </ButtonLink>
            </div>

            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-7">
              {HERO_STATS.map((stat) => (
                <div key={stat.label}>
                  <dt className="sr-only">{stat.label}</dt>
                  <dd>
                    <span className="block text-2xl font-semibold text-white sb-tabular">
                      {stat.value}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-deep-muted">
                      {stat.label}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Illustrative board reference panel — decorative, hidden from AT. */}
          <div aria-hidden="true" className="relative">
            <div className="rounded-xl border border-white/10 bg-deep-soft/80 p-4 shadow-lift backdrop-blur">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  <span className="font-mono text-[0.7rem] uppercase tracking-caps text-deep-muted">
                    Board view · layer 3
                  </span>
                </div>
                <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[0.65rem] text-deep-muted">
                  ref 4.2 mV
                </span>
              </div>

              <div className="sb-grid-texture mt-4 rounded-lg border border-white/10 bg-deep p-5">
                <svg viewBox="0 0 320 200" className="h-auto w-full" role="presentation">
                  <g stroke="rgba(25,180,201,0.55)" strokeWidth="1.4" fill="none">
                    <path d="M20 40h60v40h70" />
                    <path d="M20 120h40v-30h80" />
                    <path d="M150 40v60h60v50" />
                    <path d="M210 100h80" />
                    <path d="M90 150h110" />
                  </g>
                  <g fill="rgba(255,255,255,0.85)">
                    <circle cx="20" cy="40" r="3" />
                    <circle cx="20" cy="120" r="3" />
                    <circle cx="150" cy="150" r="3" />
                    <circle cx="290" cy="100" r="3" />
                  </g>
                  <g fill="rgba(25,180,201,0.18)" stroke="rgba(25,180,201,0.65)" strokeWidth="1">
                    <rect x="80" y="30" width="70" height="20" rx="3" />
                    <rect x="140" y="90" width="55" height="45" rx="3" />
                    <rect x="215" y="130" width="45" height="28" rx="3" />
                  </g>
                  <g fill="rgba(255,255,255,0.45)" fontFamily="monospace" fontSize="8">
                    <text x="88" y="44">PMIC-A2</text>
                    <text x="148" y="115">U19</text>
                    <text x="221" y="147">CON-J3</text>
                  </g>
                </svg>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {['Diode mode', 'Voltage', 'Continuity'].map((label, index) => (
                  <div
                    key={label}
                    className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-2"
                  >
                    <span className="block font-mono text-[0.65rem] uppercase tracking-caps text-deep-muted">
                      {label}
                    </span>
                    <span className="mt-1 block font-mono text-xs text-white">
                      {['0.482', '3.317 V', 'OK'][index]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
