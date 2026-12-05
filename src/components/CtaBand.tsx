import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';
import { DownloadButton } from '@/components/DownloadButton';

interface CtaBandProps {
  title?: string;
  description?: string;
  /** Shows the download button alongside the pricing button. */
  includeDownload?: boolean;
}

/** Closing call to action reused across the marketing pages. */
export function CtaBand({
  title = 'Put structured reference behind your next diagnosis',
  description = 'Download the desktop application, pick the plan that fits how long you plan to keep the tool, and activate in under a minute.',
  includeDownload = true
}: CtaBandProps) {
  return (
    <div className="border-t border-line bg-surface-raised py-16 sm:py-20">
      <Container>
        <div className="rounded-2xl border border-line bg-surface p-8 shadow-card sm:p-10 lg:flex lg:items-center lg:justify-between lg:gap-12">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold leading-tight text-ink sm:text-3xl">
              {title}
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted">{description}</p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:shrink-0">
            <ButtonLink href="/pricing" size="lg">
              View plans
            </ButtonLink>
            {includeDownload ? (
              <DownloadButton size="lg" showPendingHint={false} />
            ) : null}
          </div>
        </div>
      </Container>
    </div>
  );
}
