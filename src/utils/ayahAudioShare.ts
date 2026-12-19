import { Reciter } from '../types';
import { getSurahAudioUrl } from '../data/recitersData';
import { toEasternArabicDigits } from './shareCardGenerator';

export interface AudioShareAyahItem {
  number: number; // global ayah number (1..6236)
  numberInSurah: number;
  surah: {
    number: number;
    name: string;
  };
}

export interface AyahAudioShareResult {
  blob: Blob | null;
  fileName: string;
  fallbackUrl: string;
  usedFallbackReciter: boolean;
}

/**
 * إزالة ترويسة ID3v2 من المقاطع اللاحقة عند دمج أكثر من آية في ملف MP3 واحد
 * لضمان تشغيل متواصل وسليم في تطبيقات التواصل والهواتف.
 */
function stripLeadingId3v2(buffer: ArrayBuffer): Uint8Array {
  const bytes = new Uint8Array(buffer);
  if (
    bytes.length >= 10 &&
    bytes[0] === 0x49 && // 'I'
    bytes[1] === 0x44 && // 'D'
    bytes[2] === 0x33    // '3'
  ) {
    const size =
      ((bytes[6] & 0x7f) << 21) |
      ((bytes[7] & 0x7f) << 14) |
      ((bytes[8] & 0x7f) << 7) |
      (bytes[9] & 0x7f);
    const offset = 10 + size;
    if (offset < bytes.length) {
      return bytes.subarray(offset);
    }
  }
  return bytes;
}

async function fetchMp3Buffer(url: string, timeoutMs = 15000): Promise<ArrayBuffer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return buf.byteLength > 256 ? buf : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const CORS_FALLBACK_RECITER_NAME = 'مشاري راشد العفاسي (بديل متاح)';

export function getAyahAudioUrlCandidates(
  reciter: Reciter,
  surahNumber: number,
  ayahNumberInSurah: number,
  _globalAyahNumber: number
): string[] {
  const urls: string[] = [];
  const s = String(surahNumber).padStart(3, '0');
  const a = String(ayahNumberInSurah).padStart(3, '0');

  if (reciter.everyAyahFolder) {
    urls.push(`https://everyayah.com/data/${reciter.everyAyahFolder}/${s}${a}.mp3`);
  }

  // بديل موثوق يدعم CORS بالكامل (access-control-allow-origin: *) لتلاوة الآية المفردة
  const fallbackUrl = `https://everyayah.com/data/Alafasy_128kbps/${s}${a}.mp3`;
  if (!urls.includes(fallbackUrl)) {
    urls.push(fallbackUrl);
  }

  return urls;
}

/**
 * تجهيز ملف MP3 جاهز للمشاركة الصوتية لآية واحدة أو مجموعة آيات متتالية بصوت القارئ المختار
 */
export async function buildAyahRangeAudioFile(
  ayahs: AudioShareAyahItem[],
  reciter: Reciter,
  onProgress?: (completed: number, total: number) => void
): Promise<AyahAudioShareResult> {
  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  const surahNumber = first.surah.number;
  const surahCleanName = first.surah.name.replace(/^سورة\s+/, '').trim();
  const rangePart =
    first.numberInSurah === last.numberInSurah
      ? `آية_${toEasternArabicDigits(first.numberInSurah)}`
      : `آيات_${toEasternArabicDigits(first.numberInSurah)}-${toEasternArabicDigits(last.numberInSurah)}`;
  const reciterClean = reciter.name.replace(/[^\u0600-\u06FF\w-]+/g, '_').slice(0, 28);
  const fileName = `سورة_${surahCleanName}_${rangePart}_${reciterClean}.mp3`;

  const fallbackUrl = reciter.everyAyahFolder
    ? `https://everyayah.com/data/${reciter.everyAyahFolder}/${String(surahNumber).padStart(3, '0')}${String(first.numberInSurah).padStart(3, '0')}.mp3`
    : getSurahAudioUrl(reciter.server, surahNumber);

  const chunks: Uint8Array[] = [];
  let usedFallbackReciter = false;

  for (let i = 0; i < ayahs.length; i++) {
    const item = ayahs[i];
    const candidates = getAyahAudioUrlCandidates(
      reciter,
      item.surah.number,
      item.numberInSurah,
      item.number
    );

    let fetched: ArrayBuffer | null = null;
    for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
      fetched = await fetchMp3Buffer(candidates[cIdx]);
      if (fetched) {
        if (cIdx > 0 || !reciter.everyAyahFolder) {
          usedFallbackReciter = true;
        }
        break;
      }
    }

    if (!fetched) {
      return {
        blob: null,
        fileName,
        fallbackUrl,
        usedFallbackReciter,
      };
    }

    chunks.push(i === 0 ? new Uint8Array(fetched) : stripLeadingId3v2(fetched));
    onProgress?.(i + 1, ayahs.length);
  }

  const blobParts: BlobPart[] = chunks.map((chunk) => {
    const copy = new Uint8Array(chunk.byteLength);
    copy.set(chunk);
    return copy.buffer;
  });

  return {
    blob: new Blob(blobParts, { type: 'audio/mpeg' }),
    fileName,
    fallbackUrl,
    usedFallbackReciter,
  };
}
