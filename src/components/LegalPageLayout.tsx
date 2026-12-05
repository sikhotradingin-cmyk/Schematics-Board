import Link from 'next/link';
import type { LegalDocument } from '@/content/legal/types';
import { Container } from '@/components/ui/Section';

/** Builds a table of contents anchor list from the document sections. */
function TableOfContents({ document }: { document: LegalDocument }) {
  return (
    <nav aria-label="On this page" className="lg:sticky lg:top-24">
      <h2 className="text-xs font-semibold uppercase tracking-caps text-muted">
        On this page
      </h2>
      <ul className="mt-3 space-y-2 border-l border-line pl-4">
        {document.sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="block text-[0.82rem] leading-6 text-muted transition-colors hover:text-brand-strong"
            >
              {section.heading}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SectionBody({ document }: { document: LegalDocument }) {
  return (
    <div className="sb-legal">
      {document.sections.map((section) => (
        <section key={section.id} id={section.id} className="scroll-mt-24">
          <h2>{section.heading}</h2>
          {section.blocks.map((block, index) => {
            const key = `${section.id}-${index}`;

            if (block.kind === 'paragraph') {
              return <p key={key}>{block.text}</p>;
            }

            if (block.kind === 'list') {
              const ListTag = block.ordered ? 'ol' : 'ul';
              return (
                <ListTag key={key}>
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ListTag>
              );
            }

            return (
              <aside
                key={key}
                className="my-6 rounded-lg border border-brand/25 bg-brand-soft/50 p-4"
              >
                <p className="!mb-1 text-sm font-semibold text-brand-strong">
                  {block.title}
                </p>
                <p className="!mb-0 text-sm leading-7 text-ink/80">{block.text}</p>
              </aside>
            );
          })}
        </section>
      ))}
    </div>
  );
}

/**
 * Shared shell for the three policy pages: breadcrumb, header, summary,
 * sticky contents and the rendered sections.
 */
export function LegalPageLayout({
  document,
  breadcrumbLabel
}: {
  document: LegalDocument;
  breadcrumbLabel: string;
}) {
  return (
    <div className="bg-canvas">
      <Container className="py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-brand-strong">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-ink">
              {breadcrumbLabel}
            </li>
          </ol>
        </nav>

        <header className="mt-6 max-w-3xl">
          <h1 className="text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            {document.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-muted">{document.description}</p>
          <p className="mt-4 text-xs font-medium uppercase tracking-caps text-muted">
            Last updated {document.lastUpdated}
          </p>
        </header>

        <div className="mt-8 max-w-3xl rounded-xl border border-line bg-brand-soft/40 p-5">
          <p className="text-sm leading-7 text-ink/85">
            <span className="font-semibold text-brand-strong">In short: </span>
            {document.summary}
          </p>
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-[16rem_1fr] lg:gap-16">
          <TableOfContents document={document} />
          <article className="max-w-2xl">
            <SectionBody document={document} />
            <div className="mt-14 rounded-lg border border-line bg-surface p-5">
              <p className="text-sm leading-7 text-muted">
                This document forms part of your agreement with Schematics
                Board. Related reading:{' '}
                <Link
                  href="/privacy-policy"
                  className="font-medium text-brand-strong underline-offset-4 hover:underline"
                >
                  Privacy Policy
                </Link>
                ,{' '}
                <Link
                  href="/terms-and-conditions"
                  className="font-medium text-brand-strong underline-offset-4 hover:underline"
                >
                  Terms & Conditions
                </Link>{' '}
                and{' '}
                <Link
                  href="/refund-policy"
                  className="font-medium text-brand-strong underline-offset-4 hover:underline"
                >
                  Refund Policy
                </Link>
                .
              </p>
            </div>
          </article>
        </div>
      </Container>
    </div>
  );
}
