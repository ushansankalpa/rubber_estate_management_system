import React from 'react';
import { Droplets, Truck } from 'lucide-react';
import { Language } from '../types/estate';
import { TankStockSummary, formatRs } from '../utils/calculations';
import { formatDateFriendly, t } from '../i18n/translations';

interface TankGaugeWidgetProps {
  lang: Language;
  tank: TankStockSummary;
  capacityLiters: number;
  showValue?: boolean;
  onOpenLorry?: () => void;
  compact?: boolean;
}

export const TankGaugeWidget: React.FC<TankGaugeWidgetProps> = ({
  lang,
  tank,
  capacityLiters,
  showValue = true,
  onOpenLorry,
  compact = false,
}) => {
  const safeCap = Math.max(100, capacityLiters || 1200);
  const pct = Math.min(100, Math.round((tank.currentLiters / safeCap) * 100));

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-3 bg-[#d5f491] rounded-2xl px-4 py-3 text-[#11381e]">
        <div>
          <div className="text-[11px] font-bold opacity-80">
            {t(lang, 'ටැංකියේ දැනට කිරි', 'Current Tank Stock')}
          </div>
          <div className="text-base font-extrabold">
            {tank.currentLiters.toLocaleString()} L{' '}
            <span className="text-xs font-bold opacity-75">({pct}%)</span>
          </div>
        </div>
      </div>
    );
  }

  // SVG Circular Ring metrics (Reference Image 3 style)
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="bg-gradient-to-br from-[#d6f594] via-[#c7ef74] to-[#b6e75b] rounded-[26px] p-4 sm:p-5 text-[#11381e] shadow-[0_8px_24px_rgba(120,190,32,0.16)] relative overflow-hidden">
      <div className="flex items-center justify-between gap-3">
        {/* Left Info */}
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold bg-white/70 backdrop-blur-xs text-[#144324] px-2.5 py-1 rounded-full">
            <Droplets className="w-3.5 h-3.5 text-[#1d6336]" />
            {t(lang, 'කිරි ටැංකියේ මට්ටම', 'Live Latex Tank')}
          </span>

          <div className="mt-2.5 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e331a]">
              {tank.currentLiters.toLocaleString()}
            </span>
            <span className="text-sm sm:text-base font-extrabold text-[#1c542e]">
              L
            </span>
            <span className="text-xs font-semibold text-[#1c542e]/80">
              / {safeCap.toLocaleString()} L
            </span>
          </div>

          {tank.lastEmptyDate && (
            <div className="text-[11px] font-semibold text-[#1c542e]/85 mt-0.5 truncate">
              {t(lang, 'අවසන් ලොරිය:', 'Last pickup:')}{' '}
              <strong>{formatDateFriendly(tank.lastEmptyDate, lang)}</strong>
            </div>
          )}
        </div>

        {/* Right Circular Progress Ring (Reference Image 3 style) */}
        <div className="relative w-22 h-22 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 88 88">
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="rgba(255,255,255,0.45)"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="8"
            />
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="transparent"
              stroke="#1b6336"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
            <span className="text-base sm:text-lg font-extrabold text-[#0e331a]">{pct}%</span>
            <span className="text-[10px] font-bold text-[#1c542e]">
              {tank.tappingDaysInTank} {t(lang, 'දිනක්', 'days')}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Frosted Stat Pills & Action */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="bg-white/70 backdrop-blur-xs rounded-2xl px-3 py-1.5">
            <div className="text-[10px] font-bold text-[#1c542e]/80">
              {t(lang, 'වියළි රබර් (×0.4)', 'Est. Dry Kg')}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#0e331a]">
              {tank.estimatedDryKg} kg
            </div>
          </div>

          {showValue && (
            <div className="bg-white/70 backdrop-blur-xs rounded-2xl px-3 py-1.5">
              <div className="text-[10px] font-bold text-[#1c542e]/80">
                {t(lang, 'දළ වටිනාකම', 'Est. Value')}
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-[#0e331a]">
                {formatRs(tank.estimatedGrossValue)}
              </div>
            </div>
          )}
        </div>

        {onOpenLorry && (
          <button
            type="button"
            onClick={onOpenLorry}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white bg-[#17562e] hover:bg-[#114223] px-4 py-2.5 rounded-full transition cursor-pointer shadow-sm shrink-0"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{t(lang, 'ලොරි බිල දමන්න', 'Lorry Pickup')}</span>
          </button>
        )}
      </div>
    </div>
  );
};
