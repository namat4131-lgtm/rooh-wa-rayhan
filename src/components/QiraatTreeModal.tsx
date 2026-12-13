import React, { useState } from 'react';
import { X, ChevronDown, ChevronUp, Check, Layers, BookOpen, Volume2 } from 'lucide-react';
import { IslamicOrnament, IslamicArch, IslamicFrame } from './IslamicIcons';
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
  onSelectRiwayah
}) => {
  // Accordion expanded schools state - default Asim, Nafi, Ibn Kathir expanded
  const [expandedSchools, setExpandedSchools] = useState<Record<string, boolean>>({
    asim: true,
    nafi: true,
    ibnkathir: true,
    abuamr: false,
    hamza: false,
    kisai: false
  });

  if (!isOpen) return null;

  const toggleSchool = (schoolId: string) => {
    setExpandedSchools(prev => ({
      ...prev,
      [schoolId]: !prev[schoolId]
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#1a1417]/95 text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-amber-500/30 rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-5 shadow-2xl max-h-[90vh] flex flex-col space-y-4 animate-slide-up backdrop-blur-xl"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-amber-200">
                قائمة القراءات والروايات القرآنية
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                شجرة الروايات المتواترة عن أئمة القراء السبعة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-stone-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informative Subheader */}
        <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          <IslamicOrnament className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            اختر الرواية القرآنية لتصفية تلاوات القراء وإظهار المصاحف الصوتية المعتمدة بهذه الرواية.
          </span>
        </div>

        {/* Tree List Container */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {QIRAAT_TREE.map((school) => {
            const isExpanded = expandedSchools[school.id];
            const hasActiveRiwayah = school.riwayahs.some(r => r.id === selectedRiwayahId);

            return (
              <div
                key={school.id}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  hasActiveRiwayah
                    ? 'border-amber-400/80 bg-amber-500/5 shadow-sm'
                    : 'border-stone-200 dark:border-white/10 bg-white/70 dark:bg-black/30'
                }`}
              >
                {/* School Header (Accordion Trigger) */}
                <button
                  onClick={() => toggleSchool(school.id)}
                  className="w-full p-3.5 flex items-center justify-between text-right hover:bg-black/5 dark:hover:bg-white/5 transition-colors group"
                >
                  <div className="flex items-center gap-2.5">
                    <IslamicArch className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                      hasActiveRiwayah ? 'text-amber-600 dark:text-amber-400' : 'text-stone-400'
                    }`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                          {school.name}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-stone-200/60 dark:bg-white/10 text-stone-600 dark:text-stone-300 font-mono">
                          {school.period}
                        </span>
                      </div>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-1">
                        {school.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-stone-400">
                    <span className="text-[11px] font-mono hidden sm:inline">
                      ({school.riwayahs.length} روايات)
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {/* Sub-Branch: Riwayahs */}
                {isExpanded && (
                  <div className="p-2 pt-0 space-y-1.5 border-t border-stone-100 dark:border-white/5 bg-stone-50/50 dark:bg-black/20">
                    {school.riwayahs.map((riwayah) => {
                      const isSelected = selectedRiwayahId === riwayah.id;

                      return (
                        <div
                          key={riwayah.id}
                          onClick={() => {
                            onSelectRiwayah(riwayah);
                            onClose();
                          }}
                          className={`cursor-pointer p-3 rounded-xl border transition-all flex items-center justify-between gap-3 group ${
                            isSelected
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-100 shadow-sm'
                              : 'bg-white dark:bg-neutral-900/60 border-stone-200 dark:border-white/5 hover:border-amber-400 text-stone-800 dark:text-stone-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-stone-100 dark:bg-white/10 text-stone-600 dark:text-stone-300 group-hover:bg-amber-100 dark:group-hover:bg-amber-900/40 group-hover:text-amber-800'
                            }`}>
                              {isSelected ? <Check className="w-4 h-4" /> : '۞'}
                            </span>
                            <div className="text-right">
                              <div className="flex items-center gap-2">
                                <h4 className="font-extrabold text-xs">
                                  {riwayah.name}
                                </h4>
                                {isSelected && (
                                  <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-bold">
                                    النشطة
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-1">
                                {riwayah.description}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 flex items-center">
                            {isSelected ? (
                              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <button className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-stone-100 dark:bg-white/5 group-hover:bg-amber-600 group-hover:text-white text-stone-600 dark:text-stone-300 transition-colors">
                                اختيار
                              </button>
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

        {/* Footer */}
        <div className="pt-2 border-t border-stone-200 dark:border-white/10 flex items-center justify-between">
          <span className="text-[11px] text-stone-500 font-mono">
            القراءات السبع المتواترة · طريق الشاطبية
          </span>
          <button
            onClick={onClose}
            className="px-5 py-1.5 rounded-xl bg-stone-200 dark:bg-white/10 hover:bg-stone-300 text-stone-800 dark:text-stone-200 font-bold text-xs"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
