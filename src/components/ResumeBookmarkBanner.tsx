import React, { useState, useEffect } from 'react';
import { Bookmark, ArrowLeft, X, Headphones, Play } from 'lucide-react';
import { Bookmark as BookmarkType } from '../types/quran';
import { getSavedBookmark } from '../utils/bookmarkStorage';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  AudioResumeState,
  AUDIO_RESUME_CHANGED_EVENT,
  getLastAudioResumeState,
  formatAudioTimestamp,
} from '../repositories/audioResumeRepository';

interface ResumeBookmarkBannerProps {
  currentPage: number;
  onNavigateToPage: (page: number) => void;
  onResumeAudio?: (state: AudioResumeState) => void;
  isAudioBarOpen?: boolean;
}

export const ResumeBookmarkBanner: React.FC<ResumeBookmarkBannerProps> = ({
  currentPage,
  onNavigateToPage,
  onResumeAudio,
  isAudioBarOpen = false,
}) => {
  const [savedBookmark, setSavedBookmark] = useState<BookmarkType | null>(null);
  const [isBookmarkDismissed, setIsBookmarkDismissed] = useState<boolean>(false);
  const [audioResume, setAudioResume] = useState<AudioResumeState | null>(() =>
    getLastAudioResumeState()
  );
  const [isAudioDismissed, setIsAudioDismissed] = useState<boolean>(false);

  useEffect(() => {
    const b = getSavedBookmark();
    if (b && b.pageNumber !== currentPage) {
      setSavedBookmark(b);
    } else {
      setSavedBookmark(null);
    }
  }, [currentPage]);

  useEffect(() => {
    const syncAudioResume = () => {
      setAudioResume(getLastAudioResumeState());
    };
    window.addEventListener(AUDIO_RESUME_CHANGED_EVENT, syncAudioResume);
    window.addEventListener('storage', syncAudioResume);
    return () => {
      window.removeEventListener(AUDIO_RESUME_CHANGED_EVENT, syncAudioResume);
      window.removeEventListener('storage', syncAudioResume);
    };
  }, []);

  const showBookmarkRow = Boolean(savedBookmark && !isBookmarkDismissed);
  const showAudioRow = Boolean(
    audioResume && audioResume.currentTime >= 1 && onResumeAudio && !isAudioBarOpen && !isAudioDismissed
  );

  if (!showBookmarkRow && !showAudioRow) return null;

  return (
    <div dir="rtl" className="z-40 select-none">
      {showAudioRow && audioResume && onResumeAudio && (
        <div className="bg-[#062B20] border-b border-[#C59B27]/55 text-[#F6F2E9] px-3 sm:px-6 py-2 shadow-sm animate-slide-down">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#C59B27] text-[#0F2E26] flex items-center justify-center shrink-0">
                <Headphones className="w-3.5 h-3.5" />
              </div>
              <div className="text-xs sm:text-sm truncate">
                <span className="font-bold text-[#D4AF47]">استئناف التلاوة:</span>{' '}
                <span>
                  {audioResume.reciterName.replace('الشيخ ', '')} · سورة {audioResume.surahName} · ص{' '}
                  {toArabicDigits(audioResume.pageNumber)}
                </span>{' '}
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-white/10 text-[#D4AF47]">
                  {formatAudioTimestamp(audioResume.currentTime)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResumeAudio(audioResume);
                  setIsAudioDismissed(true);
                }}
                className="min-h-[34px] flex items-center gap-1 px-3 py-1 bg-[#C59B27] hover:bg-[#d4b46e] text-[#0F2E26] font-bold text-xs rounded-xl shadow-2xs active:scale-95 transition rwr-focus whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>متابعة الاستماع</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAudioDismissed(true)}
                className="w-8 h-8 rounded-lg text-[#B8B3A6] hover:bg-white/10 flex items-center justify-center transition rwr-focus"
                title="إخفاء"
                aria-label="إخفاء شريط استئناف التلاوة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {showBookmarkRow && savedBookmark && (
        <div className="bg-[#FAF7F0] dark:bg-[#071D15] border-b border-[#C59B27]/55 text-[#0F2E26] dark:text-[#F6F2E9] px-3 sm:px-6 py-2 shadow-sm animate-slide-down">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#059669] text-[#D4AF47] border border-[#C59B27]/55 flex items-center justify-center font-bold shrink-0">
                <Bookmark className="w-3.5 h-3.5 fill-current" />
              </div>
              <div className="text-xs sm:text-sm truncate">
                <span className="font-bold text-[#059669] dark:text-[#D4AF47]">علامة التوقف:</span>{' '}
                <span>
                  سورة {savedBookmark.surahName} · صفحة {toArabicDigits(savedBookmark.pageNumber)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onNavigateToPage(savedBookmark.pageNumber);
                  setIsBookmarkDismissed(true);
                }}
                className="min-h-[36px] flex items-center gap-1 px-3 py-1 bg-[#059669] hover:bg-[#047857] text-[#F6F2E9] border border-[#C59B27]/55 font-bold text-xs rounded-xl shadow-2xs active:scale-95 transition rwr-focus whitespace-nowrap"
              >
                <span>الانتقال للعلامة</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsBookmarkDismissed(true)}
                className="w-8 h-8 rounded-lg text-[#545149] dark:text-[#B8B3A6] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition rwr-focus"
                title="تجاهل"
                aria-label="تجاهل"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
