export function importProgress(bytes: number, total: number | undefined, elapsedMs: number, idleMs: number) {
  const percent = total && total > 0 ? Math.min(99, Math.floor(bytes * 100 / total)) : null;
  const remaining = total && total > bytes && bytes > 0 && elapsedMs >= 1000 && idleMs < 3000
    ? Math.ceil((total - bytes) / bytes * elapsedMs / 1000) : null;
  return { percent, remaining };
}

export function importDuration(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
