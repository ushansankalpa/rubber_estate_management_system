import React from 'react';
import { Droplets, ArrowUpRight, Truck } from 'lucide-react';
import { Language } from '../types/estate';
import { TankStockSummary, formatRs, round2 } from '../utils/calculations';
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
  const safeCap = Math.max(100, capacityLiters || 630);
  const barrelSize = round2(safeCap / 3); // 210 L per barrel when capacity is 630 L
  const pct = Math.min(100, Math.round((tank.currentLiters / safeCap) * 100));
  const isAlmostFull = pct >= 80;
  const isFull = pct >= 100;

  // Fill level for each of the 3 barrels (210 L each)
  const barrels = [0, 1, 2].map((idx) => {
    const start = idx * barrelSize;
    const filled = Math.max(0, Math.min(barrelSize, round2(tank.currentLiters - start)));
    const barrelPct = Math.round((filled / barrelSize) * 100);
    return {
      index: idx + 1,
      filled,
      barrelPct,
      isFull: barrelPct >= 100,
    };
  });

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-3 bg-[#d8f59d] rounded-2xl px-4 py-3 text-[#141a15]">
        <div>
          <div className="text-[11px] font-semibold opacity-75">
            {t(lang, `කිරි බැරල් 3 (${safeCap} L)`, `3 Barrels (${safeCap} L)`)}
          </div>
          <div className="text-base font-extrabold">
            {tank.currentLiters.toLocaleString()} L ({pct}%)
          </div>
        </div>
      </div>
    );
  }

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div
      onClick={onOpenLorry}
      className={`bg-[#d8f59d] rounded-[28px] p-4 sm:p-5 text-[#141a15] relative overflow-hidden space-y-3.5 transition ${
        onOpenLorry ? 'cursor-pointer hover:brightness-[0.98]' : ''
      }`}
    >
      {/* Top Row: Total Liters + Circular Ring */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2d401c]">
            <Droplets className="w-3.5 h-3.5 text-[#5ea81e]" />
            <span>
              {t(
                lang,
                `කිරි බැරල් 3 (${barrelSize}L × 3)`,
                `3 Latex Barrels (${barrelSize}L × 3)`
              )}
            </span>
          </div>

          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141a15] leading-tight">
              {tank.currentLiters.toLocaleString()}
            </span>
            <span className="text-sm font-bold text-[#2d401c]">/ {safeCap} L</span>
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
        </div>

        {/* Circular Progress Ring */}
        <div className="relative w-22 h-22 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 88 88">
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="transparent"
              stroke="#ffffff"
              strokeWidth="9"
            />
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="transparent"
              stroke={isAlmostFull ? '#ea580c' : '#86d630'}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
            <span className="text-base font-extrabold text-[#141a15]">{pct}%</span>
            <span className="text-[10px] font-semibold text-[#2d401c]/80">
              {tank.tappingDaysInTank} {t(lang, 'දිනක්', 'd')}
            </span>
          </div>
        </div>
      </div>

      {/* 3 Individual 210 L Barrel Fill Meters */}
      <div className="grid grid-cols-3 gap-2">
        {barrels.map((b) => (
          <div
            key={b.index}
            className="bg-white/75 backdrop-blur-xs rounded-2xl p-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between text-[10px] font-extrabold text-[#141a15]">
              <span>
                {t(lang, `බැරල් ${b.index}`, `Barrel ${b.index}`)}
              </span>
              <span className={b.isFull ? 'text-[#5ea81e]' : 'text-slate-500'}>
                {b.isFull ? '✓' : `${b.barrelPct}%`}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-white overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  b.isFull ? 'bg-[#67b824]' : 'bg-[#92df3c]'
                }`}
                style={{ width: `${b.barrelPct}%` }}
              />
            </div>
            <div className="text-[10px] font-bold text-[#2d401c]/80 tabular-nums">
              {b.filled} / {barrelSize} L
            </div>
          </div>
        ))}
      </div>

      {/* Call Lorry Alert OR Record Pickup Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {isAlmostFull ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold bg-[#141a15] text-[#d8f59d] px-3 py-1.5 rounded-full">
            <Truck className="w-3.5 h-3.5" />
            <span>
              {isFull
                ? t(lang, 'බැරල් 3ම පිරී ඇත — ලොරියට භාරදෙන්න!', 'All 3 Barrels Full — Call Lorry!')
                : t(lang, 'බැරල් 3 පිරෙමින් පවතී — ලොරියට කතා කරන්න!', 'Barrels Almost Full — Call Lorry!')}
            </span>
          </span>
        ) : (
          <span className="text-[11px] font-semibold text-[#2d401c]/80">
            {t(
              lang,
              `තව ඉඩ ඇත: ${Math.max(0, round2(safeCap - tank.currentLiters))} L`,
              `Space left: ${Math.max(0, round2(safeCap - tank.currentLiters))} L`
            )}
          </span>
        )}

        {onOpenLorry && (
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-white text-[#141a15] px-3 py-1.5 rounded-full shadow-2xs">
            <span>{t(lang, 'ලොරියට භාරදීම', 'Lorry Pickup')}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    </div>
  );
};
