import { Container } from '@/components/ui/Section';
import {
  LoadingRegion,
  SkeletonBar,
  SkeletonPanel
} from '@/components/ui/Skeleton';

export default function CheckoutSuccessLoading() {
  return (
    <LoadingRegion label="Confirming your payment">
      <Container className="py-12 sm:py-16">
        <SkeletonBar className="h-3 w-40" />
        <SkeletonBar className="mt-6 h-9 w-96 max-w-full" />
        <SkeletonBar className="mt-3 h-4 w-56" />
        <div className="mt-8 max-w-2xl">
          <SkeletonPanel />
        </div>
      </Container>
    </LoadingRegion>
  );
}
