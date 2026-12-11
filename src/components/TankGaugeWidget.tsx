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
  const isHigh = pct >= 80;

  if (compact) {
    return (
      <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">
        <div className="relative w-8 h-10 rounded-lg border-2 border-emerald-600 bg-white overflow-hidden flex items-end">
          <div
            className="w-full bg-gradient-to-t from-emerald-500 to-emerald-300 transition-all duration-500"
            style={{ height: `${Math.max(10, pct)}%` }}
          />
        </div>
        <div>
          <div className="text-[11px] font-medium text-emerald-800">
            {t(lang, 'ටැංකියේ දැනට කිරි', 'Current Tank Stock')}
          </div>
          <div className="text-sm font-bold text-emerald-950">
            {tank.currentLiters.toLocaleString()} L{' '}
            <span className="text-xs font-normal text-emerald-700">({pct}%)</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row items-center gap-5">
      {/* Visual Cylindrical Latex Tank */}
      <div className="relative w-28 h-36 rounded-2xl border-4 border-slate-300 bg-slate-100 overflow-hidden shrink-0 shadow-inner flex flex-col justify-end">
        {/* Tank Cap */}
        <div className="absolute top-0 inset-x-6 h-2 bg-slate-400 rounded-b-md z-10" />
        {/* Measurement Ticks */}
        <div className="absolute inset-y-3 right-1.5 flex flex-col justify-between z-10 pointer-events-none">
          <span className="w-2.5 h-0.5 bg-slate-400 block" />
          <span className="w-1.5 h-0.5 bg-slate-400 block" />
          <span className="w-2.5 h-0.5 bg-slate-400 block" />
          <span className="w-1.5 h-0.5 bg-slate-400 block" />
          <span className="w-2.5 h-0.5 bg-slate-400 block" />
        </div>
        {/* Liquid Latex Fill */}
        <div
          className={`w-full transition-all duration-700 relative ${
            isHigh
              ? 'bg-gradient-to-t from-amber-500 via-amber-400 to-amber-200'
              : 'bg-gradient-to-t from-emerald-600 via-emerald-500 to-emerald-300'
          }`}
          style={{ height: `${Math.max(6, pct)}%` }}
        >
          <div className="absolute inset-x-0 top-0 h-1.5 bg-white/50" />
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none">
          <span className="text-lg font-extrabold text-slate-900 bg-white/85 px-2 py-0.5 rounded-lg shadow-xs">
            {pct}%
          </span>
        </div>
      </div>

      {/* Tank Stats */}
      <div className="flex-1 w-full text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            <Droplets className="w-3.5 h-3.5" />
            {t(lang, 'කිරි ටැංකියේ වත්මන් තත්ත්වය', 'Live Latex Storage Tank')}
          </span>
          {tank.lastEmptyDate && (
            <span className="text-xs text-slate-500">
              {t(lang, 'අවසන් ලොරිය:', 'Last pickup:')}{' '}
              <strong className="text-slate-700">
                {formatDateFriendly(tank.lastEmptyDate, lang)}
              </strong>
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-baseline justify-center sm:justify-start gap-x-3 gap-y-1">
          <span className="text-3xl font-extrabold text-slate-900">
            {tank.currentLiters.toLocaleString()}{' '}
            <span className="text-lg font-semibold text-slate-600">
              {t(lang, 'ලීටර් (L)', 'Liters')}
            </span>
          </span>
          <span className="text-sm text-slate-500">
            / {safeCap.toLocaleString()} L {t(lang, 'ධාරිතාව', 'capacity')}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-left">
          <div className="bg-stone-50 rounded-xl p-2.5 border border-slate-100">
            <div className="text-[11px] text-slate-500">
              {t(lang, 'කිරි එකතු කළ දින', 'Days in Tank')}
            </div>
            <div className="text-sm font-bold text-slate-800">
              {tank.tappingDaysInTank} {t(lang, 'දිනක්', 'days')}
            </div>
          </div>
          <div className="bg-stone-50 rounded-xl p-2.5 border border-slate-100">
            <div className="text-[11px] text-slate-500">
              {t(lang, 'අනුමාන වියළි රබර් (×0.4)', 'Est. Dry Rubber')}
            </div>
            <div className="text-sm font-bold text-slate-800">{tank.estimatedDryKg} kg</div>
          </div>
          {showValue && (
            <div className="col-span-2 sm:col-span-1 bg-emerald-50/70 rounded-xl p-2.5 border border-emerald-100">
              <div className="text-[11px] text-emerald-700">
                {t(lang, 'දළ වටිනාකම (අනුමාන)', 'Est. Tank Value')}
              </div>
              <div className="text-sm font-bold text-emerald-900">
                {formatRs(tank.estimatedGrossValue)}
              </div>
            </div>
          )}
        </div>

        {onOpenLorry && (
          <div className="mt-3 flex justify-center sm:justify-start">
            <button
              type="button"
              onClick={onOpenLorry}
              className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 rounded-xl transition cursor-pointer shadow-xs"
            >
              <Truck className="w-4 h-4" />
              {t(lang, 'ලොරියට කිරි ලබාදීම සටහන් කරන්න', 'Record Lorry Pickup')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
