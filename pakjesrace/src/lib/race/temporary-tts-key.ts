// Host-provided demo keys live only in this Node process and expire after one hour.
// Never return or log them. Server restarts and room deletion invalidate access.
const keys = new Map<string, { value: string; expires: number }>();
const timer = setInterval(() => {
  const now = Date.now();
  for (const [room, entry] of keys) if (entry.expires <= now) keys.delete(room);
}, 60_000);
timer.unref();
export function setTemporaryTtsKey(room: string, value: string) {
  keys.set(room, { value, expires: Date.now() + 60 * 60_000 });
}
export function getTemporaryTtsKey(room: string): string | undefined {
  const entry = keys.get(room);
  if (!entry) return undefined;
  if (entry.expires <= Date.now()) { keys.delete(room); return undefined; }
  return entry.value;
}
export function clearTemporaryTtsKey(room: string) { keys.delete(room); }
