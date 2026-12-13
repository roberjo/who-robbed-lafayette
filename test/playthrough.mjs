// Plays the game in real Chrome with key presses, in several windows at once: every spot must be reachable and the story must finish.
// One part on its own: ONLY=secrets node test/playthrough.mjs   Pictures: SHOTS=<folder>   Windows at once: JOBS=3
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
const shots = process.env.SHOTS, jobs = +(process.env.JOBS ?? 5), only = process.env.ONLY?.split(',');
const server = await createServer({ cacheDir: 'node_modules/.vite-play', server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen(); const site = `http://127.0.0.1:${server.httpServer.address().port}/`; // any free port, so two runs never mix
const browser = await chromium.launch({ channel: 'chrome' });
const fail = m => { throw new Error(m); };
const snap = (page, name) => shots && page.screenshot({ path: `${shots}/${name}.png` });
const open = async (opts, errors) => {
  const page = await (await browser.newContext(opts)).newPage();
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(site);
  await page.waitForSelector('#start:visible'); await page.waitForTimeout(400);
  return page;
};
const CLUES = ['met', 'ticket', 'cap', 'bulletin', 'leadTheater', 'leadBrewery', 'leadChurch', 'done'], TRAIL = [...CLUES, 'palace', 'delavant'];
/** How far into the story each part begins. Anything not listed starts with the whole trail followed. */
const BEGIN = { story: [], walk: CLUES, lake: TRAIL };

/** A fresh game in its own window, past the intro, with everything needed to play it. */
async function player(name, errors, log) {
  const console = { log };
  const page = await open({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }, errors);
  if (name === 'story') await snap(page, '1-title');
  await page.click('#start');
    const talk = async () => { for (let i = 0; i < 80 && await page.isVisible('#dialog'); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(25); } await page.waitForTimeout(220); };
    await page.waitForTimeout(700); if (name === 'story') await snap(page, '2-intro'); await talk();

    const W = "window.game.scene.getScene('world')";
    const get = expr => page.evaluate(`(s => ${expr})(${W})`);
    await get("(s.hazards.on = false, s.clock = 13 * 60, s.sky = 'clear', s.skyLeft = 1e9, s.pack.gear.coat = s.pack.gear.raincoat = true)");
    // Walk (or paddle) there by holding arrow keys along a shortest path. Target: a spot id, or {x, y, r}.
    const go = target => page.evaluate(target => new Promise((ok, no) => {
      const s = window.game.scene.getScene('world'), G = 4, key = (x, y) => x + ',' + y, name = JSON.stringify(target), zone = s.zone.id;
      const spot = typeof target === 'string' ? s.spots.find(t => t.id === target) : target; if (!spot) return no(Error('no spot ' + name + ' in ' + zone));
      const realCar = s.inCar; s.inCar = () => false;
      const reach = s.boat ? 26 : 0, sx = Math.round(s.p.x / G), sy = Math.round(s.p.y / G), from = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
      const exits = s.boat ? [] : s.zone.exits.map(e => e.box), doors = typeof target === 'string' ? s.zone.buildings.map(b => [(b.col + b.w / 2) * 16, (b.row + b.h) * 16]) : [];
      let end = null;
      while (q.length && !end) {
        const [x, y] = q.shift(), d = t => Math.hypot(x * G - t.x, y * G - t.y);
        if (d(spot) < spot.r + reach - 4 && s.spots.every(t => t === spot || !s.present(t) || d(t) > t.r + reach || d(t) > d(spot) + 3)) { end = [x, y]; break; }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(x + a, y + b), X = (x + a) * G, Y = (y + b) * G;
          if (from.has(k) || !s.free(X, Y) || !s.free(X - 2, Y) || !s.free(X + 2, Y)) continue;
          if (typeof target === 'string' && (exits.some(e => X > e[0] - 4 && X < e[0] + e[2] + 4 && Y > e[1] - 4 && Y < e[1] + e[3] + 4) || doors.some(([dx, dy]) => Math.abs(X - dx) < 12 && Y > dy - 4 && Y < dy + 10))) continue;
          from.set(k, [x, y]); q.push([x + a, y + b]); }
      }
      s.inCar = realCar;
      if (!end) return no(Error('unreachable: ' + name + ' in ' + zone));
      const path = []; for (let c = end; c; c = from.get(key(...c))) path.unshift(c);
      const held = new Set(), hold = want => { for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) { const w = want.includes(k); if (w !== held.has(k)) { dispatchEvent(new KeyboardEvent(w ? 'keydown' : 'keyup', { code: k })); w ? held.add(k) : held.delete(k); } } };
      const t0 = performance.now();
      (function tick() {
        if (performance.now() - t0 > 60000) { hold([]); return no(Error('stuck going to ' + name + ' at ' + s.p.x + ',' + s.p.y + ' in ' + zone)); }
        while (path.length && Math.hypot(path[0][0] * G - s.p.x, path[0][1] * G - s.p.y) < 2.6) path.shift();
        if (!path.length || s.zone.id !== zone) { hold([]); return setTimeout(ok, 120); }
        const dx = path[0][0] * G - s.p.x, dy = path[0][1] * G - s.p.y;
        hold([dx > 1 && 'ArrowRight', dx < -1 && 'ArrowLeft', dy > 1 && 'ArrowDown', dy < -1 && 'ArrowUp'].filter(Boolean));
        requestAnimationFrame(tick);
      })();
    }), target);
    const flags = () => get('Object.keys(s.flags)');
    const settle = async z => { for (let i = 0; i < 60 && ((await get('s.switching')) || (z && await get('s.zone.id') !== z)); i++) await page.waitForTimeout(50); if (z && await get('s.zone.id') !== z) fail('expected to be in ' + z + ' but in ' + await get('s.zone.id')); await page.waitForTimeout(250); };
    const visit = async (id, want, shot) => {
      await go(id);
      let near = await get('s.near?.id'); for (let i = 0; i < 40 && near !== id; i++) { await page.waitForTimeout(50); near = await get('s.near?.id'); }
      if (near !== id) fail(`at ${id} but the button targets ${near}`);
      await page.keyboard.press('Space'); await page.waitForTimeout(60);
      if (!await page.isVisible('#dialog')) fail('no dialogue for ' + id);
      if (shot) { await page.waitForTimeout(900); await snap(page, shot); }
      await talk();
      if (want && !(await flags()).includes(want)) fail(`${id} did not set ${want}`);
      console.log('ok', id);
    };
    const closeCard = async () => { if (await page.isVisible('#end')) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); } };
    // Through a door, talk to everyone and everything inside, and back out again
    const inside = async (id, want, shot) => {
      const out = await get('s.zone.id');
      await go(id); await page.keyboard.press('Space'); await settle('in:' + id);
      await talk(); if (shot && shots) { await page.waitForTimeout(1500); await snap(page, shot); }
      if (id === 'whosepie') { const asked = await get('s.pies'); await page.waitForTimeout(11000); if (await get('s.pies') < asked + 2) fail('nobody keeps asking about the pie'); await snap(page, 'whosepie'); await visit('pieguy', null, 'whosepie-talk'); }
      await visit('keeper', want); await closeCard(); await visit('thing0'); await visit('thing1');
      const e = (await get('s.zone.exits[0].box')); await go({ x: e[0] + e[2] / 2, y: e[1] + 3, r: 8 }); await page.keyboard.down('ArrowDown'); await page.waitForTimeout(250); await page.keyboard.up('ArrowDown'); await settle(out);
      console.log('ok inside', id);
    };
    const exit = async (to, shot) => { const e = await get(`s.zone.exits.find(e => e.to === '${to}').box`); await go({ x: e[0] + e[2] / 2, y: e[1] + e[3] / 2, r: 12 }); const k = e[2] > e[3] ? e[1] < 20 ? 'ArrowUp' : 'ArrowDown' : e[0] < 20 ? 'ArrowLeft' : 'ArrowRight'; if (await get('s.zone.id') !== to) { await page.keyboard.down(k); await page.waitForTimeout(250); await page.keyboard.up(k); } await settle(to); if (shot && shots) { await page.waitForTimeout(1600); await snap(page, shot); } console.log('ok travel to', to); };

  const hearts = () => get('s.dignity');
  const doors = async ids => { for (const id of ids ?? await get('s.zone.buildings.map(b => b.id)')) await inside(id, null, 'in-' + id); };
  const to = (zone, x = -50, y = -50) => get(`(s.travel({ zone: '${zone}', x: ${x}, y: ${y} }), 0)`);
  if (name !== 'story') await get(`(Object.assign(s.flags, ${JSON.stringify(Object.fromEntries((BEGIN[name] ?? [...TRAIL, 'lakelead', 'kialead']).map(f => [f, true])))}), s.pack.gear.map = true, s.refresh(), 0)`);
  return { page, talk, get, go, flags, settle, visit, closeCard, inside, exit, hearts, doors, to, console };
}

