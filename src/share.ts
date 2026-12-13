// A picture to show off with. Drawn on the player's own device: nothing is uploaded.
const LINK = () => document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.href ?? 'https://roberjo.github.io/lafayette/';
export interface Brag { rank: string; headline: string; lines: string[]; art: CanvasImageSource[]; zombies: boolean }
const $ = (id: string) => document.getElementById(id)!;

export function picture(b: Brag): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = 1080; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
  const bg = b.zombies ? ['#24301f', '#31442a', '#b7d94c'] : ['#2a1f2d', '#8c4a3a', '#f2c53d'];
  g.fillStyle = bg[0]; g.fillRect(0, 0, 1080, 1080); g.fillStyle = bg[1];
  for (let y = 620; y < 1080; y += 36) for (let x = -72; x < 1080; x += 72) g.fillRect(x + (y / 36 % 2 ? 36 : 0) + 3, y + 3, 66, 30);
  g.strokeStyle = '#fff7e2'; g.lineWidth = 12; g.strokeRect(30, 30, 1020, 1020);
  const text = (t: string, y: number, size: number, color: string, font = '"Pixelify Sans"') => { g.textAlign = 'center'; g.fillStyle = color; do g.font = `600 ${size}px ${font}, VT323, monospace`; while (g.measureText(t).width > 960 && (size -= 2) > 20); g.fillText(t, 540, y); };
  text('WHO ROBBED LAFAYETTE?', 120, 64, '#fff7e2'); text(b.rank, 250, 110, bg[2]); text(b.headline, 320, 44, '#fff7e2', 'VT323');
  const size = (i: CanvasImageSource) => ({ w: (i as HTMLCanvasElement).width, h: (i as HTMLCanvasElement).height }), k = Math.floor(Math.min(13, 370 / Math.max(...b.art.map(i => size(i).h)))), total = b.art.reduce((a, i) => a + size(i).w * k + 30, -30);
  let x = 540 - total / 2; for (const i of b.art) { const { w, h } = size(i); g.drawImage(i, x, 740 - h * k, w * k, h * k); x += w * k + 30; }
  g.fillStyle = '#fff7e2'; g.fillRect(90, 770, 900, 190); g.strokeStyle = '#2a1f2d'; g.lineWidth = 6; g.strokeRect(96, 776, 888, 178);
  b.lines.slice(0, 3).forEach((t, i) => text(t, 826 + i * 52, 46, '#2a1f2d', 'VT323'));
  g.fillStyle = bg[0]; g.fillRect(90, 975, 900, 56); text(LINK().replace(/^https?:\/\/|\/$/g, ''), 1015, 40, bg[2], 'VT323');
  return c;
}
/** Fill the share sheet. Phones that can share a picture get a button for it; everyone can save it or copy the link. */
export async function fillShare(b: Brag, say: (t: string) => void) {
  await document.fonts?.ready; const c = picture(b), img = $('share-img') as HTMLImageElement, words = `${b.rank}: ${b.headline} Who Robbed Lafayette?`;
  img.src = c.toDataURL('image/png'); img.alt = `${b.rank}. ${b.headline} ${b.lines.join('. ')}`;
  const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png')), file = blob && new File([blob], 'lafayette.png', { type: 'image/png' }), send = $('share-send'), data: ShareData = { title: 'Who Robbed Lafayette?', text: words, url: LINK(), ...(file ? { files: [file] } : {}) };
  send.hidden = !(file && navigator.canShare?.(data));
  send.onclick = () => { navigator.share(data).catch(e => { if ((e as Error).name !== 'AbortError') say('Sharing didn’t work. Save the picture instead.'); }); };
  ($('share-save') as HTMLAnchorElement).href = img.src;
  $('share-copy').onclick = async () => { try { await navigator.clipboard.writeText(LINK()); say('Link copied! Go tell somebody.'); } catch { say(LINK()); } };
}
