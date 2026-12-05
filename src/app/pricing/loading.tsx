import { Container } from '@/components/ui/Section';
import {
  LoadingRegion,
  SkeletonBar,
  SkeletonPanel
} from '@/components/ui/Skeleton';

/** Streamed while the pricing data and plan cards resolve. */
export default function PricingLoading() {
  return (
    <LoadingRegion label="Loading pricing plans">
      <div className="border-b border-line bg-surface">
        <Container className="py-14 sm:py-16">
          <SkeletonBar className="h-3 w-32" />
          <SkeletonBar className="mt-6 h-4 w-20" />
          <SkeletonBar className="mt-4 h-9 w-[28rem] max-w-full" />
          <SkeletonBar className="mt-3 h-4 w-[34rem] max-w-full" />
        </Container>
      </div>

      <Container className="py-16 sm:py-20">
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          <SkeletonPanel />
          <SkeletonPanel />
        </div>
      </Container>
    </LoadingRegion>
  );
}
