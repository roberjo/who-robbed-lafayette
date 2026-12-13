// Fast check: every spot in every area can be reached on foot, and every exit lands somewhere free.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
const sv = await createServer({ cacheDir: 'node_modules/.vite-reach', server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await sv.listen(); const site = `http://127.0.0.1:${sv.httpServer.address().port}/`; // any free port, so two runs never mix
const b = await chromium.launch({ channel: 'chrome' }); const p = await (await b.newContext({ viewport: { width: 1024, height: 930 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('ERR', m.text()));
await p.goto(site); await p.waitForTimeout(1200); await p.click('#start'); await p.evaluate(() => { for (const id of ['hud', 'dialog', 'toast']) document.getElementById(id).style.display = 'none'; });
const out = await p.evaluate(() => {
  const s = window.game.scene.getScene('world'), bad = []; s.hazards.on = false; s.clock = 13 * 60; s.sky = 'clear'; s.skyLeft = 1e9; s.inCar = () => false;
  const zones = ['square', 'boyd', 'events', 'college', 'hills', 'campus', 'lake', 'kia', 'lots', 'lodge', ...['park', 'arcade', 'golf', 'bowl', 'dining', 'shops', 'hall', 'den', 'camp', 'cabin', 'staff'].map(r => 'lodge:' + r), 'den:cellar', 'den:study', 'den:works', 'den:trap', 'den:tunnel', 'den:vault']; let i = 0;
  while (i < zones.length) { const z = zones[i++]; s.travel({ zone: z, x: -50, y: -50 }); s.night = true;
    const G = 4, seen = new Set(), q = [[Math.round(s.p.x / G), Math.round(s.p.y / G)]]; seen.add(q[0].join());
    if (!s.free(s.p.x, s.p.y)) bad.push(z + ': start blocked');
    while (q.length) { const [x, y] = q.pop(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (y + c); if (!seen.has(k) && s.free((x + a) * G, (y + c) * G)) { seen.add(k); q.push([x + a, y + c]); } } }
    const pts = [...seen].map(k => k.split(',').map(v => v * G));
    for (const t of s.spots) if (!['dale', 'ramp2', 'captain', 'x:island'].includes(t.id) && !pts.some(([x, y]) => Math.hypot(x - t.x, y - t.y) < t.r - 3)) bad.push(z + ': cannot reach ' + t.id);
    for (const e of s.zone.exits) { if (!pts.some(([x, y]) => x > e.box[0] && x < e.box[0] + e.box[2] && y > e.box[1] && y < e.box[1] + e.box[3])) bad.push(z + ': no exit to ' + e.to); }
    if (!z.startsWith('in:')) { zones.push(...s.zone.buildings.map(b => 'in:' + b.id)); for (const e of s.zone.exits) { const at = e.at, to = e.to; s.travel({ zone: to, ...at }); if (Math.hypot(s.p.x - at.x, s.p.y - at.y) > 1) bad.push(z + ' -> ' + to + ': lands on something'); s.travel({ zone: z, x: -50, y: -50 }); } }
  } return bad.join('\n') || 'every spot and exit reachable in ' + zones.length + ' areas'; });
console.log(out);
const blank = await p.evaluate(async () => { const { undrawn } = await import('/src/exhibits.ts'), { PLACES } = await import('/src/places.ts'); return undrawn(Object.keys(PLACES).filter(k => PLACES[k].things[0])); });
console.log(blank.length ? 'described but never drawn: ' + blank.join(', ') : 'every object described indoors is drawn'); if (blank.length) process.exitCode = 1;
if (!out.startsWith('every') ) { console.error('FAIL'); process.exitCode = 1; }
await b.close(); await sv.close();
