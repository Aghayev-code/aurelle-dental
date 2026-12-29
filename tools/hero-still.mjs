// Captures the hero sculpture as a transparent still for browsers without WebGL. usage: node hero-still.mjs <out.png>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await p.goto('http://localhost:4180/'); await p.waitForSelector('.hero-handle[data-ready]');
await p.addStyleTag({ content: 'html,body,.hero{background:none!important}.hero-copy,.header,.skip,.hero-still{visibility:hidden!important}.hero-handle::before{display:none}' });
await p.waitForTimeout(2500);
const r = await p.evaluate(() => { const b = document.querySelector('.hero-handle').getBoundingClientRect(), s = innerHeight - 40; return { x: b.x + b.width / 2 - s / 2, y: 30, width: s, height: s }; });
await p.screenshot({ path: process.argv[2], clip: r, omitBackground: true }); await b.close();
