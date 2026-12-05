import { Container } from '@/components/ui/Section';
import { LoadingRegion, SkeletonBar } from '@/components/ui/Skeleton';

export default function TermsLoading() {
  return (
    <LoadingRegion label="Loading terms and conditions">
      <Container className="py-10 sm:py-14">
        <SkeletonBar className="h-3 w-44" />
        <SkeletonBar className="mt-6 h-10 w-80 max-w-full" />
        <SkeletonBar className="mt-3 h-4 w-full max-w-2xl" />
        <div className="mt-10 grid gap-12 lg:grid-cols-[16rem_1fr] lg:gap-16">
          <div className="space-y-2.5">
            {Array.from({ length: 9 }).map((_, index) => (
              <SkeletonBar key={index} className="h-3 w-full" />
            ))}
          </div>
          <div className="max-w-2xl space-y-6">
            {Array.from({ length: 5 }).map((_, section) => (
              <div key={section}>
                <SkeletonBar className="h-6 w-3/5" />
                <SkeletonBar className="mt-3 h-4 w-full" />
                <SkeletonBar className="mt-2 h-4 w-full" />
                <SkeletonBar className="mt-2 h-4 w-3/4" />
              </div>
            ))}
          </div>
        </div>
      </Container>
    </LoadingRegion>
  );
}
