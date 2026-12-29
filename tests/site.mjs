// Browser checks against the built site. Run `npm run build && npm run preview`, then `npm test [group]`.
// Groups: layout, form, menu, motion. Without a name every group runs, one browser each, side by side.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = process.env.SITE_URL ?? 'http://localhost:4180/';
const only = process.argv[2];
let failed = 0;
const ok = (pass, name, info = '') => { if (!pass) failed++; console.log(`${pass ? 'pass' : 'FAIL'}  ${name}${info ? `  ${info}` : ''}`); };
const open = async (o = {}, q = '') => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, ...o });
  p.problems = [];
  p.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/ReadPixels|GL Driver/.test(m.text()))) p.problems.push(m.text().slice(0, 200)); });
  p.on('pageerror', (e) => p.problems.push(e.message)); p.on('response', (r) => r.status() > 399 && p.problems.push(`${r.status()} ${r.url()}`));
  await p.goto(URL_ + q); await p.waitForSelector('h1');
  return { p, end: () => b.close() };
};
const walk = async (p, steps = 24) => { const h = await p.evaluate(() => document.documentElement.scrollHeight); for (let i = 0; i <= steps; i++) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), (h * i) / steps); await p.waitForTimeout(90); } };

const groups = {
  async layout(width) {
    const touch = width < 1024, { p, end } = await open({ viewport: { width, height: touch ? 844 : 900 }, hasTouch: touch, isMobile: touch }, '?webgl=off');
    await walk(p); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const W = innerWidth, wide = [], small = [], over = [];
      const clipped = (e) => { for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) if (/hidden|clip/.test(getComputedStyle(q).overflowX)) return true; return false; };
      for (const e of document.querySelectorAll('main *, footer *, header *')) {
        const b = e.getBoundingClientRect(); if (!b.width || e.closest('dialog:not([open])')) continue;
        if ((b.right > W + 1 || b.left < -1) && !clipped(e)) wide.push(e.className || e.tagName);
        if (/^(H1|H2|H3|P|A|BUTTON|LABEL|DD|DT)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.closest('.visually-hidden, .footer-mark')) over.push(`${e.tagName} ${e.textContent.slice(0, 30)}`);
        if (e.matches('button, a[href], input, select, textarea') && !e.closest('p') && !e.matches('.skip') && b.height < 43.5) small.push(`${e.textContent.slice(0, 24)} ${Math.round(b.height)}px`);
      }
      const broken = [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.currentSrc);
      return { scroll: document.documentElement.scrollWidth - W, wide, small, over, broken, loaded: [...document.images].filter((i) => i.naturalWidth).length };
    });
    ok(r.scroll <= 0 && !r.wide.length, `${width}px no horizontal overflow`, r.wide.slice(0, 5).join(', '));
    ok(!r.over.length, `${width}px text fits its boxes`, r.over.slice(0, 4).join(' | '));
    ok(!r.small.length, `${width}px targets at least 44px`, r.small.slice(0, 5).join(' | '));
    ok(!r.broken.length && r.loaded > 15, `${width}px images load`, `${r.loaded} ${r.broken.join(' ')}`);
    ok(!p.problems.length, `${width}px clean console`, p.problems.slice(0, 3).join(' | '));
    await end();
  },
  async form() {
    const { p, end } = await open({}, '?webgl=off');
    await p.click('.plate-veneers button'); await p.waitForTimeout(900);
    ok(await p.isVisible('.sheet h2'), 'treatment sheet opens', await p.textContent('.sheet h2'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => !document.querySelector('.sheet').open && document.activeElement.closest('.plate-veneers') !== null), 'Escape closes it and returns focus');
    await p.click('.plate-veneers button'); await p.waitForTimeout(800); await p.click('.sheet .button'); await p.waitForTimeout(2200);
    ok(await p.inputValue('#f-treatment') === 'Porcelain Veneers', 'sheet pre-fills the form');
    ok(await p.evaluate(() => { const y = document.querySelector('#appointment-title').getBoundingClientRect().top; return y > 0 && y < innerHeight * 0.5; }), 'and scrolls to it');
    await p.click('button[type=submit]');
    ok(await p.locator('.field-error').count() === 4 && await p.evaluate(() => document.activeElement.name) === 'name', 'empty form lists errors and focuses the first');
    await p.fill('#f-name', 'Ada'); await p.fill('#f-email', 'ada@'); await p.fill('#f-phone', '12ab'); await p.fill('#f-date', '2020-01-01'); await p.click('button[type=submit]');
    ok(await p.locator('.field-error').count() === 4, 'bad values are refused');
    const day = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 3); if (!d.getDay()) d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
    await p.fill('#f-name', 'Ada Example'); await p.fill('#f-email', 'ada@example.com'); await p.fill('#f-phone', '+44 20 7946 0000'); await p.fill('#f-date', day);
    ok(await p.locator('.field-error').count() === 0, 'errors clear as they are fixed');
    await p.click('button[type=submit]'); await p.waitForSelector('.receipt');
    const t = await p.textContent('.receipt');
    ok(/saved in this browser only/.test(t) && /No appointment has been made/.test(t) && !/confirmed/i.test(t), 'result never claims a booking');
    ok(await p.evaluate(() => localStorage.length) === 1, 'request is stored locally'); await p.click('.receipt button');
    ok(await p.evaluate(() => localStorage.length) === 0 && await p.isVisible('.form'), 'and can be deleted');
    await p.click('#tab-shape'); await p.keyboard.press('ArrowRight');
    ok(await p.getAttribute('#tab-shade', 'aria-selected') === 'true', 'gallery tabs follow the arrow keys');
    await p.focus('.compare input'); for (let i = 0; i < 10; i++) await p.keyboard.press('ArrowRight');
    ok(await p.evaluate(() => document.querySelector('.compare').style.getPropertyValue('--pos')) === '60%', 'comparison follows the keyboard');
    ok(!p.problems.length, 'form group clean console', p.problems.join(' | '));
    await end();
  },
  async menu() {
    const { p, end } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, '?webgl=off');
    await p.click('.menu-toggle'); await p.waitForTimeout(1200);
    ok(await p.isVisible('.menu-links'), 'mobile menu opens');
    for (let i = 0; i < 12; i++) await p.keyboard.press('Tab');
    ok(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('.menu')), 'focus stays inside');
    await p.click('.menu-links a[href="#approach"]'); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => { const y = document.querySelector('#approach-title').getBoundingClientRect().top; return !document.querySelector('.menu').open && y > 0 && y < innerHeight * 0.5; }), 'menu link closes it and arrives');
    await end();
    const d = await open({}, '?webgl=off');
    const targets = { '#treatments': '#treatments-title', '#approach': '#approach-title', '#about': '#intro-title', '#contact': '#contact h2' };
    for (const [h, s] of Object.entries(targets)) { await d.p.evaluate((h) => document.querySelector(`.header-nav a[href="${h}"]`).click(), h); await d.p.waitForTimeout(1800); ok(await d.p.evaluate((s) => { const y = document.querySelector(s).getBoundingClientRect().top; return y > -5 && y < innerHeight * 0.6; }, s), `nav ${h} arrives`); }
    const links = await d.p.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => (h.startsWith('#') && !document.querySelector(h)) || h === '#' || h === ''));
    ok(!links.length, 'every anchor has a target', links.join(' '));
    for (const f of ['privacy.html', 'terms.html']) { const r = await d.p.goto(URL_ + f); await d.p.waitForSelector('h1'); ok(r.ok(), `${f} opens`, await d.p.textContent('h1')); }
    await d.end();
  },
  async motion() {
    const { p, end } = await open({ reducedMotion: 'reduce', viewport: { width: 1024, height: 768 } });
    await p.waitForSelector('.hero-stage canvas', { timeout: 20000 }); await p.waitForTimeout(2500);
    const hidden = await p.evaluate(() => [...document.querySelectorAll('h1, h2, h3, .craft-beat, .hero-quiet')].filter((e) => !e.closest('dialog') && (getComputedStyle(e).opacity !== '1' || getComputedStyle(e).visibility === 'hidden')).length);
    ok(hidden === 0, 'reduced motion: all text visible at once');
    const frames = await p.evaluate(async () => { const g = document.querySelector('.hero-stage canvas').getContext('webgl2'); let n = 0; const o = g.drawElements.bind(g); g.drawElements = (...a) => { n++; o(...a); }; await new Promise((r) => setTimeout(r, 1000)); return n; });
    ok(frames < 4, 'reduced motion: 3D is still', `${frames} draws in 1s`); ok(!p.problems.length, 'reduced motion clean console', p.problems.join(' | '));
    await end();
    const f = await open({}); await f.p.waitForSelector('.hero-handle[data-ready]', { timeout: 20000 }); await f.p.waitForTimeout(1500);
    const canvases = await f.p.evaluate(() => document.querySelectorAll('canvas').length); ok(canvases === 1, 'second 3D scene waits until it is near', `${canvases} canvas`);
    const y = await f.p.evaluate(() => { const c = document.querySelector('.craft'); return c.offsetTop + c.offsetHeight / 2; });
    await f.p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await f.p.waitForSelector('.craft-stage canvas', { timeout: 20000 }); await f.p.waitForTimeout(2500);
    const idle = await f.p.evaluate(async () => { const g = document.querySelector('.hero-stage canvas').getContext('webgl2'); let n = 0; const o = g.drawElements.bind(g); g.drawElements = (...a) => { n++; o(...a); }; await new Promise((r) => setTimeout(r, 1000)); return n; });
    ok(idle === 0, 'hero stops drawing when offscreen', `${idle} draws in 1s`); ok(!f.p.problems.length, '3D clean console', f.p.problems.join(' | '));
    await f.end();
  },
};
const jobs = only ? (only === 'layout' ? [375, 390, 430, 768, 1024, 1440].map((w) => () => groups.layout(w)) : [groups[only]]) : [() => groups.layout(375), () => groups.layout(390), () => groups.layout(430), () => groups.layout(768), () => groups.layout(1024), () => groups.layout(1440), groups.form, groups.menu, groups.motion];
// Three browsers at a time keeps a small machine responsive.
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) try { await j(); } catch (e) { ok(false, 'crashed', e.message.split('\n')[0]); } }));
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
