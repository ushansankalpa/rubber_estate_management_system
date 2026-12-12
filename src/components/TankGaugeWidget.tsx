import React from 'react';
import { Droplets, ArrowUpRight } from 'lucide-react';
import { Language } from '../types/estate';
import { TankStockSummary, formatRs } from '../utils/calculations';
import { t } from '../i18n/translations';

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
      <div className="flex items-center justify-between gap-3 bg-[#d8f59d] rounded-2xl px-4 py-3 text-[#141a15]">
        <div>
          <div className="text-[11px] font-semibold opacity-75">
            {t(lang, 'ටැංකියේ දැනට කිරි', 'Current Tank')}
          </div>
          <div className="text-base font-extrabold">
            {tank.currentLiters.toLocaleString()} L ({pct}%)
          </div>
        </div>
      </div>
    );
  }

  // Exact Reference Screen 1 Circular Ring ("Your Weekly Progress")
  const radius = 37;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div
      onClick={onOpenLorry}
      className={`bg-[#d8f59d] rounded-[28px] p-5 text-[#141a15] relative overflow-hidden transition ${
        onOpenLorry ? 'cursor-pointer hover:brightness-[0.98]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-4">
        {/* Left Clean Typography */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2d401c]">
            <Droplets className="w-3.5 h-3.5 text-[#5ea81e]" />
            <span>{t(lang, 'කිරි ටැංකියේ මට්ටම', 'Tank Progress')}</span>
          </div>

          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141a15] leading-tight">
            {tank.currentLiters.toLocaleString()}{' '}
            <span className="text-base font-bold text-[#2d401c]">L</span>
          </div>

          <div className="text-xs font-medium text-[#2d401c]/85">
            {t(lang, 'වියළි රබර්:', 'Dry:')}{' '}
            <strong className="text-[#141a15]">{tank.estimatedDryKg} kg</strong>
            {showValue && (
              <>
                {' '}
                • <strong className="text-[#141a15]">{formatRs(tank.estimatedGrossValue)}</strong>
              </>
            )}
          </div>

          {onOpenLorry && (
            <div className="pt-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-white/80 text-[#141a15] px-3 py-1 rounded-full">
                <span>{t(lang, 'ලොරි බිල සටහන් කරන්න', 'Record Lorry')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          )}
        </div>

        {/* Right Crisp White Track + Apple-Lime Ring (Reference Image Exact Match!) */}
        <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 92 92">
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="transparent"
              stroke="#ffffff"
              strokeWidth="10"
            />
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="transparent"
              stroke="#86d630"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
            <span className="text-lg font-extrabold text-[#141a15]">{pct}%</span>
            <span className="text-[10px] font-semibold text-[#2d401c]/80">
              {tank.tappingDaysInTank} {t(lang, 'දිනක්', 'days')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
