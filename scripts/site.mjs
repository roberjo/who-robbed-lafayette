// Copies the built game into a website folder:  npm run build && node scripts/site.mjs <folder> <public address>
// Example: node scripts/site.mjs ../roberjo.github.io/lafayette https://roberjo.github.io/lafayette/
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { chromium } from 'playwright-core';

const [dir, url] = process.argv.slice(2);
if (!dir || !url) { console.error('Usage: node scripts/site.mjs <folder> <public address>'); process.exit(1); }
const about = 'A sarcastic 16-bit style mystery set in a comic LaGrange, Georgia. Somebody robbed the Lafayette statue. Find out who.';
const tags = `<meta name="description" content="${about}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="Who Robbed Lafayette?">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}preview.png">
<meta name="twitter:card" content="summary_large_image">`;

const built = fs.readFileSync('dist/index.html', 'utf8');
const page = built.replace(/<meta name="claude:search"[^>]*>/, () => tags);
if (page === built) throw Error('could not add the link preview tags');
fs.mkdirSync(dir, { recursive: true });
const file = path.resolve(dir, 'index.html');
fs.writeFileSync(file, page);

// The picture people see when the link is shared
const browser = await chromium.launch({ channel: 'chrome' });
const p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(pathToFileURL(file).href);
await p.waitForSelector('#start:visible');
await p.waitForTimeout(1200);
await p.screenshot({ path: path.join(dir, 'preview.png') });
await browser.close();
console.log('wrote', dir);
