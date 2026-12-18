/**
 * طبقة توافق محوَّلة بالكامل إلى حزم المتون المرخّصة (licensedHadithService.ts).
 * أُزيل مسار جلب data/hadith القديم نهائياً من الواجهة بأمر المالك.
 */

export {
  LICENSED_HADITH_SPECS,
  SANADSET_ATTRIBUTION,
  NASAI_ATTRIBUTION,
  HADITH_LICENSED_NOTICE,
  TOTAL_LICENSED_BYTES,
  TOTAL_LICENSED_HADITHS,
  getBookSpec,
  formatBytesArabic,
  normalizeArabicForSearch,
  cleanHadithMatnDisplay,
  isLicensedBookDownloaded,
  getAllDownloadedBookIds,
  loadCachedLicensedHadithBook,
  downloadLicensedHadithBook,
  deleteLicensedHadithBook,
  searchDownloadedHadithBooks,
  type DownloadedHadithSearchResult,
  type LicensedHadithBundle,
  type LicensedHadithRecord,
  type LicensedHadithBookSpec,
} from './licensedHadithService';
