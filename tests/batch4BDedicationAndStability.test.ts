import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();

function sha256File(relPath: string): string {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

async function runTests() {
  console.log('=== Running Batch 4B/C & Dedication Page Verification Suite ===\n');

  // 1. Verify Protected Sacred Data Files SHA-256 Integrity
  console.log('Test 1: Verifying SHA-256 integrity of sacred & protected data files...');
  assert.equal(
    sha256File('public/data/quran.json'),
    'd07bf7a96e725781b369693c694d976ea54fcae8bb66f2aacbb0bcb1124c87d4',
    'quran.json SHA-256 must remain 100% untouched'
  );
  assert.equal(
    sha256File('public/data/surahs.json'),
    '96223975e0df61975110d3d7a95eb2b998da332775448e5ffd61be02a10c8ab2',
    'surahs.json SHA-256 must remain 100% untouched'
  );
  assert.equal(
    sha256File('public/data/tafsir-by-page.json'),
    '93bc94f82dfa9edbc0cb0ecae0fa4408272153a367e36745ae50f854221f96b8',
    'tafsir-by-page.json SHA-256 must remain 100% untouched'
  );
  console.log('  ✓ Sacred JSON files SHA-256 verified.');

  // 2. Verify Zero ✨ / Sparkles across codebase
  console.log('Test 2: Verifying zero ✨ and Sparkles across src/, public/, and index.html...');
  const filesToScan: string[] = ['index.html'];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(rel);
      } else if (/\.(tsx?|jsx?|html|css|json)$/.test(entry.name) && !rel.startsWith('public/data/')) {
        filesToScan.push(rel);
      }
    }
  }
  walk('src');
  walk('public');

  for (const file of filesToScan) {
    const content = readText(file);
    assert.equal(content.includes('✨'), false, `Forbidden character ✨ found in ${file}`);
    assert.equal(content.includes('Sparkles'), false, `Forbidden icon Sparkles found in ${file}`);
  }
  console.log(`  ✓ Scanned ${filesToScan.length} files: 0 occurrences of ✨ or Sparkles.`);

  // 3. Verify Standalone /dedication Page & SEO Entry Point
  console.log('Test 3: Verifying standalone /dedication page, single-line endowment name, and share actions...');
  const dedicationPage = readText('src/components/DedicationPage.tsx');
  assert.ok(dedicationPage.includes('رَمَضَان أَحْمَد الشَّدَّاد'), 'DedicationPage must include vocalized endowment name');
  assert.ok(dedicationPage.includes('whitespace-nowrap'), 'DedicationPage must render endowment name on a single line (whitespace-nowrap)');
  assert.ok(dedicationPage.includes('مشاركة الإهداء'), 'DedicationPage must include Web Share button');
  assert.ok(dedicationPage.includes('نسخ الرابط'), 'DedicationPage must include Copy Link button');
  assert.ok(dedicationPage.includes('مشاركة عبر واتساب'), 'DedicationPage must include WhatsApp Share button');
  assert.ok(dedicationPage.includes('العودة إلى الشاشة الرئيسية'), 'DedicationPage must include Return to Main Screen button');

  const dedicationHtml = readText('public/dedication/index.html');
  assert.ok(dedicationHtml.includes('og:title'), 'public/dedication/index.html must include OpenGraph title');
  assert.ok(dedicationHtml.includes('/src/main.tsx'), 'public/dedication/index.html must mount the application');
  console.log('  ✓ Standalone /dedication page and SEO entry verified.');

  // 4. Verify Single-Line Mobile Endowment Name across Dashboard, SplashScreen, IslamicSettingsModal, DedicationModal
  console.log('Test 4: Verifying single-line mobile-safe rendering of endowment name across all components...');
  for (const comp of [
    'src/components/Dashboard.tsx',
    'src/components/SplashScreen.tsx',
    'src/components/IslamicSettingsModal.tsx',
    'src/components/DedicationModal.tsx',
  ]) {
    const text = readText(comp);
    assert.ok(text.includes('رَمَضَان أَحْمَد الشَّدَّاد'), `${comp} must contain vocalized endowment name`);
    assert.ok(text.includes('whitespace-nowrap'), `${comp} must enforce single-line rendering with whitespace-nowrap`);
  }
  console.log('  ✓ All 4 components enforce single-line mobile-safe endowment name.');

  // 5. Verify Publishing Studio (ShareStudioModal)
  console.log('Test 5: Verifying Publishing & Sharing Studio (ShareStudioModal.tsx)...');
  const shareStudio = readText('src/components/ShareStudioModal.tsx');
  assert.ok(shareStudio.includes('استوديو النشر والمشاركة الدعوية'), 'ShareStudioModal must include studio header');
  assert.ok(shareStudio.includes('1080'), 'ShareStudioModal must generate 1080px high-res cards');
  assert.ok(shareStudio.includes('9:16'), 'ShareStudioModal must support 9:16 Story format');
  assert.ok(shareStudio.includes('1:1'), 'ShareStudioModal must support 1:1 Square format');
  console.log('  ✓ ShareStudioModal verified.');

  // 6. Verify Batch B & C Stability Fixes (Dark Mode, Lazy Modals, Mushaf Audio/Page Sync, Tajweed & Bookmark Sync)
  console.log('Test 6: Verifying Batch B & C stability and synchronization fixes...');
  const indexCss = readText('src/index.css');
  assert.ok(indexCss.includes('@custom-variant dark'), 'src/index.css must define @custom-variant dark for Tailwind v4');

  const appTsx = readText('src/App.tsx');
  assert.ok(appTsx.includes("document.documentElement.classList.toggle('dark', isNightMode)"), 'App.tsx must sync .dark class with isNightMode');
  assert.ok(appTsx.includes('isDedicationPathname'), 'App.tsx must support standalone /dedication route state');
  assert.ok(appTsx.includes('{isIslamicSettingsOpen && ('), 'App.tsx must conditionally mount lazy modals');

  const mushafViewer = readText('src/components/MushafViewer.tsx');
  assert.ok(mushafViewer.includes('renderedPage'), 'MushafViewer.tsx must use renderedPage to prevent page-turn flash');
  assert.ok(mushafViewer.includes('rwr-ayah-audio-started'), 'MushafViewer.tsx must coordinate ayah audio with page audio');
  assert.ok(mushafViewer.includes('rwr-tajweed-changed'), 'MushafViewer.tsx must listen for Tajweed toggle synchronization');

  const islamicSettings = readText('src/components/IslamicSettingsModal.tsx');
  assert.equal(islamicSettings.includes('confirm('), false, 'IslamicSettingsModal.tsx must not use blocking window.confirm()');
  assert.equal(islamicSettings.includes('alert('), false, 'IslamicSettingsModal.tsx must not use blocking window.alert()');
  console.log('  ✓ Batch B & C stability fixes verified.');

  console.log('\n=== ALL BATCH 4B/C & DEDICATION TESTS PASSED SUCCESSFULLY ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
