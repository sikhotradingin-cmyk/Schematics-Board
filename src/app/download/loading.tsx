import { Container } from '@/components/ui/Section';
import {
  LoadingRegion,
  SkeletonBar,
  SkeletonPanel
} from '@/components/ui/Skeleton';

/** Streamed while the download configuration resolves. */
export default function DownloadLoading() {
  return (
    <LoadingRegion label="Loading download details">
      <div className="border-b border-line bg-deep">
        <Container className="py-14 sm:py-16">
          <SkeletonBar className="h-3 w-28 !bg-white/15" />
          <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <SkeletonBar className="h-5 w-32 !bg-white/15" />
              <SkeletonBar className="mt-5 h-10 w-[26rem] max-w-full !bg-white/15" />
              <SkeletonBar className="mt-4 h-4 w-full max-w-lg !bg-white/10" />
              <SkeletonBar className="mt-2 h-4 w-4/5 max-w-md !bg-white/10" />
              <SkeletonBar className="mt-8 h-12 w-64 rounded-lg !bg-white/15" />
            </div>
            <SkeletonPanel className="!border-white/10 !bg-white/5" />
          </div>
        </Container>
      </div>

      <Container className="py-16 sm:py-20">
        <div className="grid gap-4 sm:grid-cols-2">
          <SkeletonPanel />
          <SkeletonPanel />
          <SkeletonPanel />
          <SkeletonPanel />
        </div>
      </Container>
    </LoadingRegion>
  );
}
