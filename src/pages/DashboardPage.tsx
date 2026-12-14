import React, { useMemo, useState } from 'react';
import {
  Droplets,
  CloudRain,
  TrendingUp,
  Users,
  Plus,
  ChevronLeft,
  ChevronRight,
  Truck,
  Wallet,
  BarChart3,
  Package,
} from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import { TankGaugeWidget } from '../components/TankGaugeWidget';
import { NavTab } from '../components/AppLayout';
import {
  formatYearMonthLabel,
  getAvailableMonths,
  t,
  WEEKDAYS_SHORT,
} from '../i18n/translations';
import {
  calculateMonthlyFinancials,
  calculateScrapStockKg,
  calculateTankStock,
  formatRs,
  getCurrentYearMonth,
  getTodayISO,
  round2,
} from '../utils/calculations';

interface DashboardPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { lang, db, user } = useEstate();
  const isOwner = user?.role === 'owner';

  const todayISO = getTodayISO();
  const currentYM = getCurrentYearMonth();

  const availableMonths = useMemo(() => {
    const extra = db.dailyLogs.map((l) => l.logDate.slice(0, 7));
    return getAvailableMonths(extra);
  }, [db.dailyLogs]);

  const [selectedMonth, setSelectedMonth] = useState<string>(
    availableMonths.includes(currentYM) ? currentYM : availableMonths[0]
  );

  // Week strip offset for clean calendar card (Reference Screen 1 "August 2025")
  const [weekOffset, setWeekOffset] = useState<number>(0);

  const todayLog = useMemo(
    () => db.dailyLogs.find((l) => l.logDate === todayISO),
    [db.dailyLogs, todayISO]
  );

  const tank = useMemo(
    () =>
      calculateTankStock(
        db.dailyLogs,
        db.lorryCollections,
        db.settings.defaultFactor,
        db.settings.defaultRatePerKg
      ),
    [db.dailyLogs, db.lorryCollections, db.settings]
  );

  const scrapStockKg = useMemo(
    () => calculateScrapStockKg(db.scrapRecords),
    [db.scrapRecords]
  );

  const financials = useMemo(
    () =>
      calculateMonthlyFinancials(
        selectedMonth,
        db.dailyLogs,
        db.lorryCollections,
        db.workerAdjustments,
        db.estateExpenses,
        db.scrapRecords
      ),
    [
      selectedMonth,
      db.dailyLogs,
      db.lorryCollections,
      db.workerAdjustments,
      db.estateExpenses,
      db.scrapRecords,
    ]
  );

  const calculatedDryKg = round2(
    financials.totalTappedLiters * db.settings.defaultFactor
  );
  const calculatedLatexIncome = round2(
    calculatedDryKg * db.settings.defaultRatePerKg
  );
  const calculatedEstNetProfit = round2(
    calculatedLatexIncome + financials.scrapIncome - financials.totalExpenses
  );

  const weekStrip = useMemo(() => {
    const [y, m, d] = todayISO.split('-').map(Number);
    const anchor = new Date(y, m - 1, d + weekOffset * 7);
    const dow = anchor.getDay();
    const logMap = new Map(db.dailyLogs.map((l) => [l.logDate, l]));

    const days = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - dow + i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate()
      ).padStart(2, '0')}`;
      return {
        iso,
        dayNum: dt.getDate(),
        weekdayLabel: WEEKDAYS_SHORT[lang][i],
        log: logMap.get(iso),
      };
    });

    const titleYM = `${anchor.getFullYear()}-${String(anchor.getMonth() + 1).padStart(2, '0')}`;
    return { days, titleYM };
  }, [todayISO, weekOffset, db.dailyLogs, lang]);

  return (
    <div className="space-y-4">
      {/* 1. Hero Soft Lime Circular-Ring Tank Card (Reference Screen 1 Top Card) */}
      <TankGaugeWidget
        lang={lang}
        tank={tank}
        capacityLiters={db.settings.tankCapacityLiters}
        showValue={isOwner}
        onOpenLorry={isOwner ? () => onNavigate('lorry') : undefined}
      />

      {/* 2. Month Pill Selector Row */}
      <div className="flex items-center justify-between px-0.5 pt-0.5">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">
          {t(lang, 'මාසික සාරාංශය', 'Monthly Overview')}
        </span>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="px-3 py-1 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.04)] font-bold text-xs text-[#141a15] outline-none cursor-pointer"
        >
          {availableMonths.map((ym) => (
            <option key={ym} value={ym}>
              {formatYearMonthLabel(ym, lang)}
            </option>
          ))}
        </select>
      </div>

      {/* 3. Minimalist 2x2 Pure White Stat Cards (Reference Screen 1 "Step to walk" / "Drink Water") */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          onClick={() => onNavigate('daily')}
          className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] cursor-pointer hover:shadow-md transition min-w-0"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 leading-snug">
              {t(lang, 'මුළු කිරි', 'Total Latex')}
            </span>
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1 truncate">
            <span className="text-2xl font-extrabold text-[#141a15] tracking-tight">
              {financials.totalTappedLiters.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-slate-400">L</span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('daily')}
          className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] cursor-pointer hover:shadow-md transition min-w-0"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 leading-snug">
              {t(lang, 'වැසි දින', 'Rainy Days')}
            </span>
            <div className="w-8 h-8 rounded-full bg-sky-50 text-sky-500 flex items-center justify-center shrink-0">
              <CloudRain className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5 truncate">
            <span className="text-2xl font-extrabold text-[#141a15] tracking-tight">
              {financials.rainDays}
            </span>
            <span className="text-xs font-medium text-slate-400">
              {t(lang, 'දිනක්', 'days')}
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('workers')}
          className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] cursor-pointer hover:shadow-md transition min-w-0"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 leading-snug">
              {t(lang, 'සේවක වැටුප්', 'Salaries')}
            </span>
            <div className="w-8 h-8 rounded-full bg-violet-50 text-violet-500 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 truncate">
            <span className="text-lg sm:text-xl font-extrabold text-[#141a15] tracking-tight">
              {formatRs(financials.totalLaborCost)}
            </span>
          </div>
        </div>

        {isOwner ? (
          <div
            onClick={() => onNavigate('reports')}
            className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] cursor-pointer hover:shadow-md transition min-w-0"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 leading-snug">
                {t(lang, 'ශුද්ධ ලාභය', 'Net Profit')}
              </span>
              <div className="w-8 h-8 rounded-full bg-[#eef8dc] text-[#67b824] flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 truncate">
              <span
                className={`text-lg sm:text-xl font-extrabold tracking-tight ${
                  financials.netProfit >= 0 ? 'text-[#141a15]' : 'text-rose-600'
                }`}
              >
                {formatRs(financials.netProfit)}
              </span>
            </div>
          </div>
        ) : (
          <div
            onClick={() => onNavigate('scrap_expenses')}
            className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] cursor-pointer min-w-0"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 leading-snug">
                {t(lang, 'ඔට්ටපාලු', 'Scrap Stock')}
              </span>
              <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-2xl font-extrabold text-[#141a15]">{scrapStockKg}</span>
              <span className="text-xs font-medium text-slate-400">kg</span>
            </div>
          </div>
        )}
      </div>

      {/* 3b. Calculated Income from Daily Latex So Far (Live Estimate Before Lorry Payout) */}
      {isOwner && (
        <div
          onClick={() => onNavigate('reports')}
          className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] cursor-pointer hover:shadow-md transition space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-400">
                {t(
                  lang,
                  'දිනපතා ගෙනා කිරි වලින් මෙතෙක් ගණනය කළ ආදායම',
                  'Calculated Income from Daily Latex So Far'
                )}
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#141a15] mt-0.5">
                {formatRs(calculatedLatexIncome)}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#d8f59d] text-[#141a15] text-[11px] font-extrabold shrink-0">
              {calculatedDryKg} kg @ {db.settings.defaultRatePerKg}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
            <div className="bg-[#f6f7f6] rounded-xl px-3 py-2">
              <span className="text-[10px] font-semibold text-slate-400 block">
                {t(lang, 'මෙතෙක් මුළු වියදම (පඩි+වියදම්)', 'Costs So Far (Pay+Exp)')}
              </span>
              <strong className="text-[#141a15]">{formatRs(financials.totalExpenses)}</strong>
            </div>
            <div className="bg-[#eef8dc] rounded-xl px-3 py-2">
              <span className="text-[10px] font-semibold text-[#2d401c] block">
                {t(lang, 'ගණනය කළ අනුමාන ලාභය', 'Calculated Est. Profit')}
              </span>
              <strong className={calculatedEstNetProfit >= 0 ? 'text-[#141a15]' : 'text-rose-600'}>
                {formatRs(calculatedEstNetProfit)}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* 4. Minimalist Week Calendar Strip Card (Reference Screen 1 "August 2025") */}
      <div className="bg-white rounded-[26px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#141a15]">
            {formatYearMonthLabel(weekStrip.titleYM, lang)}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWeekOffset((o) => o - 1)}
              className="w-7 h-7 rounded-full bg-[#f6f7f6] hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((o) => o + 1)}
              className="w-7 h-7 rounded-full bg-[#f6f7f6] hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {weekStrip.days.map((item) => {
            const isToday = item.iso === todayISO;
            const st = item.log?.status;
            return (
              <button
                key={item.iso}
                type="button"
                onClick={() => onNavigate('daily')}
                className={`py-2.5 rounded-full flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  isToday
                    ? 'bg-[#d8f59d] text-[#141a15] font-extrabold'
                    : 'text-slate-600 hover:bg-[#f6f7f6]'
                }`}
              >
                <span className="text-[10px] font-medium opacity-65">{item.weekdayLabel}</span>
                <span className="text-xs font-extrabold">{String(item.dayNum).padStart(2, '0')}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    st === 'tapped'
                      ? 'bg-[#67b824]'
                      : st === 'rain'
                      ? 'bg-sky-400'
                      : st === 'no_tapping'
                      ? 'bg-amber-400'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Minimalist Action List Cards (Reference Screen 1 "Breakfast / Lunch time" Rows!) */}
      <div className="space-y-2.5">
        {isOwner && (
          <div
            onClick={() => onNavigate('reports')}
            className="bg-white rounded-[22px] p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 cursor-pointer hover:shadow-md transition"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#eef8dc] text-[#67b824] flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-sm text-[#141a15] truncate">
                  {t(lang, 'සම්පූර්ණ ලාභ හා වියදම් වාර්තාව', 'Full P&L & Profit Report')}
                </div>
                <div className="text-xs text-slate-400 truncate mt-0.5">
                  {t(
                    lang,
                    `ආදායම: ${formatRs(financials.totalIncome)} • වියදම: ${formatRs(financials.totalExpenses)}`,
                    `Income: ${formatRs(financials.totalIncome)} • Costs: ${formatRs(financials.totalExpenses)}`
                  )}
                </div>
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#f6f7f6] text-[#141a15] flex items-center justify-center shrink-0">
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        )}

        <div
          onClick={() => onNavigate('daily')}
          className="bg-white rounded-[22px] p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 cursor-pointer hover:shadow-md transition"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm text-[#141a15] truncate">
                {t(lang, 'අද දෛනික කිරි සටහන', 'Today’s Daily Latex')}
              </div>
              <div className="text-xs text-slate-400 truncate mt-0.5">
                {todayLog
                  ? todayLog.status === 'tapped'
                    ? t(lang, `අද ${todayLog.totalLiters} L • සේවකයින් ${todayLog.attendance.length}`, `Today: ${todayLog.totalLiters} L • ${todayLog.attendance.length} workers`)
                    : t(lang, 'අද වැසි / නිවාඩු දිනයකි', 'Marked Rain / Rest')
                  : t(lang, 'තවම සටහන් කර නැත — ඇතුළත් කරන්න', 'Not logged yet — tap to add')}
              </div>
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#f6f7f6] hover:bg-[#d8f59d] text-[#141a15] flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('lorry')}
          className="bg-white rounded-[22px] p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 cursor-pointer hover:shadow-md transition"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-sky-50 text-sky-500 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm text-[#141a15] truncate">
                {t(lang, 'ලොරි සහ බෝලේ ගණනය', 'Lorry & Bole Settlement')}
              </div>
              <div className="text-xs text-slate-400 truncate mt-0.5">
                {t(
                  lang,
                  `ටැංකියේ ${tank.currentLiters} L • වියළි රබර් ~${tank.estimatedDryKg} kg`,
                  `Tank: ${tank.currentLiters} L • Est. ${tank.estimatedDryKg} kg`
                )}
              </div>
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#f6f7f6] hover:bg-[#d8f59d] text-[#141a15] flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('scrap_expenses')}
          className="bg-white rounded-[22px] p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 cursor-pointer hover:shadow-md transition"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm text-[#141a15] truncate">
                {t(lang, 'ඔට්ටපාලු සහ වත්තේ වියදම්', 'Scrap Rubber & Expenses')}
              </div>
              <div className="text-xs text-slate-400 truncate mt-0.5">
                {t(
                  lang,
                  `ඔට්ටපාලු ${scrapStockKg} kg • මස වියදම් ${formatRs(financials.otherExpensesTotal)}`,
                  `Scrap: ${scrapStockKg} kg • Costs: ${formatRs(financials.otherExpensesTotal)}`
                )}
              </div>
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#f6f7f6] hover:bg-[#d8f59d] text-[#141a15] flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  );
};
