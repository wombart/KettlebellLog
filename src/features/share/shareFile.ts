export type ShareOutcome = 'shared' | 'aborted' | 'downloaded';

type ShareCapableNavigator = Navigator & {
  canShare?: (data?: ShareData) => boolean;
  share?: (data?: ShareData) => Promise<void>;
};

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function canShareFile(file: File): boolean {
  try {
    if (typeof navigator === 'undefined') {
      return false;
    }
    const nav = navigator as ShareCapableNavigator;
    if (typeof nav.canShare !== 'function' || typeof nav.share !== 'function') {
      return false;
    }
    return nav.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function shareFile(
  blob: Blob,
  filename: string,
  mime: string,
  title?: string,
): Promise<ShareOutcome> {
  const file = new File([blob], filename, { type: mime });
  if (canShareFile(file)) {
    try {
      const nav = navigator as ShareCapableNavigator;
      await nav.share?.({ files: [file], title });
      return 'shared';
    } catch (error) {
      if ((error as { name?: string } | null)?.name === 'AbortError') {
        return 'aborted';
      }
      // Fall back to download for unexpected share failures.
      downloadBlob(blob, filename);
      return 'downloaded';
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}
