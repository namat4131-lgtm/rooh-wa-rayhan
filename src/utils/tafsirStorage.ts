import { PageTafsirItem } from '../types/quran';
import {
  fetchLicensedPageTafsir,
  MUYASSAR_ATTRIBUTION,
} from '../services/licensedTafsirService';

export { MUYASSAR_ATTRIBUTION };

/**
 * جلب التفسير الميسر لصفحة محددة (1–604) عند الطلب من مستودع روح وريحان المرخص فقط.
 * لا يستخدم ملفات محلية مضمّنة ولا alquran.cloud.
 */
export async function getPageTafsir(pageNumber: number): Promise<PageTafsirItem[]> {
  return fetchLicensedPageTafsir(pageNumber);
}
