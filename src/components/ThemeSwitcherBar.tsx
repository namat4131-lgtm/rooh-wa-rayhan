import React from 'react';
import { Moon, Sun, Check } from 'lucide-react';
import { APP_THEMES, AppThemeId } from '../utils/themeManager';

interface ThemeSwitcherBarProps {
  currentTheme: AppThemeId;
  onSelectTheme: (theme: AppThemeId) => void;
  variant?: 'header' | 'surface';
  compact?: boolean;
}

export const ThemeSwitcherBar: React.FC<ThemeSwitcherBarProps> = ({
  currentTheme,
  onSelectTheme,
  variant = 'header',
  compact = false,
}) => {
  const isHeader = variant === 'header';

  return (
    <div
      role="radiogroup"
      aria-label="اختيار سمة التطبيق"
      className={`inline-flex items-center gap-1 p-1 rounded-xl border shrink-0 transition-colors ${
        isHeader
          ? 'bg-black/20 border-white/20'
          : 'bg-[var(--theme-surface-alt)] border-[var(--theme-border)]'
      }`}
    >
      {APP_THEMES.map((theme) => {
        const isActive = currentTheme === theme.id;
        const isNight = theme.id === 'night';
        const isDay = theme.id === 'day';

        return (
          <button
            key={theme.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onSelectTheme(theme.id)}
            title={theme.nameAr}
            aria-label={theme.nameAr}
            className={`relative flex items-center justify-center rounded-lg transition-all duration-150 active:scale-95 rwr-focus shrink-0 ${
              compact ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-8 h-8 sm:w-8 sm:h-8'
            } ${
              isActive
                ? isHeader
                  ? 'bg-white/20 ring-2 ring-[var(--theme-accent)] shadow-xs'
                  : 'bg-[var(--theme-surface)] ring-2 ring-[var(--theme-primary)] shadow-xs'
                : isHeader
                ? 'hover:bg-white/12 opacity-85 hover:opacity-100'
                : 'hover:bg-[var(--theme-surface)]/70 opacity-85 hover:opacity-100'
            }`}
          >
            {isNight ? (
              <Moon
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  isActive
                    ? 'text-[var(--theme-accent)] fill-current'
                    : isHeader
                    ? 'text-[#E7DFC9]'
                    : 'text-[var(--theme-text)]'
                }`}
              />
            ) : isDay ? (
              <Sun
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  isActive
                    ? 'text-[#E8C56E]'
                    : isHeader
                    ? 'text-[#F5EFE0]'
                    : 'text-[var(--theme-text)]'
                }`}
              />
            ) : (
              <span
                className="w-4 h-4 sm:w-4.5 sm:h-4.5 rounded-full flex items-center justify-center shadow-inner border"
                style={{
                  backgroundColor: theme.swatchBg,
                  borderColor: isActive ? '#FFFFFF' : theme.swatchBorder,
                }}
              >
                {isActive && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
