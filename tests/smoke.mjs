// Spielt eine Runde in einem echten Browser und prüft, dass nichts abgeschnitten ist.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url), shots = new URL('../test-results/', import.meta.url);
mkdirSync(shots, { recursive: true });
const TYPE = { html: 'text/html', js: 'text/javascript', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png' };
const server = createServer((q, a) => {
  const name = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
  try { const body = readFileSync(new URL(name, root)); a.writeHead(200, { 'content-type': TYPE[name.split('.').pop()] || 'text/plain' }); a.end(body); }
  catch { a.writeHead(404); a.end(); }
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;

const failed = [];
const check = (name, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? '  ' + info : ''}`); if (!ok) failed.push(name); };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });

for (const [width, height, locale, scheme] of [[360, 640, 'fr-FR', 'dark'], [393, 724, 'de-DE', 'light'], [734, 343, 'de-DE', 'light'], [667, 331, 'fr-FR', 'dark'], [1200, 800, 'en-US', 'light']]) {
  const tag = `${width}x${height} ${locale}`;
  const context = await browser.newContext({ viewport: { width, height }, locale, colorScheme: scheme });
  const page = await context.newPage();
  page.on('pageerror', e => check(`${tag}: no script error`, false, e.message));
  page.on('request', q => { if (!q.url().startsWith(url) && !q.url().startsWith('data:')) check(`${tag}: no request to others`, false, q.url()); });
  const fits = async view => {
    await page.waitForTimeout(400);
    const cut = await page.evaluate(() => {
      const out = [];
      if (document.documentElement.scrollWidth > innerWidth) out.push('page');
      for (const e of document.querySelectorAll('button,h1,h2,h3,p,em,li,label,select')) {
        const r = e.getBoundingClientRect();
        if (!r.width || e.closest('#menu:not(.open)') || e.id === 'say') continue;
        if (r.right > innerWidth + 1 || r.left < -1 || (e.clientWidth && e.scrollWidth > e.clientWidth + 1)) out.push(e.id || e.textContent.slice(0, 30));
      }
      const c = document.querySelector('#card'); if (c.clientHeight && c.scrollHeight > c.clientHeight + 1) out.push('card');
      return out;
    });
    check(`${tag}: ${view} fits`, !cut.length, cut.join(', '));
    await page.screenshot({ path: new URL(`${width}-${view}.png`, shots).pathname });
  };
  const scribble = async () => {
    const r = await page.locator('#wheel').boundingBox(), R = r.width, x = r.x + R / 2, y = r.y + R / 2;
    await page.mouse.move(x + R * .2, y); await page.mouse.down();
    for (let i = 1; i < 14; i++) await page.mouse.move(x + R * .2 * Math.cos(i * .8), y + R * .17 * Math.sin(i * 1.1), { steps: 2 });
    await page.mouse.up();
    await page.waitForFunction(() => document.querySelector('#ring .hit') && document.querySelector('#mid').textContent === document.querySelector('#ring .hit text').textContent);
  };

  await page.goto(url);
  check(`${tag}: language from the device`, await page.evaluate(() => document.documentElement.lang) === locale.slice(0, 2));
  await fits('start');
  await page.click('#legal'); await fits('imprint');
  check(`${tag}: imprint links to LinkedIn and GitHub`, await page.locator('#legaltext a[href*="linkedin.com/in/"]').count() === 1 && await page.locator('#legaltext a[href*="github.com/iw-TV/wortwirbel"]').count() === 1);
  await page.click('#info .done');
  await page.click('#topics'); await fits('topics'); await page.click('#sheet .done');
  await page.click('#start'); await fits('ready');
  // Das Rad nutzt den Platz: quer fast die ganze Höhe, hochkant mindestens ein Drittel
  const share = await page.evaluate(() => document.querySelector('#wheel').getBoundingClientRect().height / innerHeight);
  check(`${tag}: large wheel, no scrolling`, share > (width > height && height < 500 ? .8 : .33) && await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), `${Math.round(share * 100)} %`);
  for (let i = 0; i < 5; i++) { await scribble(); if (!i) await fits('letter'); await page.locator('#people button').first().click(); await page.waitForTimeout(100); }
  await page.waitForSelector('#end h2', { state: 'visible' }); await fits('end');
  check(`${tag}: five cards win`, (await page.textContent('#rank li b')) === '5');
  if (width === 393) {
    await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await context.setOffline(true); await page.reload();
    check(`${tag}: works offline`, await page.isVisible('#app h1')); 
  }
  if (width === 1200) {
    // Derselbe Strich, zehnmal: Die Rechnung stimmt, und es kommt nicht immer derselbe Buchstabe heraus
    await page.click('#home'); await page.selectOption('#goal', '0'); await page.click('#start');
    const L = [...'ABCDEFGHIKLMNOPRSTUVWZ'], top = () => page.evaluate(() => { const r = +document.querySelector('#ring').getAttribute('transform').match(/-?[\d.]+/)[0]; return ((Math.round(-r / (360 / 22)) % 22) + 22) % 22; });
    const seen = new Set(), strokes = new Set(); let right = true;
    for (let i = 0; i < 10; i++) {
      const from = await top();
      const line = page.waitForFunction(() => / = /.test(document.querySelector('#hint').textContent) && document.querySelector('#hint').textContent);
      const [text] = await Promise.all([line.then(h => h.jsonValue()), scribble()]);
      const [a, b, c] = text.match(/\d+/g).map(Number), letter = await page.textContent('#mid'), at = L.indexOf(letter);
      strokes.add(a); seen.add(letter);
      if (a + b !== c || ![(from + c) % 22, (((from - c) % 22) + 22) % 22].includes(at)) right = false;
      await page.locator('#people button').first().click(); await page.waitForTimeout(60);
    }
    check(`${tag}: the sum leads to the letter`, right);
    check(`${tag}: same scribble, different letters`, strokes.size === 1 && seen.size > 2, `${[...seen].join(' ')}, scribble ${[...strokes]}`);
  }
  await context.close();
}
// Handy mit nachgestellter Tastatur: Das Feld muss darüber bleiben. Beim Sprachwechsel darf nie Text aus der Karte ragen.
{
  const context = await browser.newContext({ viewport: { width: 393, height: 724 }, locale: 'de-DE', hasTouch: true, isMobile: true });
  await context.addInitScript(() => { const v = new EventTarget(); v.height = 724; v.offsetTop = 0; Object.defineProperty(window, 'visualViewport', { value: v }); });
  const page = await context.newPage(); page.on('pageerror', e => check('phone: no script error', false, e.message)); await page.goto(url);
  const keyboard = h => page.evaluate(h => { visualViewport.height = h; visualViewport.dispatchEvent(new Event('resize')); }, h);
  const bottom = async s => { const b = await page.locator(s).boundingBox(); return [Math.round(b.y), Math.round(b.y + b.height)]; };
  for (let i = 0; i < 4; i++) await page.click('#add');
  await page.click('#start', { trial: true }); await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(150);
  for (const f of ['#n0', '#n5']) {
    await page.focus(f); await keyboard(330); await page.waitForTimeout(500);
    const [a, b] = await bottom(f); check(`phone: ${f} above the keyboard`, a >= 0 && b <= 330, `${a} to ${b} of 330`);
    await page.screenshot({ path: new URL(`phone-${f.slice(1)}.png`, shots).pathname, clip: { x: 0, y: 0, width: 393, height: 330 } });
    await page.evaluate(() => document.activeElement.blur()); await keyboard(724); await page.waitForTimeout(150);
  }
  check('phone: back to normal after typing', await page.evaluate(() => scrollY === 0 && !document.querySelector('.typing')));
  await page.click('#topics'); await page.click('[data-p=Eigene]'); await page.focus('#own'); await keyboard(330); await page.waitForTimeout(500);
  const [a, b] = await bottom('#own'); check('phone: own cards above the keyboard', a >= 0 && b <= 330, `${a} to ${b} of 330`);
  await page.screenshot({ path: new URL('phone-own.png', shots).pathname, clip: { x: 0, y: 0, width: 393, height: 330 } });
  await page.evaluate(() => document.activeElement.blur()); await keyboard(724); await page.waitForTimeout(150);
  await page.click('[data-p=Eigene]'); await page.click('#sheet .done'); await page.click('#start');
  let out = 0;
  for (let i = 0; i < 24; i++) {
    await page.click('#langbtn'); await page.waitForTimeout(220);
    out += await page.evaluate(l => new Promise(done => {
      document.querySelector(`#menu [data-l="${l}"]`).click(); let n = 0, bad = 0;
      const look = () => { const c = document.querySelector('#card').getBoundingClientRect(), all = [...document.querySelectorAll('#card h2,#card p span,#card em')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
        if (all.some(r => r.left < c.left + 8 || r.right > c.right - 8 || r.top < c.top || r.bottom > c.bottom) || all.some((r, i) => all.some((q, k) => k > i && r.bottom > q.top + 3 && q.bottom > r.top + 3))) bad = 1;
        if (++n < 26) requestAnimationFrame(look); else done(bad); };
      look();
    }), (i + 1) % 3);
    if (i % 3 === 2) await page.click('#swap');
  }
  check('phone: text stays inside the card while switching the language', out === 0, `${out} of 24`);
  await context.close();
}
await browser.close(); server.close();
console.log(failed.length ? `\n${failed.length} failed` : '\nAll good');
process.exit(failed.length ? 1 : 0);
