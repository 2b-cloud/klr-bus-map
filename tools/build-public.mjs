#!/usr/bin/env node
// Збірка публічної версії карти «KLR · Міста та зв’язки» з файлів артефакту.
//
//   node tools/build-public.mjs --src <папка з файлами артефакту> [--out .] [--version <id>]
//
// Джерело — експорт артефакту https://claude.ai/artifact/83YDssqc11fktAJQkEcdc2
// (усі його файли в одній папці). Скрипт копіює файли в --out (типово корінь
// репозиторію, з якого GitHub Pages віддає сайт), пропускає внутрішні файли,
// вносить публічні правки в index.html та app.js і перевіряє результат.
// Кожна правка має знайти свій фрагмент рівно один раз, інакше збірка
// зупиняється: так зміна в артефакті не пройде непомітно.

import {readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync, existsSync, rmSync} from 'node:fs';
import {join, dirname, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = '.public-build.json';

// Файли артефакту, які не потрапляють у публічну версію.
const EXCLUDE = [
  // Стратегія FlixBus + KLR (внутрішній режим)
  /^fk-strategy\.(js|css)$/, /^fk-strategy-(model\.js|source\.json)$/,
  /^fk-(proposals|selection|viewport|combined-network|country-coverage)\.js$/,
  /^fk-route-cards\.json$/, /^route-cards\//,
  // Excel блоку «Можливості продажу»
  /^excel-export\.js$/,
];
// Файли репозиторію, яких збірка не торкається.
const KEEP = new Set(['.git', '.github', '.nojekyll', 'README.txt', 'README.md', 'tools', MANIFEST]);

const PATCHES = {
  'index.html': [
    // Стратегія FlixBus + KLR
    ['<link rel="stylesheet" href="fk-strategy.css">', ''],
    ['<button id="toggle-fk-strategy" disabled class="fk-mode-button" type="button" aria-pressed="false" aria-controls="fk-strategy-view">FlixBus + KLR · Стратегія</button>', ''],
    ['<section id="fk-strategy-view" hidden aria-label="Стратегія FlixBus + KLR Bus"></section>', ''],
    ['<script type="module" src="fk-strategy.js"></script>', ''],
    // Шар GPS
    ['<label class="track-toggle" title=', '<label class="track-toggle" style="display:none" hidden title='],
    // Блок «Можливості продажу» разом із кнопкою Excel
    [/<section id="sales-opportunities"[^]*?<\/section>/, ''],
  ],
  'app.js': [
    // Шар GPS
    ["state.gps=['1','lisbon-lviv'].includes(p.get('gps'));", 'state.gps=false;'],
    ['const restoreGPS=state.gps;', 'const restoreGPS=false;'],
    ['function activeGPSTrack(){', 'function activeGPSTrack(){/* Шар GPS вимкнено в публічній версії */return null;'],
    // Excel: модуль не публікується, кнопка GPS-експорту прихована разом із шаром
    ["import {downloadRouteWorkbook,downloadTrackWorkbook} from './excel-export.js';",
     "const downloadRouteWorkbook=async()=>{throw Error('Excel недоступний у публічній версії')};"],
    // Блок «Можливості продажу»: розрахунок для підсвітки карти лишається, панелі немає
    ["const panel=$('#sales-opportunities');", 'const panel={hidden:true};'],
    [/\n \$\('#sales-opportunity-count'\)[^]*?\n \$\('#export-sales-opportunities'\)\.onclick=[^\n]*/, ''],
    ["$('#sales-opportunities').hidden=!currentRouteAnalysis;", ''],
    ["for(const selector of ['#sales-opportunities',", "for(const selector of ["],
  ],
};

// Чого не має бути в публічній версії.
const FORBIDDEN = {
  'index.html': ['sales-opportunit', 'export-sales-opportunities', 'fk-strategy', 'Можливості продажу'],
  'app.js': ['#sales-opportunit', 'export-sales-opportunities', 'excel-export', 'downloadTrackWorkbook'],
};

function args() {
  const a = process.argv.slice(2), o = {out: ROOT};
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--src') o.src = resolve(a[++i]);
    else if (a[i] === '--out') o.out = resolve(a[++i]);
    else if (a[i] === '--version') o.version = a[++i];
    else if (a[i] === '-h' || a[i] === '--help') o.help = true;
    else fail('Невідомий параметр: ' + a[i]);
  }
  return o;
}
function fail(msg) { console.error('✗ ' + msg); process.exit(1); }
function walk(dir, base = dir) {
  return readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p, base) : [relative(base, p).split(sep).join('/')];
  });
}
function applyPatch(text, [find, repl], file) {
  if (typeof find === 'string') {
    const n = text.split(find).length - 1;
    if (n !== 1) fail(`${file}: фрагмент знайдено ${n} раз(ів), очікувалось 1:\n  ${find.slice(0, 120)}`);
    return text.replace(find, () => repl);
  }
  const g = new RegExp(find.source, find.flags.includes('g') ? find.flags : find.flags + 'g');
  const n = [...text.matchAll(g)].length;
  if (n !== 1) fail(`${file}: шаблон ${find} знайдено ${n} раз(ів), очікувалось 1`);
  return text.replace(find, () => repl);
}

