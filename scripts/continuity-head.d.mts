export function isDocumentedHandoffAdvance(
  recordedHead: string,
  liveHead: string,
  git: (...args: string[]) => string | null,
): boolean;