/** Moves that only the lodge needs. */
const lodgers = ({ page, get, go, settle, visit, hearts, console }) => {
  const choose = async want => { for (let i = 0; i < 60 && await page.isVisible('#dialog'); i++) { const b = page.locator('#choices button', { hasText: want }); if (await b.count()) { await b.first().click(); await page.waitForTimeout(30); } else await page.keyboard.press('Space'); await page.waitForTimeout(25); } await page.waitForTimeout(150); };
  const poke = async id => { await go(id); for (let i = 0; i < 40 && await get('s.near?.id') !== id; i++) await page.waitForTimeout(50); if (await get('s.near?.id') !== id) fail('next to ' + id); await page.keyboard.press('Space'); await page.waitForTimeout(80); };
  const door = async to => { const e = await get(`s.zone.exits.find(e => e.to === '${to}').box`), up = e[1] < 60; await go({ x: e[0] + e[2] / 2, y: up ? 62 : e[1] + 3, r: 8 }); const k = up ? 'ArrowUp' : 'ArrowDown'; if (await get('s.zone.id') !== to) { await page.keyboard.down(k); await page.waitForTimeout(350); await page.keyboard.up(k); } };
  const all = async shot => { await page.waitForTimeout(1300); await snap(page, shot); for (const id of await get("s.spots.filter(q => q.id.startsWith('gw-') && s.present(q) && !/show|kudzu|gentle|long|howl|claw|skee|starter|lanes|bowl$/.test(q.id)).map(q => q.id)")) await visit(id); };
  const ride = async (id, spot, zone) => { await get('(s.dignity = 2, 0)'); await poke(spot); await choose('Ride it'); if (!await get('!!s.ride')) fail(id + ' did not start'); await page.waitForTimeout(3600); await snap(page, 'lodge-ride-' + id); await page.keyboard.press('Space'); for (let i = 0; i < 160 && await get('!!s.ride'); i++) await page.waitForTimeout(100); if (await get('!!s.ride') || await get('s.zone.id') !== zone || !await get('s.free(s.p.x, s.p.y)')) fail('landing from ' + id); if (await hearts() !== 3) fail('a ride should cheer you up'); await page.waitForTimeout(150); console.log('ok ride', id); };
  return { choose, poke, door, all, ride };
};

