import type { ReactNode } from 'react';

export function Container({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={['mx-auto w-full max-w-6xl px-5 sm:px-6 lg:px-8', className ?? ''].join(' ').trim()}>
      {children}
    </div>
  );
}

interface SectionProps {
  children: ReactNode;
  id?: string;
  className?: string;
  /** Adds vertical rhythm by default; set false for tightly packed sections. */
  padded?: boolean;
  'aria-labelledby'?: string;
}

export function Section({
  children,
  id,
  className,
  padded = true,
  'aria-labelledby': labelledBy
}: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={[padded ? 'py-16 sm:py-20 lg:py-24' : '', className ?? ''].join(' ').trim()}
    >
      <Container>{children}</Container>
    </section>
  );
}

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  /** Heading level keeps document outline valid per page. */
  as?: 'h1' | 'h2' | 'h3';
  align?: 'left' | 'center';
  id?: string;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  as: Heading = 'h2',
  align = 'left',
  id,
  className
}: SectionHeadingProps) {
  const alignment =
    align === 'center' ? 'text-center items-center mx-auto' : 'text-left items-start';

  return (
    <div className={['flex max-w-2xl flex-col gap-3', alignment, className ?? ''].join(' ').trim()}>
      {eyebrow ? (
        <span className="text-xs font-semibold uppercase tracking-caps text-brand-strong">
          {eyebrow}
        </span>
      ) : null}
      <Heading
        id={id}
        className={
          Heading === 'h1'
            ? 'text-3xl font-semibold leading-tight text-ink sm:text-4xl lg:text-5xl'
            : 'text-2xl font-semibold leading-tight text-ink sm:text-3xl'
        }
      >
        {title}
      </Heading>
      {description ? (
        <p className="text-base leading-7 text-muted">{description}</p>
      ) : null}
    </div>
  );
}

/** Consistent bordered panel used across marketing and legal pages. */
export function Panel({
  children,
  className,
  as: Tag = 'div'
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'article' | 'aside' | 'li';
}) {
  return (
    <Tag
      className={[
        'rounded-xl border border-line bg-surface p-6 shadow-card',
        className ?? ''
      ].join(' ').trim()}
    >
      {children}
    </Tag>
  );
}
