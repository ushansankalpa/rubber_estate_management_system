import React, { useMemo, useState } from 'react';
import {
  Droplets,
  CloudRain,
  TrendingUp,
  Users,
  Plus,
  Truck,
  Wallet,
  Sparkles,
  Package,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { useEstate } from '../context/EstateContext';
import { TankGaugeWidget } from '../components/TankGaugeWidget';
import { NavTab } from '../components/AppLayout';
import {
  formatDateFriendly,
  formatYearMonthLabel,
  getAvailableMonths,
  t,
} from '../i18n/translations';
import {
  calculateMonthlyFinancials,
  calculateMonthlyPayroll,
  calculateTankStock,
  formatRs,
  getCurrentYearMonth,
  getTodayISO,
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

  const payrollRows = useMemo(
    () =>
      calculateMonthlyPayroll(
        selectedMonth,
        db.workers,
        db.dailyLogs,
        db.workerAdjustments,
        db.salaryPayments
      ),
    [selectedMonth, db.workers, db.dailyLogs, db.workerAdjustments, db.salaryPayments]
  );

  // Daily chart data across the selected month
  const dailyTrendData = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const daysCount = new Date(y, m, 0).getDate();
    const logMap = new Map(db.dailyLogs.map((l) => [l.logDate, l]));

    const arr = [];
    for (let d = 1; d <= daysCount; d++) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (selectedMonth === currentYM && iso > todayISO && !logMap.has(iso)) {
        break;
      }
      const log = logMap.get(iso);
      arr.push({
        day: String(d),
        liters: log?.status === 'tapped' ? log.totalLiters : 0,
        workers: log?.status === 'tapped' ? log.attendance.length : 0,
      });
    }
    return arr;
  }, [selectedMonth, db.dailyLogs, currentYM, todayISO]);

  // Worker days worked vertical bar chart (Reference Image 3 style)
  const workerBarData = useMemo(() => {
    return payrollRows.map((r, idx) => ({
      name: r.worker.name.split(' ')[0],
      days: r.daysWorked,
      isTop: idx === 0 || r.daysWorked >= Math.max(...payrollRows.map((x) => x.daysWorked), 1),
    }));
  }, [payrollRows]);

  // Financial overview bars (Owner)
  const financeBarData = useMemo(() => {
    return [
      {
        label: t(lang, 'කිරි', 'Latex'),
        amount: financials.latexNetIncome,
        fill: '#1e6637',
      },
      {
        label: t(lang, 'ඔට්ටපාලු', 'Scrap'),
        amount: financials.scrapIncome,
        fill: '#84cc16',
      },
      {
        label: t(lang, 'වැටුප්', 'Wages'),
        amount: financials.totalLaborCost,
        fill: '#f59e0b',
      },
      {
        label: t(lang, 'වියදම්', 'Costs'),
        amount: financials.otherExpensesTotal,
        fill: '#ef4444',
      },
    ];
  }, [financials, lang]);

  const projectedWithTankProfit =
    selectedMonth === currentYM && tank.currentLiters > 0
      ? financials.netProfit + tank.estimatedGrossValue
      : null;

  const totalRecordedDays =
    financials.tappedDays + financials.rainDays + financials.noTappingDays;
  const tappedPct =
    totalRecordedDays > 0 ? Math.round((financials.tappedDays / totalRecordedDays) * 100) : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Header Row: Title + Primary Forest-Green Pill CTA (Reference Image 2 Pattern) */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#123d22] tracking-tight">
            {t(lang, 'ප්‍රධාන පුවරුව', 'Dashboard')}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
            {formatDateFriendly(todayISO, lang)} •{' '}
            {todayLog
              ? todayLog.status === 'tapped'
                ? t(lang, `අද ${todayLog.totalLiters} L සටහන් කර ඇත`, `Today: ${todayLog.totalLiters} L`)
                : t(lang, 'අද සටහන් කර ඇත', 'Today logged')
              : t(lang, 'අද දත්ත තවම ඇතුළත් කර නැත', 'Today not logged yet')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('daily')}
          className="px-4 py-2.5 rounded-full bg-[#1e6637] hover:bg-[#154d29] text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t(lang, 'අද කිරි දමන්න', 'Add Daily Latex')}</span>
        </button>
      </div>

      {/* Hero Lime Tank Card with Circular Progress Ring (Reference Image 3 Pattern) */}
      <TankGaugeWidget
        lang={lang}
        tank={tank}
        capacityLiters={db.settings.tankCapacityLiters}
        showValue={isOwner}
        onOpenLorry={isOwner ? () => onNavigate('lorry') : undefined}
      />

      {/* Month Filter Bar */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-sm sm:text-base font-extrabold text-[#123d22]">
          {formatYearMonthLabel(selectedMonth, lang)}
        </span>

        <div className="flex items-center gap-1.5">
          {availableMonths.includes('2026-11') &&
            selectedMonth !== '2026-11' &&
            db.dailyLogs.some((l) => l.logDate.startsWith('2026-11')) && (
              <button
                type="button"
                onClick={() => setSelectedMonth('2026-11')}
                className="px-2.5 py-1.5 rounded-full bg-[#e8f6cf] text-[#174d29] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{t(lang, 'නොවැම්බර්', 'Nov')}</span>
              </button>
            )}

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 rounded-full border border-slate-200 bg-white font-extrabold text-xs text-[#123d22] shadow-2xs outline-none cursor-pointer"
          >
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatYearMonthLabel(ym, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2x2 Crisp Mobile KPI Grid (Reference Image 2 Exact Card Anatomy) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* KPI 1: Total Latex */}
        <div
          onClick={() => onNavigate('daily')}
          className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100 cursor-pointer hover:border-emerald-200 transition min-w-0"
        >
          <div className="flex items-start justify-between gap-1.5">
            <span className="text-xs font-bold text-slate-500 leading-snug">
              {t(lang, 'මුළු කිරි එකතුව', 'Total Latex')}
            </span>
            <div className="w-8 h-8 rounded-full bg-[#fff3dc] ring-4 ring-[#fffaf0] text-amber-600 flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#123d22] tracking-tight mt-2 truncate">
            {financials.totalTappedLiters.toLocaleString()} L
          </div>
          <div className="mt-2">
            <span className="inline-block px-2 py-0.5 rounded-full bg-[#e8f8ed] text-[#1a7a3a] text-[10px] sm:text-[11px] font-extrabold truncate max-w-full">
              {t(lang, `දින ${financials.tappedDays} • ${financials.avgLitersPerTappedDay}L/දින`, `${financials.tappedDays}d • ${financials.avgLitersPerTappedDay}L/d`)}
            </span>
          </div>
        </div>

        {/* KPI 2: Rainy Days */}
        <div
          onClick={() => onNavigate('daily')}
          className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100 cursor-pointer hover:border-sky-200 transition min-w-0"
        >
          <div className="flex items-start justify-between gap-1.5">
            <span className="text-xs font-bold text-slate-500 leading-snug">
              {t(lang, 'වැසි දින ගණන', 'Rainy Days')}
            </span>
            <div className="w-8 h-8 rounded-full bg-[#e6f4ff] ring-4 ring-[#f4faff] text-sky-600 flex items-center justify-center shrink-0">
              <CloudRain className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#123d22] tracking-tight mt-2 truncate">
            {financials.rainDays} {t(lang, 'දිනක්', 'Days')}
          </div>
          <div className="mt-2">
            <span className="inline-block px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] sm:text-[11px] font-extrabold truncate max-w-full">
              {t(lang, `නිවාඩු: ${financials.noTappingDays} • කැපූ: ${tappedPct}%`, `Rest: ${financials.noTappingDays} • Tap: ${tappedPct}%`)}
            </span>
          </div>
        </div>

        {/* KPI 3: Worker Wages */}
        <div
          onClick={() => onNavigate('workers')}
          className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100 cursor-pointer hover:border-violet-200 transition min-w-0"
        >
          <div className="flex items-start justify-between gap-1.5">
            <span className="text-xs font-bold text-slate-500 leading-snug">
              {t(lang, 'සේවක වැටුප්', 'Worker Wages')}
            </span>
            <div className="w-8 h-8 rounded-full bg-[#efeaff] ring-4 ring-[#f8f6ff] text-violet-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-extrabold text-[#123d22] tracking-tight mt-2 truncate">
            {formatRs(financials.totalLaborCost)}
          </div>
          <div className="mt-2">
            <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] sm:text-[11px] font-extrabold truncate max-w-full">
              {t(lang, `අත්තිකාරම්: ${formatRs(financials.workerAdvancesGiven)}`, `Adv: ${formatRs(financials.workerAdvancesGiven)}`)}
            </span>
          </div>
        </div>

        {/* KPI 4: Net Profit (Owner) or Scrap Stock (Supervisor) */}
        {isOwner ? (
          <div
            onClick={() => onNavigate('reports')}
            className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100 cursor-pointer hover:border-emerald-200 transition min-w-0"
          >
            <div className="flex items-start justify-between gap-1.5">
              <span className="text-xs font-bold text-slate-500 leading-snug">
                {t(lang, 'ශුද්ධ ලාභය', 'Net Profit')}
              </span>
              <div className="w-8 h-8 rounded-full bg-[#e6f7ec] ring-4 ring-[#f2fbf5] text-[#1e6637] flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div
              className={`text-lg sm:text-2xl font-extrabold tracking-tight mt-2 truncate ${
                financials.netProfit >= 0 ? 'text-[#123d22]' : 'text-rose-600'
              }`}
            >
              {formatRs(financials.netProfit)}
            </div>
            <div className="mt-2">
              {projectedWithTankProfit !== null ? (
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#eef8dc] text-[#17522a] text-[10px] sm:text-[11px] font-extrabold truncate max-w-full">
                  {t(lang, `ටැංකිය සමඟ: ${formatRs(projectedWithTankProfit)}`, `Est: ${formatRs(projectedWithTankProfit)}`)}
                </span>
              ) : (
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#e8f8ed] text-[#1a7a3a] text-[10px] sm:text-[11px] font-extrabold truncate max-w-full">
                  {t(lang, `ආදායම: ${formatRs(financials.totalIncome)}`, `Rev: ${formatRs(financials.totalIncome)}`)}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div
            onClick={() => onNavigate('scrap_expenses')}
            className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100 cursor-pointer min-w-0"
          >
            <div className="flex items-start justify-between gap-1.5">
              <span className="text-xs font-bold text-slate-500 leading-snug">
                {t(lang, 'ඔට්ටපාලු එකතුව', 'Scrap Rubber')}
              </span>
              <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#123d22] tracking-tight mt-2">
              {financials.scrapCollectedKg} kg
            </div>
            <div className="mt-2">
              <span className="inline-block px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-extrabold truncate max-w-full">
                {t(lang, `වියදම්: ${formatRs(financials.otherExpensesTotal)}`, `Costs: ${formatRs(financials.otherExpensesTotal)}`)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Quick Action Pill Strip */}
      <div className={`grid ${isOwner ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-2`}>
        {isOwner && (
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="py-2.5 px-3 rounded-2xl bg-[#123d22] text-[#c4f06b] shadow-2xs flex items-center justify-center gap-1.5 text-xs font-extrabold hover:bg-[#1e6637] transition cursor-pointer"
          >
            <TrendingUp className="w-4 h-4 shrink-0" />
            <span className="truncate">{t(lang, 'සම්පූර්ණ ලාභ වාර්තාව', 'Full P&L Report')}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('lorry')}
          className="py-2.5 px-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#123d22] hover:bg-[#eef8dc] transition cursor-pointer"
        >
          <Truck className="w-4 h-4 text-[#1e6637] shrink-0" />
          <span className="truncate">{t(lang, 'ලොරි බෝලේ', 'Lorry Bole')}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('workers')}
          className="py-2.5 px-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#123d22] hover:bg-[#eef8dc] transition cursor-pointer"
        >
          <Users className="w-4 h-4 text-[#1e6637] shrink-0" />
          <span className="truncate">{t(lang, 'පඩි පත්‍රිකා', 'Payslips')}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('scrap_expenses')}
          className="py-2.5 px-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#123d22] hover:bg-[#eef8dc] transition cursor-pointer"
        >
          <Wallet className="w-4 h-4 text-[#1e6637] shrink-0" />
          <span className="truncate">{t(lang, 'ඔට්ටපාලු/වියදම්', 'Scrap/Costs')}</span>
        </button>
      </div>

      {/* Analytics Card 1: Daily Latex Trend (Reference Image 2 Shipment Analytics Style) */}
      <div className="bg-white rounded-[26px] p-4 sm:p-5 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
            {t(lang, 'දෛනික කිරි අස්වැන්න (Liters)', 'Daily Latex Analytics')}
          </h3>
          <div className="flex items-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 text-[#1e6637] bg-[#e8f8ed] px-2.5 py-0.5 rounded-full">
              ● {t(lang, `කැපූ දින ${financials.tappedDays}`, `${financials.tappedDays} Tapped`)}
            </span>
            <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full">
              ● {t(lang, `වැසි ${financials.rainDays}`, `${financials.rainDays} Rain`)}
            </span>
          </div>
        </div>

        <div className="h-52 sm:h-60 w-full mt-2">
          {dailyTrendData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              {t(lang, 'මෙම මාසයේ තවම දත්ත නොමැත', 'No daily records yet for this month')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrendData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="limeAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#84cc16" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#84cc16" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2ee" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="liters"
                  name={t(lang, 'කිරි ලීටර් (L)', 'Latex (L)')}
                  stroke="#1e6637"
                  strokeWidth={2.5}
                  fill="url(#limeAreaGrad)"
                  dot={{ r: 3, fill: '#84cc16', stroke: '#1e6637', strokeWidth: 1.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Analytics Row 2: Worker Attendance Vertical Lime Bars (Image 3 Statistic Style) + Income/Cost Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className={`${
            isOwner ? 'lg:col-span-6' : 'lg:col-span-12'
          } bg-white rounded-[26px] p-4 sm:p-5 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100`}
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
                {t(lang, 'සේවකයින් වැඩ කළ දින', 'Worker Attendance Days')}
              </h3>
              <p className="text-[11px] text-slate-500">
                {t(lang, 'මස තුළ එක් එක් අය පැමිණි දින ගණන', 'Days worked per tapper')}
              </p>
            </div>
          </div>

          <div className="h-52 w-full">
            {workerBarData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                {t(lang, 'තවම සේවකයින් එක් කර නැත', 'No workers added yet')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workerBarData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2ee" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 700 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="days"
                    name={t(lang, 'වැඩ කළ දින', 'Days')}
                    radius={[10, 10, 10, 10]}
                    barSize={26}
                  >
                    {workerBarData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.isTop ? '#84cc16' : '#c9efb2'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {isOwner && (
          <div className="lg:col-span-6 bg-white rounded-[26px] p-4 sm:p-5 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100">
            <div className="mb-3">
              <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
                {t(lang, 'ආදායම් සහ වියදම් (රු.)', 'Revenue vs. Expenses')}
              </h3>
              <p className="text-[11px] text-slate-500">
                {t(lang, 'කිරි, ඔට්ටපාලු, වැටුප් සහ නඩත්තු වියදම්', 'Latex, scrap, wages & upkeep')}
              </p>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeBarData} margin={{ top: 8, right: 6, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2ee" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 700 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip
                    formatter={(val: number) => formatRs(val)}
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="amount"
                    name={t(lang, 'මුදල', 'Amount')}
                    radius={[10, 10, 10, 10]}
                    barSize={32}
                  >
                    {financeBarData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
