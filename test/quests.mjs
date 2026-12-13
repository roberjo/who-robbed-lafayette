// Plays every side quest, the last chapter (both endings) and a food truck shift, in real Chrome.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
const shots = process.env.SHOTS, server = await createServer({ cacheDir: 'node_modules/.vite-quests', server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen(); const site = `http://127.0.0.1:${server.httpServer.address().port}/`; // any free port, so two runs never mix
const browser = await chromium.launch({ channel: 'chrome' }), errors = [], fail = m => { throw new Error(m); };
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(site); await page.waitForSelector('#start:visible'); await page.waitForTimeout(400); await page.click('#start'); await page.waitForTimeout(500);
  const get = expr => page.evaluate(`(s => ${expr})(window.game.scene.getScene('world'))`), snap = n => shots && page.screenshot({ path: `${shots}/${n}.png` });
  // Talk to the end. `pick` chooses an answer from each menu; the default is the first.
  const talk = async (pick = () => 0) => {
    for (let i = 0; i < 200 && await page.isVisible('#dialog'); i++) {
      const c = await page.$$eval('#choices button', b => b.map(q => q.textContent));
      if (c.length) await page.locator('#choices button').nth(pick(c)).click(); else await page.keyboard.press('Space');
      await page.waitForTimeout(15);
    }
    if (await page.isVisible('#dialog')) fail('a conversation never ended'); await page.waitForTimeout(220);
  };
  await talk();
  await get("(s.hazards.on = false, s.sky = 'clear', s.skyLeft = 1e9, s.pack.gear = { coat: true, raincoat: true }, s.inCar = () => false, 0)");

  // Read every line without playing: each step must be finishable, have a hint, and use the house style
  const lint = await page.evaluate(async () => {
    const { QUESTS, shift, SIDE } = await import('/src/quests.ts'), { whereIs } = await import('/src/world.ts'), bad = []; let lines = 0;
    const walk = (pages, at) => pages.some(p => { // is there a way through that finishes the step?
      lines++; if (/['"]|--|\.\.\.$/.test(p.text)) bad.push(at + ': ' + p.text); if (p.text.length > 190) bad.push(at + ' too long: ' + p.text);
      p.choices?.forEach(c => walk(c.then, at)); return p.next || p.decide || p.choices?.some(c => walk(c.then, at)); });
    for (const q of QUESTS) q.steps.forEach((t, i) => { const at = q.id + ' ' + (i + 1); if (!walk(t.say(true), at)) bad.push(at + ' cannot be finished'); if (!t.hint || /\.$/.test(t.hint)) bad.push(at + ' hint'); if (!t.pickup && !whereIs(t.at)) bad.push(at + ': nowhere on the map: ' + t.at); });
    // The food truck: every combination pays something sensible
    const pays = []; for (const night of [false, true]) for (const sky of ['clear', 'storm']) for (const sunday of [false, true]) for (const temp of [40, 70, 95]) {
      const menu = shift({ night, sky, temp, sunday, party: false }, 0, c => pays.push(c), () => .5)[1].choices;
      for (const a of menu) for (const b of a.then[1].choices) for (const c of b.then[0].choices) { const t = c.then[2].run(); if (/NaN|undefined/.test(t)) bad.push(t); } }
    return { bad, lines, side: SIDE.map(q => q.id), max: Math.max(...pays), zero: pays.filter(p => !p).length / pays.length };
  });
  console.log(`read ${lint.lines} lines; truck pays up to $${lint.max}, and nothing ${Math.round(lint.zero * 100)}% of the time`); if (lint.bad.length) fail(lint.bad.join('\n'));

  const stepAt = id => page.evaluate(async id => { const { QUESTS } = await import('/src/quests.ts'), { whereIs } = await import('/src/world.ts'), s = window.game.scene.getScene('world'), q = QUESTS.find(t => t.id === id), n = s.quests[id] ?? 0, t = q.steps[n]; const { lodgeRoom } = await import('/src/lodge.ts'); return t && { n, room: lodgeRoom(t.at), at: t.at, night: t.night, need: t.need, ...(t.pickup ?? whereIs(t.at)) }; }, id);
  const stand = async t => { // next to whoever the step is waiting for
    const room = t.room ? t.room : t.at.startsWith('in:') ? t.at : t.at.includes('@') ? 'in:' + t.at.split('@')[1] : t.at === 'cushion' ? 'den:vault' : t.zone, id = t.at.startsWith('in:') ? 'keeper' : t.at.split('@')[0];
    await get(`(s.clock = ${t.night ? 22 : 13} * 60, s.travel({ zone: '${room}', x: -50, y: -50 }), 0)`); await page.waitForTimeout(120); if (await page.isVisible('#dialog')) await talk();
    const ok = await get(`(() => { const q = s.spots.find(q => q.id === '${id}'); if (!q) return 'no spot'; for (let r = 8; r < q.r + 4; r += 3) for (let a = 0; a < 24; a++) { const x = q.x + Math.cos(a / 24 * 6.283) * r, y = q.y + Math.sin(a / 24 * 6.283) * r; if (!s.free(x, y)) continue; const n = s.spots.filter(k => s.present(k) && Math.hypot(k.x - x, k.y - y) < k.r).sort((m, k) => Math.hypot(m.x - x, m.y - y) - Math.hypot(k.x - x, k.y - y))[0]; if (n === q) { s.p.x = x; s.p.y = y; return ''; } } return 'cannot stand by it'; })()`);
    if (ok) fail(`${id} in ${room}: ${ok}`); for (let i = 0; i < 40 && await get('s.near?.id') !== id; i++) await page.waitForTimeout(50); if (await get('s.near?.id') !== id) fail(`next to ${id} but the button targets ${await get('s.near?.id')}`);
  };
  const play = async (id, pick) => {
    for (let t; t = await stepAt(id);) {
      await stand(t);
      if (t.n && !await get(`s.marks.some(m => m.key === '${t.at}' && m.img.visible)`)) fail(`${id} step ${t.n + 1} has no gold mark`);
      if (await get('s.bubble.texture.key') !== 'bubbleq') fail(`${id} step ${t.n + 1}: plain bubble`);
      if (t.need) { await get(`(s.pack.items.${t.need} = 0, 0)`); await page.keyboard.press('Space'); await talk(); if ((await stepAt(id)).n !== t.n) fail(id + ' did not need its ' + t.need); await get(`(s.pack.items.${t.need} = 1, 0)`); }
      await page.keyboard.press('Space'); await page.waitForTimeout(40); if (t.n < 2) { await page.waitForTimeout(500); await snap(`q-${id}-${t.n + 1}`); } await talk(pick);
      if (id === 'outbreak' && t.n === 3) { await get("(s.travel({ zone: 'college', x: 496, y: 548 }), s.reveal(), 0)"); await talk(); if (!/new/.test(await page.textContent('#card-title'))) fail('no outbreak card'); await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
      if (id === 'outbreak' && t.n === 10) { if (!await get('s.stand > 30')) fail('the last stand did not start'); await get('(s.hazards.on = true, s.stand = .2, 0)'); await page.waitForTimeout(700); await get('(s.hazards.on = false, 0)'); await talk(); if (!/over/.test(await page.textContent('#card-title')) || await get('s.outbreak')) fail('the cure'); await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
      const now = await get(`s.quests['${id}']`); if (now !== t.n + 1) fail(`${id} step ${t.n + 1} did not finish`);
      if (t.need && await get(`s.pack.items.${t.need}`) !== 0) fail(t.need + ' was not used');
    }
    console.log('ok quest', id);
  };

  // Not yet offered before the story gets there; saying no leaves it alone
  if (await get("!!s.questAt('opal') || !!s.questAt('dale')")) fail('a quest started too early');
  await get("(Object.assign(s.flags, { met: true, ticket: true, cap: true, bulletin: true, leadTheater: true, leadBrewery: true, leadChurch: true, done: true, palace: true, delavant: true, lakelead: true, kialead: true }), s.refresh(), 0)");
  await stand(await stepAt('trade')); await page.keyboard.press('Space'); await talk(c => c.length - 1); if (await get('s.quests.trade')) fail('saying no started the quest');
  const cash = await get('s.pack.cash');
  for (const id of lint.side.filter(q => q !== 'mic')) await play(id);
  await stand(await stepAt('mic')); await page.keyboard.press('Space'); await talk(c => c[0].startsWith('Give') ? 0 : c.findIndex(q => /Which ones|says goodbye|hello/.test(q))); if (await get('s.quests.mic')) fail('bombing should not finish open mic'); await talk();
  await play('mic', c => Math.max(0, c.findIndex(q => /Kmart|driveway|FUNERAL/.test(q))));
  if (await get('s.pack.cash') !== cash + 185 || !await get('s.pack.gear.hat')) fail('quest rewards: $' + (await get('s.pack.cash') - cash));

  await get("(s.flags.vault = true, s.refresh(), s.travel({ zone: 'square', x: 384, y: 452 }), 0)"); if (!/cushion/.test(await page.textContent('#goal'))) fail('the last chapter did not become the goal');
  await play('finale'); if (!await page.isVisible('#end') || !await get('s.flags.home && s.flags.told')) fail('the first ending'); await page.waitForTimeout(300); await snap('end-home');
  if (!new RegExp(`Side quests: ${lint.side.length} of ${lint.side.length}`).test(await page.textContent('#card-text'))) fail('ending tally'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await snap('end-home-after');
  await get("(delete s.flags.home, s.quests.finale = 8, s.refresh(), 0)"); await play('finale', c => c.length - 1); if (!await get('s.flags.around && !s.flags.home')) fail('the second ending'); await snap('end-around'); await page.keyboard.press('Escape'); await page.waitForTimeout(250); console.log('ok both endings');

  // A shift on the truck, through the menus
  const renee = await page.evaluate(async () => (await import('/src/world.ts')).whereIs('renee')); await stand({ at: 'renee', ...renee }); const c0 = await get('s.pack.cash'), t0 = await get('s.clock');
  await page.keyboard.press('Space'); await talk(c => { const i = c.findIndex(q => /Work a shift|The square|15 plates|\$7/.test(q)); return Math.max(0, i); });
  if (await get('s.pack.cash') <= c0 || await get('s.clock') < t0 + 179) fail('the food truck shift'); console.log('ok truck, earned', await get('s.pack.cash') - c0);

  await page.keyboard.press('j'); await page.waitForTimeout(200); await snap('q-journal'); if (!/Side quests: 9 of 9/.test(await page.textContent('#entries'))) fail('journal'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  const before = await get('JSON.stringify(s.quests)'); await page.reload(); await page.waitForSelector('#continue:visible'); await page.click('#continue'); await page.waitForTimeout(400); if (await get('JSON.stringify(s.quests)') !== before) fail('quests were not saved');
  if (errors.length) fail('page errors:\n' + errors.join('\n'));
  console.log('PASS');
} catch (e) { console.error('FAIL', e.message, errors); process.exitCode = 1; await browser.contexts()[0]?.pages()[0]?.screenshot({ path: (shots ?? '.') + '/fail.png' }).catch(() => {}); }
finally { await browser.close(); await server.close(); }
