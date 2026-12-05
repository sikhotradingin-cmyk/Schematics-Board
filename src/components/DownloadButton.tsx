import { ButtonLink } from '@/components/ui/Button';
import { getPublicConfig } from '@/lib/public-config';

interface DownloadButtonProps {
  size?: 'md' | 'lg';
  variant?: 'primary' | 'inverse';
  /** Extra copy rendered beside the button when the link is not yet set. */
  showPendingHint?: boolean;
}

/**
 * Server component that resolves the configurable installer link at render
 * time. When `NEXT_PUBLIC_APP_DOWNLOAD_URL` is not set the component degrades
 * to a clearly marked pending state instead of rendering a broken link.
 */
export function DownloadButton({
  size = 'lg',
  variant = 'primary',
  showPendingHint = true
}: DownloadButtonProps) {
  const { downloadUrl, appVersion, downloadSha256 } = getPublicConfig();

  if (!downloadUrl) {
    return (
      <div className="flex flex-col gap-2">
        <span
          className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface-raised px-6 py-3 text-sm font-semibold text-muted"
          aria-disabled="true"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" />
          </svg>
          Installer link pending
        </span>
        {showPendingHint ? (
          <p className="max-w-md text-xs leading-5 text-muted">
            The desktop installer URL has not been configured yet. Set
            <code className="mx-1 rounded border border-line bg-surface px-1 py-0.5 font-mono text-[0.7rem]">
              NEXT_PUBLIC_APP_DOWNLOAD_URL
            </code>
            to publish the download.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <ButtonLink
        href={downloadUrl}
        external
        size={size}
        variant={variant}
        download
        aria-label={`Download Schematics Board version ${appVersion} for desktop`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" />
        </svg>
        Download for desktop
        <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[0.7rem] font-normal">
          v{appVersion}
        </span>
      </ButtonLink>
      {downloadSha256 ? (
        <p className="max-w-md break-all font-mono text-[0.7rem] leading-5 text-muted">
          SHA-256: {downloadSha256}
        </p>
      ) : (
        <p className="text-xs text-muted">
          Windows and macOS builds are served from the link above.
        </p>
      )}
    </div>
  );
}
