import { Container } from '@/components/ui/Section';
import { LoadingRegion, SkeletonBar } from '@/components/ui/Skeleton';

export default function RefundPolicyLoading() {
  return (
    <LoadingRegion label="Loading refund policy">
      <Container className="py-10 sm:py-14">
        <SkeletonBar className="h-3 w-36" />
        <SkeletonBar className="mt-6 h-10 w-64 max-w-full" />
        <SkeletonBar className="mt-3 h-4 w-full max-w-2xl" />
        <div className="mt-10 grid gap-12 lg:grid-cols-[16rem_1fr] lg:gap-16">
          <div className="space-y-2.5">
            {Array.from({ length: 7 }).map((_, index) => (
              <SkeletonBar key={index} className="h-3 w-full" />
            ))}
          </div>
          <div className="max-w-2xl space-y-6">
            {Array.from({ length: 4 }).map((_, section) => (
              <div key={section}>
                <SkeletonBar className="h-6 w-1/2" />
                <SkeletonBar className="mt-3 h-4 w-full" />
                <SkeletonBar className="mt-2 h-4 w-full" />
                <SkeletonBar className="mt-2 h-4 w-4/5" />
              </div>
            ))}
          </div>
        </div>
      </Container>
    </LoadingRegion>
  );
}
