import React, { useMemo, useState } from 'react';
import {
  Droplets,
  CloudRain,
  TrendingUp,
  Users,
  ArrowRight,
  PlusCircle,
  Truck,
  Wallet,
  Sparkles,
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
  PieChart,
  Pie,
  Cell,
  Legend,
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
        isRain: log?.status === 'rain' ? 1 : 0,
      });
    }
    return arr;
  }, [selectedMonth, db.dailyLogs, currentYM, todayISO]);

  // Pie chart: Tapped vs Rain vs Holiday
  const dayTypePieData = useMemo(() => {
    return [
      {
        name: t(lang, 'කිරි කැපූ දින', 'Tapped Days'),
        value: financials.tappedDays,
        color: '#059669',
      },
      {
        name: t(lang, 'වැසි දින', 'Rainy Days'),
        value: financials.rainDays,
        color: '#0284c7',
      },
      {
        name: t(lang, 'නිවාඩු / වෙනත්', 'Rest Days'),
        value: financials.noTappingDays,
        color: '#f59e0b',
      },
    ].filter((d) => d.value > 0);
  }, [financials, lang]);

  // Worker days worked bar chart
  const workerBarData = useMemo(() => {
    return payrollRows.map((r) => ({
      name: r.worker.name.split(' ')[0],
      days: r.daysWorked,
      netPay: r.netPayable,
    }));
  }, [payrollRows]);

  // Financial overview bars (Owner)
  const financeBarData = useMemo(() => {
    return [
      {
        label: t(lang, 'කිරි ආදායම', 'Latex Income'),
        amount: financials.latexNetIncome,
        fill: '#059669',
      },
      {
        label: t(lang, 'ඔට්ටපාලු', 'Scrap Sales'),
        amount: financials.scrapIncome,
        fill: '#d97706',
      },
      {
        label: t(lang, 'සේවක වැටුප්', 'Worker Wages'),
        amount: financials.totalLaborCost,
        fill: '#2563eb',
      },
      {
        label: t(lang, 'වෙනත් වියදම්', 'Other Costs'),
        amount: financials.otherExpensesTotal,
        fill: '#e11d48',
      },
    ];
  }, [financials, lang]);

  // If viewing current month and lorry hasn't come yet, calculate projected profit including tank value
  const projectedWithTankProfit =
    selectedMonth === currentYM && tank.currentLiters > 0
      ? financials.netProfit + tank.estimatedGrossValue
      : null;

  return (
    <div className="space-y-6">
      {/* Today's Action Status Banner */}
      <div
        className={`rounded-3xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          todayLog
            ? 'bg-emerald-50/90 border-emerald-200'
            : 'bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border-amber-300'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              todayLog ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
            }`}
          >
            {todayLog?.status === 'rain' ? (
              <CloudRain className="w-6 h-6" />
            ) : (
              <Droplets className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              {t(lang, 'අද දිනයේ තත්ත්වය', 'Today’s Status')} — {formatDateFriendly(todayISO, lang)}
            </div>
            {todayLog ? (
              <div className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
                {todayLog.status === 'tapped'
                  ? t(
                      lang,
                      `✓ අද කිරි ලීටර් ${todayLog.totalLiters} L ක් කැපුවා (සේවකයින් ${todayLog.attendance.length} දෙනයි)`,
                      `✓ Today recorded: ${todayLog.totalLiters} L (${todayLog.attendance.length} workers)`
                    )
                  : todayLog.status === 'rain'
                  ? t(
                      lang,
                      '🌧️ අද වැසි දිනයක් ලෙස සටහන් කර ඇත (කිරි කැපුවේ නැත)',
                      '🌧️ Marked as Rainy Day (No tapping)'
                    )
                  : t(lang, '☀️ අද නිවාඩු දිනයක් ලෙස සටහන් කර ඇත', '☀️ Marked as Rest/Holiday')}
              </div>
            ) : (
              <div className="text-sm sm:text-base font-extrabold text-amber-950 mt-0.5">
                {t(
                  lang,
                  'අද දවසේ කිරි කැපූ දත්ත හෝ වැසි තත්ත්වය තවම ඇතුළත් කර නැත!',
                  'Today’s latex & worker attendance has not been entered yet!'
                )}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('daily')}
          className={`self-start sm:self-auto px-4 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 transition cursor-pointer shrink-0 ${
            todayLog
              ? 'bg-white text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
              : 'bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          {todayLog
            ? t(lang, 'අද සටහන බලන්න / වෙනස් කරන්න', 'View / Edit Today')
            : t(lang, 'අද කිරි දත්ත ඇතුළත් කරන්න', 'Enter Today’s Latex')}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('daily')}
          className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500 flex items-center gap-3 text-left transition cursor-pointer shadow-2xs"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Droplets className="w-5 h-5" />
          </div>
          <div className="font-extrabold text-xs sm:text-sm text-slate-800">
            {t(lang, 'දෛනික කිරි දමන්න', 'Add Daily Latex')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('lorry')}
          className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500 flex items-center gap-3 text-left transition cursor-pointer shadow-2xs"
        >
          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div className="font-extrabold text-xs sm:text-sm text-slate-800">
            {t(lang, 'ලොරි බෝලේ ගණනය', 'Lorry & Bole')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('workers')}
          className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500 flex items-center gap-3 text-left transition cursor-pointer shadow-2xs"
        >
          <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="font-extrabold text-xs sm:text-sm text-slate-800">
            {t(lang, 'වැටුප් / අත්තිකාරම්', 'Pay & Advances')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('scrap_expenses')}
          className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500 flex items-center gap-3 text-left transition cursor-pointer shadow-2xs"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="font-extrabold text-xs sm:text-sm text-slate-800">
            {t(lang, 'ඔට්ටපාලු / වියදම්', 'Scrap & Expenses')}
          </div>
        </button>
      </div>

      {/* Live Latex Storage Tank Widget */}
      <TankGaugeWidget
        lang={lang}
        tank={tank}
        capacityLiters={db.settings.tankCapacityLiters}
        showValue={isOwner}
        onOpenLorry={isOwner ? () => onNavigate('lorry') : undefined}
      />

      {/* Month Filter Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            {t(
              lang,
              `${formatYearMonthLabel(selectedMonth, lang)} - මාසික සාරාංශය සහ ප්‍රස්තාර`,
              `${formatYearMonthLabel(selectedMonth, lang)} - Monthly Analytics`
            )}
          </h2>
          <p className="text-xs text-slate-500">
            {t(
              lang,
              'පසුගිය මාසයේ සම්පූර්ණ වාර්තාව බැලීමට මාසය මාරු කරන්න (උදා: 2026 නොවැම්බර්)',
              'Switch months anytime to compare complete monthly lorry payouts and worker wages'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableMonths.includes('2026-11') && selectedMonth !== '2026-11' && (
            <button
              type="button"
              onClick={() => setSelectedMonth('2026-11')}
              className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:bg-emerald-100"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t(lang, 'නොවැම්බර් සම්පූර්ණ මාසය බලන්න', 'View Full Nov 2026')}
            </button>
          )}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 rounded-xl border-2 border-emerald-600 bg-white font-extrabold text-sm text-emerald-950 outline-none cursor-pointer"
          >
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatYearMonthLabel(ym, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Monthly KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t(lang, 'මාසයේ මුළු කිරි එකතුව', 'Total Latex Tapped')}</span>
            <Droplets className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {financials.totalTappedLiters.toLocaleString()} L
          </div>
          <div className="text-xs text-emerald-700 font-semibold mt-1">
            {t(lang, 'කිරි කැපූ දින:', 'Tapped days:')} {financials.tappedDays} •{' '}
            {t(lang, 'දිනකට:', 'Avg:')} {financials.avgLitersPerTappedDay} L
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t(lang, 'වැසි දින සහ කාලගුණය', 'Rainy & Non-Tapping Days')}</span>
            <CloudRain className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-sky-900 mt-1.5">
            {financials.rainDays} {t(lang, 'දිනක් (වැසි)', 'Rainy Days')}
          </div>
          <div className="text-xs text-slate-500 font-medium mt-1">
            {t(lang, 'නිවාඩු දින:', 'Rest/Holidays:')} {financials.noTappingDays}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t(lang, 'සේවක වැටුප් වියදම', 'Accrued Worker Wages')}</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {formatRs(financials.totalLaborCost)}
          </div>
          <div className="text-xs text-amber-700 font-semibold mt-1">
            {t(lang, 'දුන් අත්තිකාරම්:', 'Advances paid:')}{' '}
            {formatRs(financials.workerAdvancesGiven)}
          </div>
        </div>

        {isOwner ? (
          <div
            className={`rounded-2xl p-4 shadow-2xs border ${
              financials.netProfit >= 0
                ? 'bg-emerald-900 text-white border-emerald-800'
                : 'bg-white text-slate-900 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold opacity-85">
              <span>{t(lang, 'මාසයේ ශුද්ධ ලාභය (Net Profit)', 'Monthly Net Profit')}</span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="text-2xl font-extrabold mt-1.5">
              {formatRs(financials.netProfit)}
            </div>
            {projectedWithTankProfit !== null ? (
              <div className="text-[11px] text-emerald-700 font-bold mt-1">
                {t(lang, 'ටැංකියේ කිරි සමඟ අනුමාන ලාභය:', 'Est. incl. tank latex:')}{' '}
                {formatRs(projectedWithTankProfit)}
              </div>
            ) : (
              <div className="text-xs opacity-85 mt-1">
                {t(lang, 'මුළු ආදායම:', 'Revenue:')} {formatRs(financials.totalIncome)}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-xs font-bold text-slate-500">
              {t(lang, 'මස තුළ ඔට්ටපාලු එකතුව', 'Scrap Collected This Month')}
            </div>
            <div className="text-2xl font-extrabold text-amber-900 mt-1.5">
              {financials.scrapCollectedKg} kg
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {t(lang, 'වෙනත් වියදම්:', 'Expenses:')} {formatRs(financials.otherExpensesTotal)}
            </div>
          </div>
        )}
      </div>

      {/* Charts Row 1: Daily Latex Trend + Weather Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-extrabold text-base text-slate-900">
            {t(lang, 'දෛනික කිරි ලීටර් ප්‍රමාණය (දිනය අනුව)', 'Daily Latex Yield Trend (Liters)')}
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            {t(
              lang,
              'එක් එක් දිනයේ කැපූ කිරි ලීටර් ගණන (0 L දින = වැසි හෝ නිවාඩු දින)',
              'Daily liters collected across the month (0 L indicates rainy or rest days)'
            )}
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrendData}>
                <defs>
                  <linearGradient id="latexGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="liters"
                  name={t(lang, 'කිරි ලීටර් (L)', 'Latex (L)')}
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#latexGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-extrabold text-base text-slate-900">
            {t(lang, 'කිරි කැපූ දින සහ වැසි දින', 'Tapping vs. Rainy Days')}
          </h3>
          <p className="text-xs text-slate-500 mb-2">
            {t(lang, 'මාසයේ දින බෙදී ගිය ආකාරය', 'Breakdown of recorded days in month')}
          </p>
          <div className="h-64 w-full">
            {dayTypePieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                {t(lang, 'දත්ත නොමැත', 'No days recorded')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dayTypePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {dayTypePieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Worker Attendance Leaderboard + Owner Income/Expense Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className={`${
            isOwner ? 'lg:col-span-6' : 'lg:col-span-12'
          } bg-white rounded-3xl border border-slate-200 shadow-sm p-5`}
        >
          <h3 className="font-extrabold text-base text-slate-900">
            {t(lang, 'එක් එක් සේවකයා වැඩ කළ දින ගණන', 'Days Worked per Worker')}
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            {t(
              lang,
              'මාසය තුළ එක් එක් කිරි කපන්නා පැමිණි දින සංඛ්‍යාව',
              'Total attendance days per tapper in the selected month'
            )}
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workerBarData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={85} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="days"
                  name={t(lang, 'වැඩ කළ දින', 'Days Worked')}
                  fill="#0d9488"
                  radius={[0, 8, 8, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {isOwner && (
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-extrabold text-base text-slate-900">
              {t(lang, 'ආදායම් සහ වියදම් සංසන්දනය (රු.)', 'Monthly Income vs. Costs (Rs.)')}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {t(
                lang,
                'කිරි ලොරි ආදායම, ඔට්ටපාලු, සේවක වැටුප් සහ වතු නඩත්තු වියදම්',
                'Latex payouts, scrap sales, worker wages, and estate maintenance expenses'
              )}
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeBarData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: number) => formatRs(val)} />
                  <Bar
                    dataKey="amount"
                    name={t(lang, 'මුදල (රු.)', 'Amount (Rs.)')}
                    radius={[8, 8, 0, 0]}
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