const PARTS = {
  // The main story on foot, in three stretches: the square, the walk west, then the lake and back (with the map and a reload)
  async story({ page, get, visit, closeCard, console }) {
    await page.keyboard.press('m'); await page.waitForTimeout(100); if (await page.isVisible('#map')) fail('the map opened before it was found');
    await visit('earl'); await visit('x:map'); if (!await get('s.pack.gear.map') || !await page.isVisible('#buttons [data-do=map]')) fail('finding the map');
    await visit('darlene', 'met', '3-darlene');
    await visit('ticket', 'ticket', '4-fountain'); await visit('cap', 'cap'); await visit('bulletin', 'bulletin'); await visit('statue');
    await visit('kip', 'leadTheater', '5-theater'); await visit('opal', 'leadChurch'); await visit('hank', 'leadBrewery');
    await visit('renee', null, '8-truck'); await visit('fountainSign'); await visit('truck'); await visit('bench');
    await get('(s.clock = 13 * 60, 0)'); await page.waitForTimeout(200);
    for (const h of await get("s.spots.filter(q => q.id.startsWith('h-')).map(q => q.id)")) await visit(h);
    await visit('darlene', 'done'); if (!await page.isVisible('#end')) fail('no chapter card'); await closeCard();
  },
  async walk({ get, visit, inside, exit, console }) {
    await exit('boyd', '10-boyd'); await visit('sound'); await visit('stage'); await exit('square');
    await exit('events', '10-events'); await visit('closedEast'); await inside('delavant', 'delavant', 'in-delavant');
    await exit('campus'); for (const id of ['campusSign', 'soccer', 'tennis', 'volley', 'coach']) await visit(id, null, 'campus-' + id); await inside('palace', 'palace', 'in-palace');
    await exit('college'); for (const id of ['professor', 'frisbee', 'collegeSign']) await visit(id, null, 'college-' + id);
    await exit('hills'); for (const id of ['gardener', 'maze', 'lily']) await visit(id, null, 'hills-' + id);
  },
  async lake({ page, get, go, flags, settle, visit, inside, exit, to, console }) {
    await get("(s.seen.push(...['boyd', 'events', 'campus', 'college', 'hills'].map(z => 'at:' + z)), 0)"); await to('hills'); await exit('lake', '11-lake'); await visit('randy', null, '12-ramp'); await visit('rampSign');
    const ramp = async (id, boat) => { await go(id); await page.keyboard.press('Space'); await page.waitForTimeout(200); if (await get('s.boat') !== boat) fail('kayak at ' + id); };
    await ramp('ramp0', true); await ramp('ramp2', false); await visit('captain', 'lakelead', '13-captain');
    await ramp('ramp2', true); await snap(page, '14-kayak'); await ramp('ramp1', false); await ramp('ramp1', true); await ramp('ramp3', false); console.log('ok all boat ramps');
    await exit('kia', '15-kia'); await visit('guard'); await inside('kia', 'kialead', 'in-kia');
    await exit('campus'); await exit('events'); await exit('square');
    await page.keyboard.press('m'); await page.waitForTimeout(200); await snap(page, '25-map'); for (const z of await page.$$eval('#places button', b => b.map(q => q.dataset.zone))) { await page.click(`#places [data-zone=${z}]`); if (await page.locator('#legend li').count() !== await page.locator('#plan i:not(.you, .lead)').count() || !await page.locator('#legend li').count()) fail('area map for ' + z); await page.waitForTimeout(100); await snap(page, 'map-' + z); if (await page.isVisible('#ride') !== !['square', 'lots', 'lodge'].includes(z)) fail('ride button for ' + z); await page.click('#unzoom'); }
    await page.click('#places [data-zone=lake]'); await page.click('#ride'); await settle('lake'); console.log('ok map travel');
    await get("(s.travel({ zone: 'square', x: 384, y: 452 }), 0)");

    await page.reload(); await page.waitForSelector('#continue:visible'); await page.click('#continue'); await page.waitForTimeout(300);
    if (!(await flags()).includes('kialead')) fail('save did not reload');
    console.log('ok save and continue');

  },
  // Every room on the square, in two halves
  async square1({ get, doors }) { const all = await get('s.zone.buildings.map(b => b.id)'); await doors(all.slice(0, all.length / 2)); },
  async square2({ get, doors }) { const all = await get('s.zone.buildings.map(b => b.id)'); await doors(all.slice(all.length / 2)); },
  // Every other room
  async west({ to, doors }) { await to('college'); await doors(); await to('hills'); await doors(); },
  async south({ to, doors }) { await to('events'); await doors(['tux', 'pizza', 'barn']); await to('campus'); await doors(['auditorium', 'whosepie']); await to('lake'); await doors(); },
  async secrets({ page, talk, get, go, settle, visit, console }) {
    // Secrets: each stays shut outside its hours, opens inside them, and pays out once
    await get("(s.sky = 'clear', s.travel({ zone: 'campus', x: 900, y: 730 }), 0)"); await visit('x:vault', null, 's-tower'); if (await get("s.zone.id") !== 'campus') fail('the tower opened without bobbins');
    await get("(s.travel({ zone: 'in:library', x: 152, y: 190 }), 0)"); await visit('papers');
    const secret = async (id, zone, x, y, hour, shut, den) => {
      await get(`(s.clock = ${shut ?? hour} * 60, s.travel({ zone: '${zone}', x: ${x}, y: ${y} }), 0)`); await page.waitForTimeout(150);
      if (shut !== undefined && await get(`s.present(s.spots.find(q => q.id === 'x:${id}'))`)) fail(id + ' is open at the wrong time');
      await get(`(s.clock = ${hour} * 60, 0)`); await page.waitForTimeout(150); if (id === 'island') await get('(s.p.x = 290, 0)');
      await go('x:' + id); if (await get("!s.near?.hidden")) fail(id + ' is not hidden'); await page.waitForTimeout(400); await snap(page, 's-' + id); await page.keyboard.press('Space'); await page.waitForTimeout(80); await talk();
      if (!await get(`s.seen.includes('s:${id}')`)) fail('did not find ' + id);
      if (den) {
        await settle('den:' + den); await page.waitForTimeout(700); await snap(page, 'den-' + den);
        await visit(`x:c-${id === 'trapdoor' ? 'trap' : id}`); if (!await get(`s.seen.includes('s:c-${den}')`)) fail('chest in ' + den);
        for (const t of await get("s.spots.filter(q => !q.id.startsWith('x:c-')).map(q => q.id)")) await visit(t);
        const e = await get('s.zone.exits[0].box'); await go({ x: e[0] + e[2] / 2, y: den === 'tunnel' ? 88 : e[1] + 2, r: 9 }); const k = den === 'tunnel' ? 'ArrowRight' : 'ArrowDown'; if (await get('s.zone.id') === 'den:' + den) { await page.keyboard.down(k); await page.waitForTimeout(300); await page.keyboard.up(k); } await settle(den === 'tunnel' ? 'campus' : zone);
      }
      console.log('ok secret', id);
    };
    await secret('cellar', 'hills', 200, 600, 12, 15, 'cellar'); await secret('study', 'in:estate', 176, 208, 12, undefined, 'study'); await secret('tunnel', 'college', 640, 300, 23, 12, 'tunnel'); await secret('island', 'lake', 290, 432, 7, 13);
    await secret('works', 'square', 384, 420, 0.5, 14, 'works'); await secret('trapdoor', 'in:theater', 144, 226, 14, undefined, 'trap'); await secret('backstage', 'boyd', 300, 360, 19, 10); await secret('alley', 'events', 340, 290, 10);
    await secret('bleachers', 'campus', 480, 620, 21, 10); await secret('hymnal', 'lots', 60, 200, 7.5, 14); await secret('lunchbox', 'kia', 700, 270, 10); await secret('frisbee', 'college', 340, 560, 10);
    if (await get("(() => { const c = s.pack.cash; s.act(); return s.pack.cash - c; })()") !== 0) fail('a secret paid twice'); await talk();
    await get("(s.clock = 13 * 60, s.travel({ zone: 'campus', x: 900, y: 730 }), 0)"); await go('x:vault'); await page.keyboard.press('Space'); await talk(); await settle('den:vault'); await page.waitForTimeout(800); await snap(page, 'den-vault');
    for (const t of await get("s.spots.map(q => q.id)")) await visit(t);
    if (await get('s.hearts') !== 4 || await get('s.dignity') !== 4 || !await get('s.flags.vault')) fail('vault prize');
    await page.keyboard.press('m'); await page.waitForTimeout(150); if (!/you/.test(await page.textContent('#places .here'))) fail('map from a secret room'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    await page.keyboard.press('j'); await page.waitForTimeout(150); if (!/Secrets: 13 of 13/.test(await page.textContent('#entries'))) fail('secret count'); await snap(page, 's-journal'); await page.keyboard.press('Escape'); await page.waitForTimeout(250); console.log('ok every secret');
  },
  async night({ page, talk, get, go, settle, visit, exit, hearts, console }) {
    // Night
    await get("(s.clock = 21.5 * 60, 0)"); await page.waitForTimeout(400); await visit('ghost', null, '16-night'); await exit('boyd', '17-concert'); await visit('fan'); await get("(s.travel({ zone: 'campus', x: 440, y: 630 }), 0)"); await visit('coach', null, '26-stadium'); await visit('fans'); await get("(s.travel({ zone: 'lake', x: 640, y: 400 }), 0)"); await visit('stargazer', null, '18-lake-night');
    // Dangers: each must be able to hurt you, shooing must work, and running out of dignity must recover
    await get("(s.travel({ zone: 'square', x: 384, y: 452 }), s.hazards.on = true, s.hazards.next = 1e9, s.clock = 13 * 60, 0)"); await page.waitForTimeout(200);
    for (const k of ['goose', 'cart']) { const h = await hearts(); await get(`(s.safe = 0, s.hazards.spawn('${k}'), 0)`); await page.waitForTimeout(900); await snap(page, 'danger-' + k); await page.waitForTimeout(4200); if (await hearts() >= h) fail(k + ' never hit'); console.log('ok danger', k); await get('(s.hazards.clear(), 0)'); }
    await get("(s.dignity = 3, s.safe = 0, s.hazards.spawn('goose'), 0)");
    for (let i = 0; i < 60; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(60); await talk(); if (await get("s.hazards.list.some(t => t.leaving)")) break; }
    if (await hearts() !== 3) fail('shooing the goose did not work'); console.log('ok shoo');
    await get("(s.dignity = 1, s.safe = 0, s.hurt('test', s.p.x + 5, s.p.y), 0)"); await page.waitForTimeout(200); await talk(); await settle('square'); if (await hearts() !== 3) fail('did not recover'); console.log('ok faint and recover');
    await get("(s.sky = 'storm', s.hazards.cone = 0, 0)"); await page.waitForTimeout(2600); await snap(page, '19-storm'); await get("(s.hazards.on = false, s.hazards.clear(), s.sky = 'clear', 0)");

    // Supplies: buy a flashlight through the menu, find things on the ground, eat, and get cold without a sweater
    await get("(s.clock = 13 * 60, s.pack.cash = 20, s.pack.gear = {}, s.travel({ zone: 'square', x: 48, y: 600 }), 0)"); await page.waitForTimeout(200);
    await go('hardware'); await page.keyboard.press('Space'); await settle('in:hardware'); await talk(); await go('keeper'); await page.keyboard.press('Space');
    for (let i = 0; i < 40 && !await page.locator('#choices button', { hasText: 'Flashlight' }).count(); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(40); }
    await snap(page, '20-shop'); await page.locator('#choices button', { hasText: 'Flashlight' }).click(); await page.waitForTimeout(100); await talk();
    if (!await get('s.pack.gear.flashlight') || await get('s.pack.cash') !== 14) fail('buying the flashlight');
    await get("(s.clock = 22 * 60, s.travel({ zone: 'lake', x: 700, y: 560 }), s.p.dir = 2, s.p.flip = false, 0)"); await page.waitForTimeout(500); await snap(page, '21-flashlight');
    await get("(s.travel({ zone: 'square', x: 384, y: 452 }), s.clock = 13 * 60, s.lootIn = 0, 0)"); await page.waitForFunction(() => window.game.scene.getScene('world').loot.length > 0, null, { timeout: 20000 });
    const l = await get('({ x: s.loot[0].x, y: s.loot[0].y, r: 14 })'), before = await get('JSON.stringify(s.pack.items) + s.pack.cash'); await go(l); if (await get('JSON.stringify(s.pack.items) + s.pack.cash') === before) fail('picking up supplies');
    await get("(s.pack.items.snack = 1, s.pack.items.candy = 9, s.pack.items.beer = 1, s.pack.belly = 20, 0)"); await page.keyboard.press('j'); await page.waitForTimeout(150); await page.locator('#pack button', { hasText: 'Eat' }).click(); if (await get('s.pack.belly') < 70) fail('eating'); await get('(s.dignity = 1, s.pack.items.snack = 1, s.fillPack(), 0)'); await page.locator('#pack button', { hasText: 'Eat' }).click(); if (await hearts() !== 2) fail('a lunch should mend a heart'); if (!/2 of/.test(await page.textContent('#how')) || !/Closest food: \S/.test(await page.textContent('#how'))) fail('the status explanations');
    await get("(s.dignity = 1, s.pack.cash = 20, s.buy({ label: '', price: 3, meal: true, line: '' }), 0)"); if (await hearts() !== await get('s.hearts')) fail('a meal should restore dignity');
    const worn = async (gear, sky = 'clear') => get(`(s.sky = '${sky}', s.pack.gear = { ${gear} }, s.outfit())`), was = await get('JSON.stringify(s.pack.gear)'), looks = []; for (const g of ['', 'coat: true', 'raincoat: true', 'waders: true', 'skates: true', 'hat: true', 'crest: true', 'whistle: true', 'crowbar: true']) looks.push(await worn(g)); if (new Set(looks).size !== 9) fail('every piece of gear should show'); if (!/raincoat/.test(await worn('coat: true, raincoat: true', 'rain')) || /raincoat/.test(await worn('coat: true, raincoat: true'))) fail('the raincoat goes on in the rain'); await get(`(s.sky = 'clear', s.pack.gear = ${was}, 0)`); await page.waitForTimeout(80); if (await get('s.hero.texture.key') !== await get('s.outfit()')) fail('wearing it'); await get('(s.dignity = 3, s.fillPack(), 0)'); await snap(page, '22-backpack'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    const h0 = await hearts(); await get("(s.travel({ zone: 'square', x: 384, y: 452 }), s.sky = 'rain', s.dignity = 3, s.chill = 49.8, 0)"); await page.waitForTimeout(900); if (await hearts() !== 2) fail('rain without a raincoat'); await get("(s.sky = 'clear', s.dignity = 3, 0)");
    console.log('ok supplies', h0);
    await exit('lots', '23-lots'); await visit('potluck'); await visit('lotSign'); await exit('square');

  },
  async holidays({ page, get, visit, console }) {
    // Every holiday has to load, decorate and talk
    await page.keyboard.press('j'); await page.waitForTimeout(200); await snap(page, '9-journal'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    for (const id of await page.$$eval('#almanac option', o => o.map(x => x.value))) {
      await page.evaluate(v => { const a = document.getElementById('almanac'); a.value = v; a.dispatchEvent(new Event('change')); }, id);
      await get("(s.sky = 'clear', s.clock = 13 * 60, s.travel({ zone: 'square', x: 470, y: 372 }), 0)"); await page.waitForTimeout(250);
      const on = await get('s.holidays.map(h => h.id)');
      await get('(s.hazards.on = false, 0)');
      if (id && !/^s\d/.test(id) && !on.includes(id)) fail('almanac did not reach ' + id);
      if (shots && ['july4', 'halloween', 'christmas', 'stpatrick', 's4-10', 's11-1', 's1-9'].includes(id)) { await snap(page, 'hol-' + id); await get('(s.clock = 22 * 60, s.travel({ zone: "square", x: 430, y: 190 }), 0)'); await page.waitForTimeout(2600); await snap(page, 'hol-' + id + '-night'); }
    }
    console.log('ok every holiday');
    await page.evaluate(() => { const a = document.getElementById('almanac'); a.value = 'christmas'; a.dispatchEvent(new Event('change')); }); await get("(s.travel({ zone: 'square', x: 384, y: 452 }), s.clock = 13 * 60, 0)");
    const looks = await page.evaluate(() => { const s = window.game.scene.getScene('world'); return s.spots.filter(q => q.id.startsWith('tree:')).map(q => s.textures.getTextureKeys().filter(k => k.startsWith('xtree-')).map(k => s.textures.get(k).getSourceImage().toDataURL())[+q.id.slice(5)]); });
    if (looks.length !== 16 || new Set(looks).size !== 16) fail('sixteen different trees, not ' + new Set(looks).size); for (let i = 0; i < 16; i++) await visit('tree:' + i, null, i === 8 ? 'tree-talk' : null); if (await get('s.quests.ribbon') !== 16) fail('tying a ribbon'); console.log('ok sixteen trees');
    await page.evaluate(() => { const a = document.getElementById('almanac'); a.value = 'halloween'; a.dispatchEvent(new Event('change')); });
    await get("(s.clock = 20 * 60, s.treated = [], s.pack.items.candy = 9, s.pack.cash = 0, s.travel({ zone: 'lots', x: 60, y: 200 }), 0)"); await page.waitForTimeout(400);
    for (let i = 1; i <= 6; i++) await visit('trick-' + i, null, i === 2 ? '24-trunk' : null);
    if (await get('s.pack.cash') < 10 || await get('s.pack.items.candy') < 3) fail('trunk or treat prize'); console.log('ok trunk or treat');
  },
  // From “tink” to the cure: punching, being punched, the map, saving, and the picture at the end
  async outbreak({ page, talk, get, go, settle, visit, exit, hearts, to, console }) {
    const press = async k => { await page.keyboard.press(k); await page.waitForTimeout(60); }, face = async (kind, d = 18) => { await get(`(s.horde.clear(), s.horde.next = 1e9, s.safe = 0, s.p.dir = 2, s.p.flip = false, s.horde.spawn('${kind}', { x: s.p.x + ${d}, y: s.p.y }), 0)`); };
    await press('x'); if (!/air|shadowbox|nothing/i.test(await page.textContent('#toast'))) fail('punching thin air');
    await get("(s.quests.outbreak = 3, s.pack.gear = { map: true, coat: true, raincoat: true }, 0)"); await to('in:clinic'); await page.waitForTimeout(200); await talk(); await visit('thing1', null, 'out-tink');
    if (!await get('s.outbreak') || await page.evaluate(() => document.body.classList.contains('outbreak'))) fail('the player should not know yet');
    const e = await get('s.zone.exits[0].box'); await go({ x: e[0] + e[2] / 2, y: e[1] + 3, r: 8 }); await page.keyboard.down('ArrowDown'); await page.waitForTimeout(250); await page.keyboard.up('ArrowDown'); await settle('college');
    await get('(s.hazards.on = true, s.horde.next = 1e9, 0)'); await page.waitForTimeout(400); await snap(page, 'out-reveal'); await talk(); if (!await page.isVisible('#end') || !await page.evaluate(() => document.body.classList.contains('outbreak'))) fail('no outbreak card'); await snap(page, 'out-card'); await press('Escape'); await page.waitForTimeout(250);
    if (!await get("s.folk.every(q => q.f.id === 'professor')")) fail('who is left at the college'); console.log('ok outbreak begins');
    await to('square', 384, 452); await get('(s.horde.next = 1e9, 0)'); await page.waitForTimeout(300);
    // Two punches for a shambler, one swing with the crowbar, and a miss when facing away
    await face('shambler'); await press('x'); if (await get('s.horde.list[0].hp') !== 1) fail('the first punch'); await page.waitForTimeout(340); await get('(s.horde.list[0].x = s.p.x + 16, s.horde.list[0].y = s.p.y, 0)'); await press('f'); if (!await get('s.horde.list[0].down') || await get('s.quests.bonks') !== 1) fail('the second punch'); console.log('ok punch');
    await page.waitForTimeout(400); await face('shambler', 22); await get('(s.p.flip = true, 0)'); await press('x'); if (await get('s.horde.list[0].hp') !== 2) fail('punched backward');
    await page.waitForTimeout(400); await get('(s.pack.gear.crowbar = true, 0)'); await face('shambler', 30); await press('x'); await snap(page, 'out-crowbar'); if (!await get('s.horde.list[0].down')) fail('the crowbar'); console.log('ok crowbar');
    // Left alone, one walks up and costs a heart; they spawn by themselves, never on top of you
    await page.waitForTimeout(500); await get('(s.dignity = 3, 0)'); await face('jogger', 60); for (let i = 0; i < 60 && await hearts() === 3; i++) await page.waitForTimeout(100); if (await hearts() !== 2) fail('a zombie never reached the player'); console.log('ok bite');
    await get('(s.horde.clear(), s.safe = 1e9, s.horde.next = 0, 0)'); await page.waitForFunction(() => window.game.scene.getScene('world').horde.list.length > 1, null, { timeout: 20000 }); await page.waitForTimeout(2500); await snap(page, 'out-square'); await page.keyboard.press('Space'); await page.waitForTimeout(100); await talk(); console.log('ok horde');
    await get('(s.horde.clear(), s.horde.next = 1e9, 0)'); for (const id of ['earl', 'darlene', 'renee', 'opal']) await visit(id, null, id === 'opal' ? 'out-opal' : null);
    await page.keyboard.press('m'); await page.waitForTimeout(150); if (!/left of it/.test(await page.textContent('#map-title'))) fail('the outbreak map'); await snap(page, 'out-map'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    for (const z of ['boyd', 'events', 'college', 'hills', 'campus', 'lake', 'kia', 'lots']) { await to(z); await get('(s.horde.next = 1e9, 0)'); await page.waitForTimeout(500); await snap(page, 'out-' + z); }
    // Fainting in the last stand loses the stand, not the game
    await get('(s.quests.outbreak = 10, 0)'); await to('square', 384, 380); await get('(s.safe = 0, 0)'); await visit('statue'); if (!await get('s.stand > 30') || !await page.isVisible('#count')) fail('the last stand'); await page.waitForTimeout(1500); await snap(page, 'out-stand');
    await get("(s.dignity = 1, s.safe = 0, s.hurt('test', s.p.x + 5, s.p.y), 0)"); await page.waitForTimeout(200); await talk(); await settle('square'); if (await get('s.stand') !== 0 || await hearts() !== 3 || await get('s.quests.outbreak') !== 10) fail('fainting in the last stand'); console.log('ok faint');
    const saved = await get('JSON.stringify(s.quests)'); await page.reload(); await page.waitForSelector('#continue:visible'); await page.click('#continue'); await page.waitForTimeout(400); if (await get('JSON.stringify(s.quests)') !== saved || !await get('s.outbreak')) fail('the outbreak was not saved'); console.log('ok save');
    await to('square', 384, 380); await get('(s.horde.next = 1e9, 0)'); await visit('statue'); await get('(s.safe = 1e9, s.stand = .3, 0)'); await page.waitForTimeout(900); await talk(); if (await get('s.outbreak') || await page.evaluate(() => document.body.classList.contains('outbreak'))) fail('the cure'); await snap(page, 'out-cured'); console.log('ok cure');
    await page.click('#end-share'); await page.waitForFunction(() => document.getElementById('share-img').naturalWidth === 1080); await page.waitForTimeout(200); await snap(page, 'out-share'); if (shots) await page.locator('#share-img').evaluate(i => i.src).then(async u => (await import('fs')).writeFileSync(shots + '/share-outbreak.png', Buffer.from(u.split(',')[1], 'base64'))); await page.click('#share-copy'); await page.waitForTimeout(80); if (!/Link copied|roberjo/.test(await page.textContent('#toast'))) fail('copying the link');
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#share-save')]); if (!/\.png$/.test(file.suggestedFilename())) fail('saving the picture'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    await page.keyboard.press('j'); await page.waitForTimeout(150); await page.click('#pack-share'); await page.waitForTimeout(400); if (!await page.isVisible('#share')) fail('sharing from the backpack'); if (shots) await page.locator('#share-img').evaluate(i => i.src).then(async u => (await import('fs')).writeFileSync(shots + '/share-normal.png', Buffer.from(u.split(',')[1], 'base64'))); await page.keyboard.press('Escape'); await page.waitForTimeout(250); console.log('ok share');
    // Back for more, then calling it off
    await to('in:clinic'); await get("(s.quests.outbreak = 11, s.infect(), s.travel({ zone: 'square', x: 384, y: 452 }), s.reveal(), 0)"); await talk(); await page.keyboard.press('Escape'); await page.waitForTimeout(250); await page.keyboard.press('j'); await page.waitForTimeout(150); await page.locator('#pack button', { hasText: 'Make it stop' }).click(); if (await get('s.outbreak') || await get('s.quests.outbreak') !== 3) fail('calling it off'); console.log('ok call it off');
  },
  // Great Wolf Lodge, in three parts: the rides and the pools, the games, and all the other rooms
  async lodge(player) {
    const { page, talk, get, go, settle, visit, exit, hearts, console } = player, { choose, poke, door, all, ride } = lodgers(player);
    await exit('events'); await exit('lodge'); await page.waitForTimeout(1500); await snap(page, 'lodge-outside'); await visit('gw-valet'); await visit('gw-poolguard');
    await go({ x: 720, y: 480, r: 12 }); await page.waitForTimeout(700); if (!await get('s.wet')) fail('swimming outside'); await snap(page, 'lodge-pool'); await ride('zip', 'gw-zip', 'lodge');
    await go('lodge'); await page.keyboard.press('Space'); await settle('in:lodge'); await talk();
    await door('lodge:park'); await page.waitForTimeout(200); if (await get('s.zone.id') !== 'in:lodge' || !await page.isVisible('#dialog')) fail('the water park should want a wristband'); await talk(); await door('lodge:staff'); await page.waitForTimeout(200); if (!await page.isVisible('#dialog')) fail('the staff door should want a badge'); await talk(); console.log('ok locked doors');
    await visit('keeper', null, 'lodge-checkin'); if (!await get('s.pack.gear.ears && s.quests.lodge === 1')) fail('checking in'); await get('(s.quests.lodge = 6, 0)'); await all('lodge-lobby');
    // The north wall has to clear the status box, and a Pup Club show has to start, sing, take a volunteer and end
    await go({ x: 60, y: 66, r: 8 }); await page.waitForTimeout(900); const sign = await page.evaluate(() => { const s = window.game.scene.getScene('world'), c = window.game.canvas.getBoundingClientRect(), cam = s.cameras.main; return c.top - cam.scrollY * c.height / cam.height - document.getElementById('quest').getBoundingClientRect().bottom; }); if (sign < 0) fail('door signs are behind the status box by ' + sign); console.log('ok door signs');
    for (let i = 0; i < 4; i++) { await get(`(s.lobby.start(${i}), s.lobby.show.t = 8, s.dignity = 1, 0)`); await page.waitForTimeout(400); if (i === 1) { await poke('gw-show'); await choose('Join in'); if (await hearts() !== 3 || !await get('s.lobby.dancing > 0')) fail('joining the dance'); await page.waitForTimeout(300); await snap(page, 'lodge-dance'); } await get('(s.lobby.show && (s.lobby.show.t = 33.9), 0)'); await page.waitForTimeout(400); if (await get('!!s.lobby.show')) fail('show ' + i + ' never ends'); } console.log('ok pup club');
    await get("(s.quests.lodge = 5, s.lastQuest = 'lodge', 0)"); await page.waitForTimeout(100); if (!await get("s.held.visible && s.held.texture.key === 'held-biscuit'")) fail('carrying Biscuit'); await page.keyboard.press('j'); await page.waitForTimeout(200); if (!/Biscuit/.test(await page.textContent('#pack'))) fail('Biscuit in the backpack'); await page.keyboard.press('Escape'); await page.waitForTimeout(250); await get('(s.quests.lodge = 6, 0)'); await page.waitForTimeout(100); if (await get('s.held.visible')) fail('still carrying Biscuit'); console.log('ok carrying');
    await door('lodge:park'); await settle('lodge:park'); if (!/swim/.test(await get('s.hero.texture.key'))) fail('a swimsuit'); await page.waitForTimeout(1200); await snap(page, 'lodge-park');
    for (const id of ['kudzu', 'gentle', 'long']) await ride(id, 'gw-' + id, 'lodge:park');
    await get('(s.p.x = 640, s.p.y = 580, 0)'); await page.waitForTimeout(2500); if (Math.hypot(await get('s.p.x') - 640, await get('s.p.y') - 580) < 40) fail('the lazy river does not move'); await snap(page, 'lodge-river'); console.log('ok lazy river'); await all('lodge-park2');
    await door('lodge'); await settle('lodge'); console.log('ok out to the pool');
  },
  async lodgegames(player) {
    const { page, talk, get, settle, to, console } = player, { choose, poke, door, all } = lodgers(player);
    await to('in:lodge');
    // Every game plays through with one button, pays tickets and closes
    await door('lodge:arcade'); await settle('lodge:arcade'); await all('lodge-arcade');
    const game = async (id, spot) => { const had = await get('s.quests.tickets ?? 0'); await poke(spot); await choose('Play'); if (!await page.isVisible('#play')) fail(id + ' did not open'); await page.waitForTimeout(500); await snap(page, 'game-' + id); for (let i = 0; i < 400 && !await get('s.arcade.game.done'); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(90 + i * 37 % 160); if (i === 4) await snap(page, 'game-' + id + '-2'); } if (!await get('!!s.arcade.game.done')) fail(id + ' never ended'); await page.waitForTimeout(120); const won = await get('s.quests.tickets') - had; if (!(won > 0 && won < 70)) fail(`${id} paid ${won}`); await snap(page, 'game-' + id + '-end'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); if (await page.isVisible('#play')) fail(id + ' did not close'); console.log('ok game', id, won); };
    for (const id of ['howl', 'claw', 'skee']) await game(id, 'gw-' + id);
    await get('(s.quests.tickets = 60, 0)'); await poke('gw-prizes'); await page.waitForTimeout(100); for (let i = 0; i < 30 && !await page.locator('#choices button', { hasText: 'Plush wolf' }).count(); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(30); } await page.locator('#choices button', { hasText: 'Plush wolf' }).click(); await page.waitForTimeout(60); await talk(); if (await get('s.quests.tickets') !== 0 || !await get('s.pack.gear.plush')) fail('the prize counter'); console.log('ok prizes');
    await door('lodge:golf'); await settle('lodge:golf'); await all('lodge-golf'); await game('golf', 'gw-starter'); await door('lodge:arcade'); await settle('lodge:arcade'); await door('lodge:bowl'); await settle('lodge:bowl'); await all('lodge-bowl'); await game('bowl', 'gw-lanes'); await door('lodge:arcade'); await settle('lodge:arcade'); await door('in:lodge'); await settle('in:lodge');
  },
  async lodgerooms(player) {
    const { page, get, settle, hearts, to, console } = player, { choose, poke, door, all } = lodgers(player);
    await get('(s.quests.lodge = 6, s.pack.gear.plush = true, 0)'); await to('in:lodge');
    for (const z of ['dining', 'shops', 'staff']) { await door('lodge:' + z); await settle('lodge:' + z); await all('lodge-' + z); await door('in:lodge'); await settle('in:lodge'); }
    await door('lodge:hall'); await settle('lodge:hall'); await all('lodge-hall'); for (const z of ['den', 'camp', 'cabin']) { await door('lodge:' + z); await settle('lodge:' + z); await all('lodge-' + z); if (z === 'den') { await get('(s.clock = 22 * 60, s.dignity = 1, 0)'); await poke('gw-bed'); await choose('Sleep'); const c = await get('s.clock'); if (await hearts() !== 3 || c < 300 || c > 600) fail('a good night’s sleep: ' + c); console.log('ok nap'); } await door('lodge:hall'); await settle('lodge:hall'); }
    await page.keyboard.press('m'); await page.waitForTimeout(150); if (!/you/.test(await page.textContent('#places [data-zone=lodge]'))) fail('the map inside the lodge'); await page.click('#places [data-zone=lodge]'); await page.waitForTimeout(150); await snap(page, 'lodge-map'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    const at = await get('s.zone.id'); await get('(s.save(), 0)'); await page.reload(); await page.waitForSelector('#continue:visible'); await page.click('#continue'); await page.waitForTimeout(500); if (await get('s.zone.id') !== at || !await get('s.pack.gear.plush')) fail('saving inside the lodge'); console.log('ok save');
  },
  async phones({ console }, errors) {
    for (const [name, w, h] of [['phone', 390, 844], ['phone-wide', 844, 390]]) {
      const m = await open({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }, errors);
      await snap(m, name + '-title'); await m.tap('#start'); await m.waitForTimeout(900); await snap(m, name + '-intro');
      for (let i = 0; i < 12 && await m.isVisible('#dialog'); i++) { await m.tap('#dialog'); await m.waitForTimeout(40); }
      const y0 = await m.evaluate(() => window.game.scene.getScene('world').p.y);
      const b = await m.locator('#stick').boundingBox();
      await m.waitForTimeout(250); await m.mouse.move(b.x + b.width / 2, b.y + 14); await m.mouse.down(); await m.waitForTimeout(500); await snap(m, name + '-play'); await m.mouse.up();
      if (await m.evaluate(() => window.game.scene.getScene('world').p.y) > y0 - 15) fail(name + ': stick did not move the player');
      console.log('ok', name);
    }
  },
};

const t0 = Date.now(), secs = t => Math.round((Date.now() - t) / 1000) + 's', names = Object.keys(PARTS).filter(k => !only || only.includes(k)), queue = [...names], bad = [];
await (await open({}, [])).context().close(); // warm the server up once, not five times
await Promise.all(Array.from({ length: jobs }, async () => {
  for (let name; (name = queue.shift());) {
    const t = Date.now(), errors = [], lines = []; let p;
    try {
      p = name === 'phones' ? { console: { log: (...a) => lines.push(a.join(' ')) } } : await player(name, errors, (...a) => lines.push(a.join(' ')));
      await PARTS[name](p, errors); if (errors.length) fail('page errors:\n' + errors.join('\n'));
      console.log(`ok ${name} (${lines.length} checks, ${secs(t)})`);
    } catch (e) { bad.push(name); console.error(`FAIL ${name} after “${lines.at(-1)}”: ${e.message}`, errors); if (shots) await p?.page?.screenshot({ path: `${shots}/fail-${name}.png` }).catch(() => {}); }
    await p?.page?.context().close();
  }
}));
console.log(bad.length ? `FAIL: ${bad.join(', ')}` : `PASS in ${secs(t0)}`); if (bad.length) process.exitCode = 1;
await browser.close(); await server.close();
