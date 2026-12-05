import { HARDWARE_CATEGORIES } from '@/data/hardware-categories';
import { SectionHeading } from '@/components/ui/Section';

/** Category overview grid for the home page. */
export function HardwareCategories({ headingId = 'categories-heading' }: { headingId?: string }) {
  return (
    <div>
      <SectionHeading
        id={headingId}
        eyebrow="Coverage"
        title="Hardware families in the reference library"
        description="Organised the way technicians actually search: by platform, board area and measurement type."
      />

      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HARDWARE_CATEGORIES.map((category) => (
          <li
            key={category.slug}
            className="flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold leading-snug text-ink">
                {category.title}
              </h3>
              <span className="shrink-0 font-mono text-[0.7rem] text-muted sb-tabular">
                {category.layouts}
              </span>
            </div>
            <p className="mt-2.5 flex-1 text-[0.82rem] leading-6 text-muted">
              {category.summary}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-3">
              {category.highlights.map((highlight) => (
                <span
                  key={highlight}
                  className="rounded border border-line bg-surface-raised px-1.5 py-0.5 text-[0.68rem] font-medium text-muted"
                >
                  {highlight}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-xs leading-6 text-muted">
        Figures describe reference coverage currently indexed for each family and
        are updated as material is reviewed. Content is descriptive technical
        reference only.
      </p>
    </div>
  );
}