const opt = args();
if (opt.help || !opt.src) {
  console.log('Використання: node tools/build-public.mjs --src <папка артефакту> [--out <папка>] [--version <id версії>]');
  process.exit(opt.help ? 0 : 1);
}
if (!existsSync(join(opt.src, 'index.html')) || !existsSync(join(opt.src, 'app.js')))
  fail('У --src немає index.html або app.js: ' + opt.src);
if (opt.src === opt.out) fail('--src і --out мають бути різними папками');

const files = walk(opt.src).filter(f => !EXCLUDE.some(r => r.test(f)) && !KEEP.has(f.split('/')[0]));
const skipped = walk(opt.src).filter(f => EXCLUDE.some(r => r.test(f)));

// Правки
const out = new Map();
for (const [file, patches] of Object.entries(PATCHES)) {
  let text = readFileSync(join(opt.src, file), 'utf8');
  for (const p of patches) text = applyPatch(text, p, file);
  for (const word of FORBIDDEN[file] || []) if (text.includes(word)) fail(`${file}: після правок лишилось «${word}»`);
  out.set(file, text);
}

// Перевірка посилань: усе, що підключають index.html і модулі, має бути у збірці
const built = new Set(files);
const refs = [];
const html = out.get('index.html');
for (const m of html.matchAll(/(?:src|href)="([^"#?:]+)"/g)) if (!m[1].startsWith('/') && m[1] !== './') refs.push(['index.html', m[1]]);
for (const f of files.filter(f => f.endsWith('.js'))) {
  const text = out.get(f) ?? readFileSync(join(opt.src, f), 'utf8');
  for (const m of text.matchAll(/(?:import\s[^;]*?from\s*|import\s*\(\s*|fetch\(\s*)['"]\.?\/?([\w./-]+\.(?:js|json|csv))['"]/g)) refs.push([f, m[1]]);
}
const missing = refs.filter(([, r]) => !built.has(r.replace(/^\.\//, '')));
if (missing.length) fail('Немає файлів, на які посилається збірка:\n' + missing.map(([f, r]) => `  ${f} → ${r}`).join('\n'));

// Запис і прибирання файлів попередньої збірки, яких більше немає
mkdirSync(opt.out, {recursive: true});
const manifestPath = join(opt.out, MANIFEST);
const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')).files || [] : [];
for (const f of previous) if (!built.has(f) && !KEEP.has(f.split('/')[0])) rmSync(join(opt.out, f), {force: true});
for (const f of files) {
  const dest = join(opt.out, f);
  mkdirSync(dirname(dest), {recursive: true});
  if (out.has(f)) writeFileSync(dest, out.get(f));
  else copyFileSync(join(opt.src, f), dest);
}
writeFileSync(manifestPath, JSON.stringify({
  artifact: 'https://claude.ai/artifact/83YDssqc11fktAJQkEcdc2',
  artifactVersion: opt.version || null,
  builtAt: new Date().toISOString(),
  files: [...files].sort(),
  excluded: skipped.sort(),
}, null, 2) + '\n');

console.log(`✓ Публічна версія: ${files.length} файлів → ${relative(process.cwd(), opt.out) || '.'}`);
if (skipped.length) console.log(`  Пропущено внутрішні файли: ${skipped.length} (${skipped.slice(0, 6).join(', ')}${skipped.length > 6 ? ', …' : ''})`);
