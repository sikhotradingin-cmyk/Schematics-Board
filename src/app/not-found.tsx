import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';

export default function NotFound() {
  return (
    <Container className="py-24">
      <div className="mx-auto max-w-xl text-center">
        <p className="font-mono text-xs uppercase tracking-caps text-brand-strong">
          404 · Not found
        </p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-ink">
          That page does not exist
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          The link may be out of date, or the page may have moved. These routes
          cover everything on the site.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/">Back to overview</ButtonLink>
          <ButtonLink href="/pricing" variant="secondary">
            View pricing
          </ButtonLink>
          <ButtonLink href="/download" variant="secondary">
            Download
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
