export function formatMs(ms: number): string {
  const cs = Math.floor(ms / 10) % 100;
  const s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${m}:${pad(s)}.${pad(cs)}`;
}

export function formatDate(iso: string): string {
  return iso.slice(5, 10); // MM-DD, compact meta column
}
