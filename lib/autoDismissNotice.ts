export const AUTO_DISMISS_NOTICE_MS = 3_000;

export function scheduleAutoDismissNotice(onDismiss: () => void): () => void {
  const timeoutId = globalThis.setTimeout(onDismiss, AUTO_DISMISS_NOTICE_MS);
  return () => globalThis.clearTimeout(timeoutId);
}
