import React, { useState } from 'react';
import { X, ChevronDown, ChevronUp, Check, Layers } from 'lucide-react';
import { IslamicOrnament, IslamicArch } from './IslamicIcons';
import { QIRAAT_TREE } from '../data/recitersData';
import { RiwayahItem } from '../types';

interface QiraatTreeModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRiwayahId: string;
  onSelectRiwayah: (riwayah: RiwayahItem) => void;
}

export const QiraatTreeModal: React.FC<QiraatTreeModalProps> = ({
  isOpen,
  onClose,
  selectedRiwayahId,
  onSelectRiwayah,
}) => {
  const [expandedSchools, setExpandedSchools] = useState<Record<string, boolean>>({
    asim: true,
    nafi: true,
    ibnkathir: true,
    abuamr: false,
    hamza: false,
    kisai: false,
  });

  if (!isOpen) return null;

  const toggleSchool = (schoolId: string) => {
    setExpandedSchools((prev) => ({
      ...prev,
      [schoolId]: !prev[schoolId],
    }));
  };

  return (
    <div
      dir="rtl"
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F2E26]/55 dark:bg-black/75 backdrop-blur-md animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF5E8] dark:bg-[#10201C] text-[#1C1B18] dark:text-[#F6F2E9] border border-[#D5C9AE] dark:border-[#243B34] rounded-t-3xl sm:rounded-3xl max-w-xl w-full p-4 sm:p-5 shadow-2xl h-[88dvh] max-h-[90dvh] flex flex-col space-y-3.5 animate-slide-up"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E3D9C1] dark:border-[#243B34] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/35 border border-[#1B6B3A]/25 text-[#1B6B3A] dark:text-emerald-300 flex items-center justify-center">
              <Layers className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-[#0F2E26] dark:text-[#F6F2E9]">
                القراءات والروايات القرآنية
              </h3>
              <p className="text-xs text-[#545149] dark:text-[#B8B3A6]">
                شجرة الروايات المتواترة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D5C9AE] dark:border-[#243B34] text-[#545149] dark:text-[#B8B3A6] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="p-3 rounded-2xl bg-[#E9F6EE] dark:bg-[#142C22] border border-[#1B6B3A]/25 flex items-center gap-2 text-xs text-[#0F2E26] dark:text-emerald-100 leading-relaxed shrink-0">
          <IslamicOrnament className="w-4 h-4 text-[#1B6B3A] dark:text-emerald-300 shrink-0" />
          <span>
            اختر الرواية القرآنية لتحديد قارئ معتمد يتلو بها.
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain space-y-2.5 pr-1">
          {QIRAAT_TREE.map((school) => {
            const isExpanded = expandedSchools[school.id];
            const hasActiveRiwayah = school.riwayahs.some((r) => r.id === selectedRiwayahId);

            return (
              <div
                key={school.id}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  hasActiveRiwayah
                    ? 'border-[#1B6B3A] bg-[#F2FAF5] dark:bg-[#142C22] shadow-2xs'
                    : 'border-[#DDD2B8] dark:border-[#243B34] bg-[#FFFDF8] dark:bg-[#142621]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleSchool(school.id)}
                  className="w-full p-3.5 flex items-center justify-between text-right hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <IslamicArch
                      className={`w-4 h-4 ${
                        hasActiveRiwayah ? 'text-[#1B6B3A] dark:text-emerald-300' : 'text-[#787162]'
                      }`}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm sm:text-[15px] text-[#0F2E26] dark:text-[#F6F2E9]">
                          {school.name}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#FAF5E8] dark:bg-[#10201C] text-[#545149] dark:text-[#B8B3A6] border border-[#DDD2B8] dark:border-[#243B34]">
                          {school.period}
                        </span>
                      </div>
                      <p className="text-xs text-[#545149] dark:text-[#B8B3A6] mt-0.5 line-clamp-1">
                        {school.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[#545149] dark:text-[#B8B3A6]">
                    <span className="text-xs hidden sm:inline">
                      ({school.riwayahs.length} روايات)
                    </span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-2.5 pt-0 space-y-2 border-t border-[#EAE0CA] dark:border-[#243B34]">
                    {school.riwayahs.map((riwayah) => {
                      const isSelected = selectedRiwayahId === riwayah.id;

                      return (
                        <div
                          key={riwayah.id}
                          onClick={() => {
                            onSelectRiwayah(riwayah);
                            onClose();
                          }}
                          className={`cursor-pointer min-h-[64px] p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'bg-[#E9F6EE] dark:bg-[#153628] border-[#1B6B3A] text-[#0F2E26] dark:text-emerald-100 shadow-2xs'
                              : 'bg-[#FAF5E8] dark:bg-[#10201C] border-[#DDD2B8] dark:border-[#243B34] hover:border-[#1B6B3A]/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                                isSelected
                                  ? 'bg-[#1B6B3A] text-white'
                                  : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1B6B3A] dark:text-emerald-300 border border-[#DDD2B8] dark:border-[#243B34]'
                              }`}
                            >
                              {isSelected ? <Check className="w-4 h-4" /> : '۞'}
                            </span>
                            <div className="text-right">
                              <h4 className="font-extrabold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                                {riwayah.name}
                              </h4>
                              <p className="text-xs text-[#545149] dark:text-[#B8B3A6] mt-0.5 line-clamp-1">
                                {riwayah.description}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {isSelected ? (
                              <span className="h-9 px-3 rounded-xl bg-[#1B6B3A] text-white inline-flex items-center gap-1 text-xs font-bold">
                                <Check className="w-3.5 h-3.5" />
                                <span>محدد</span>
                              </span>
                            ) : (
                              <span className="h-9 px-3 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#DDD2B8] dark:border-[#243B34] text-[#1B6B3A] dark:text-emerald-300 inline-flex items-center text-xs font-bold">
                                اختيار
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-[#E3D9C1] dark:border-[#243B34] flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-5 rounded-xl bg-[#1B6B3A] hover:bg-[#15552E] text-white font-bold text-xs cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
