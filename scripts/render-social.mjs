import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: process.env.FAMILYOS_CHROME_CHANNEL });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const font = await readFile(new URL('../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2', import.meta.url));
  const mascot = await readFile(new URL('../public/mascot.svg', import.meta.url), 'utf8');
  const icon = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8');
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:Space;src:url(data:font/woff2;base64,${font.toString('base64')});font-weight:300 700}
    *{box-sizing:border-box}body{margin:0;width:1200px;height:630px;color:#181521;font-family:Space,sans-serif;background:radial-gradient(#bdb0da 1.2px,transparent 1.5px) 0 0/20px 20px #eee8ff;display:grid;grid-template-columns:1fr 408px;align-items:center;gap:35px;padding:50px 63px}
    .wordmark{font-style:italic;font-weight:700;font-size:116px;line-height:1;letter-spacing:-.105em;margin:12px 0}
    .wordmark b{color:#7941ed;-webkit-text-stroke:2px #181521;text-shadow:4px 4px #181521}
    h1{font-style:italic;font-size:53px;line-height:1.05;letter-spacing:-.07em;margin:0}
    h1 em{display:inline-block;background:#ceff46;margin-top:7px;padding:2px 11px 4px;border-bottom:3px solid #181521}
    .sticker{display:inline-block;padding:8px 12px;background:#a6e6eb;border:3px solid;border-radius:7px;box-shadow:3px 3px;transform:rotate(-3deg);font:bold 17px monospace;text-transform:uppercase;letter-spacing:.05em}
    .url{font:700 18px monospace;margin-top:36px}
    .window{position:relative;border:4px solid;background:#fffdf5;border-radius:22px;box-shadow:10px 10px #181521;padding:48px 24px 25px}
    .window>header{position:absolute;inset:0 0 auto;height:43px;border-bottom:4px solid;border-radius:16px 16px 0 0;background:#ffdb75;display:flex;align-items:center;padding:0 14px;font:700 16px monospace}
    .mascot{position:relative;z-index:1;width:204px;margin:0 auto;transform:rotate(-7deg)}
    .mascot svg{display:block;width:100%;height:auto}
    .connector{width:65%;height:23px;margin:auto;border:4px solid #7941ed;border-bottom:0;border-radius:7px 7px 0 0}
    .nodes{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
    .node{display:flex;align-items:center;justify-content:center;gap:8px;height:59px;border:3px solid;border-radius:9px;box-shadow:4px 4px #181521;background:#ffb9d9;font-weight:700;font-size:16px}
    .node:nth-child(2){background:#a3e4af}
    .node b{display:grid;place-items:center;border:2px solid;border-radius:50%;background:#fffdf5;width:25px;height:25px;font-size:17px}
    .privacy{margin:21px 0 0;font:700 13px monospace;text-align:center}
  </style><div><span class="sticker">Free GEDCOM viewer</span><div class="wordmark">Family<b>OS</b></div><h1>Every family has lore.<br><em>Explore yours.</em></h1><div class="url">familyos.formen.cc</div></div>
  <section class="window"><header>● &nbsp; Tree preview</header><div class="mascot">${mascot}</div><div class="connector"></div>
  <div class="nodes"><div class="node"><b>+</b> Family</div><div class="node"><b>+</b> Relatives</div></div><p class="privacy">Your tree stays on your device.</p></section>`);
  await page.evaluate(() => document.fonts.ready);
  await writeFile(new URL('../public/familyos-social.png', import.meta.url), await page.screenshot());
  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent('<!doctype html><style>body{margin:0;background:#eee8ff;display:grid;place-items:center;width:180px;height:180px}svg{width:163px;height:163px}</style>' + icon);
  await writeFile(new URL('../public/apple-touch-icon.png', import.meta.url), await page.screenshot());
} finally {
  await browser.close();
}
