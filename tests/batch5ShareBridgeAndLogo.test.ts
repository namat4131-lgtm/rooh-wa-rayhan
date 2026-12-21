// Batch 5: كشف جسر RoohNative الأصلي مباشرة + الشعار المضمّن بالحزمة.
import assert from 'node:assert/strict';

// محاكاة غلاف APK v7: RoohNative موجود، ولا navigator.share ولا RoohBridge.
const chunks: string[] = [];
let finished: string | null = null;
const fakeWindow: Record<string, unknown> = {
  setTimeout,
  clearTimeout,
  RoohNative: {
    beginFile: (_id: string, name: string, mime: string) => {
      assert.equal(name, 'rooh-test.mp4');
      assert.equal(mime, 'video/mp4');
    },
    appendChunk: (_id: string, b64: string) => chunks.push(b64),
    finishShare: (id: string) => {
      finished = 'share';
      (fakeWindow.__tjShareDone as (i: string, ok: boolean, m: string) => void)(id, true, '');
    },
    finishSave: (id: string) => {
      finished = 'save';
      (fakeWindow.__tjShareDone as (i: string, ok: boolean, m: string) => void)(id, true, '');
    },
  },
};
(globalThis as Record<string, unknown>).window = fakeWindow;

const { shareFileOnly, saveFileToGalleryOrDownload, canShareFileNatively } = await import(
  '../src/utils/mediaDownload'
);
const { ROOH_LOGO_DATA_URL } = await import('../src/utils/roohLogoData');
const { OFFICIAL_ROOH_LOGO_URL, OFFICIAL_ROOH_LOGO_PREVIEW_URL } = await import(
  '../src/utils/shamarliShareCard'
);

// الشعار مضمّن فعلياً لا رابط شبكة قد يفشل فيظهر دائرة فارغة.
assert.ok(ROOH_LOGO_DATA_URL.startsWith('data:image/webp;base64,'));
assert.ok(ROOH_LOGO_DATA_URL.length > 10000);
assert.equal(OFFICIAL_ROOH_LOGO_URL, ROOH_LOGO_DATA_URL);
assert.equal(OFFICIAL_ROOH_LOGO_PREVIEW_URL, ROOH_LOGO_DATA_URL);

const payload = new Uint8Array(500000);
for (let i = 0; i < payload.length; i++) payload[i] = i % 251;
const blob = new Blob([payload], { type: 'video/mp4' });

assert.equal(canShareFileNatively(new File([blob], 'rooh-test.mp4', { type: 'video/mp4' })), true);

let toast = '';
const outcome = await shareFileOnly({
  blob,
  fileName: 'rooh-test.mp4',
  mimeType: 'video/mp4',
  title: 'سورة البقرة',
  text: 'بواسطة تطبيق روح وريحان',
  onToast: (m) => {
    toast = m;
  },
});
assert.equal(outcome, 'shared');
assert.equal(toast, '');
assert.equal(finished, 'share');
const reassembled = Buffer.concat(chunks.map((c) => Buffer.from(c, 'base64')));
assert.equal(reassembled.length, payload.length);
assert.deepEqual(new Uint8Array(reassembled), payload);

chunks.length = 0;
const saved = await saveFileToGalleryOrDownload({
  blob,
  fileName: 'rooh-test.mp4',
  mimeType: 'video/mp4',
});
assert.equal(saved.ok, true);
assert.equal(saved.method, 'bridge');
assert.equal(finished, 'save');

console.log('Batch 5 share bridge + embedded logo: all assertions passed');
