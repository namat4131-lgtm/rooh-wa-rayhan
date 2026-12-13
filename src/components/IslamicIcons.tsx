import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Pure Islamic Crescent (هلال إسلامي نقي بدون نجوم)
 */
export const IslamicCrescent: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <path d="M12.3 2a10 10 0 0 0-.19 19.98 10 10 0 0 0 8.79-5.18 1 1 0 0 0-.91-1.46 8 8 0 1 1-8.15-13.25 1 1 0 0 0 .46-.09z" />
  </svg>
);

/**
 * Islamic Architectural Arch / Mihrab (محراب وقوس إسلامي معماري)
 */
export const IslamicArch: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <path d="M4 21V10c0-4 4-8 8-8s8 4 8 8v11" />
    <path d="M8 21v-8c0-2 2-4 4-4s4 2 4 4v8" />
    <path d="M2 21h20" />
    <circle cx="12" cy="5" r="0.7" fill="currentColor" />
  </svg>
);

/**
 * Islamic Sky Sun Medallion (أيقونة الشمس النهارية بتصميم إسلامي أنيق بدون نجوم)
 */
export const IslamicSkySun: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.22" />
    <circle cx="12" cy="12" r="4.5" />
    <line x1="12" y1="2.5" x2="12" y2="5" />
    <line x1="12" y1="19" x2="12" y2="21.5" />
    <line x1="2.5" y1="12" x2="5" y2="12" />
    <line x1="19" y1="12" x2="21.5" y2="12" />
    <line x1="5.3" y1="5.3" x2="7.1" y2="7.1" />
    <line x1="16.9" y1="16.9" x2="18.7" y2="18.7" />
    <line x1="18.7" y1="5.3" x2="16.9" y2="7.1" />
    <line x1="7.1" y1="16.9" x2="5.3" y2="18.7" />
  </svg>
);

/**
 * Islamic Sky Crescent Medallion (أيقونة الهلال الليلي بتصميم إسلامي أنيق بدون نجوم)
 */
export const IslamicSkyCrescent: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <path
      d="M19.2 14.8A8 8 0 0 1 9.2 4.8a8.2 8.2 0 1 0 10 10z"
      fill="currentColor"
      fillOpacity="0.22"
    />
    <path d="M19.2 14.8A8 8 0 0 1 9.2 4.8a8.2 8.2 0 1 0 10 10z" />
  </svg>
);

/**
 * Islamic Geometric Medallion (ميدالية وزخرفة إسلامية دائرية نقية بدون أي نجوم)
 */
export const IslamicOrnament: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    {/* Pure concentric Islamic arch-circle medallion — zero star polygons */}
    <circle cx="12" cy="12" r="9.2" />
    <circle cx="12" cy="12" r="5.6" strokeDasharray="3.2 2.2" />
    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
  </svg>
);

/**
 * Islamic Minaret / Lantern / Light (منارة نور / قنديل إسلامي)
 */
export const IslamicLantern: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <path d="M9 2h6l-1 3H10L9 2z" />
    <path d="M8 5h8l2 6-3 8H9L6 11l2-6z" />
    <path d="M10 19l1 3h2l1-3" />
    <line x1="12" y1="8" x2="12" y2="15" />
    <circle cx="12" cy="11.5" r="1.5" fill="currentColor" />
  </svg>
);

/**
 * Islamic Bookmark Ribbon (شريط الفاصل المصحفي الأنيق)
 */
export const IslamicRibbon: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <path d="M5 2h14a1 1 0 0 1 1 1v19l-8-4-8 4V3a1 1 0 0 1 1-1z" />
  </svg>
);

/**
 * Islamic Medina Page Frame / Medallion (إطار وزخرفة ترقيم صفحات مصحف المدينة بدون نجوم)
 */
export const IslamicFrame: React.FC<IconProps> = ({ className = 'w-6 h-6', size }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    {/* Pure double-circle scalloped Islamic medallion — zero star polygons */}
    <circle cx="16" cy="16" r="13" />
    <circle cx="16" cy="16" r="9.8" strokeDasharray="4 2.5" />
    <circle cx="16" cy="16" r="6.5" strokeWidth="1" />
  </svg>
);

/**
 * Islamic Manuscript / Scroll (مخطوطة إسلامية لأسباب النزول)
 */
export const IslamicScroll: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <path d="M19 17V5a2 2 0 0 0-2-2H4" />
    <path d="M8 21h12a2 2 0 0 0 2-2v-2H10a2 2 0 0 0-2 2z" />
    <path d="M4 19a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4z" />
    <line x1="7" y1="9" x2="15" y2="9" />
    <line x1="7" y1="13" x2="13" y2="13" />
  </svg>
);

/**
 * Islamic Quill / Reed Pen (ريشة وقلم خط عربي لإعراب القرآن)
 */
export const IslamicPen: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
    <line x1="16" y1="8" x2="2" y2="22" />
    <line x1="17.5" y1="15" x2="9" y2="15" />
  </svg>
);

/**
 * Islamic Mushaf Book (مصحف شريف مفتوح للتفاسير)
 */
export const IslamicBook: React.FC<IconProps> = ({ className = 'w-5 h-5', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

/**
 * Heart Handshake Feeling Icon (أيقونة القلب والمصافحة — رفيقك الإيماني)
 * Exactly reproduces the vector line icon from user's attached screenshot:
 * A stylized heart outline where the strokes interlock to form a handshake with fingers.
 */
export const HeartHandshakeFeelingIcon: React.FC<IconProps> = ({ className = 'w-6 h-6', size }) => (
  <svg
    viewBox="0 0 100 100"
    fill="none"
    stroke="currentColor"
    strokeWidth="7"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={size ? { width: size, height: size } : undefined}
    aria-hidden="true"
  >
    {/* Outer Heart Contour flowing into the handshake */}
    <path d="M 50 86 C 30 71 14 53 14 34 C 14 20 25 12 37 12 C 44 12 49 16 50 20 C 51 16 56 12 63 12 C 75 12 86 20 86 34 C 86 46 78 57 68 66 L 50 86 Z" />
    
    {/* Top Right Hand curving inward to form the grasp */}
    <path d="M 68 34 C 68 45 58 50 48 45 C 44 43 43 38 46 34 C 49 30 55 30 58 33 C 62 37 62 44 58 48" />
    
    {/* Interlocking fingers of the lower hand (3 fingers) */}
    <path d="M 54 54 L 60 48" />
    <path d="M 59 60 L 65 54" />
    <path d="M 64 66 L 70 60" />
  </svg>
);



