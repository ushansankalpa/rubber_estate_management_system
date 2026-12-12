import React, { useMemo, useState } from 'react';
import { Share as CapShare } from '@capacitor/share';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  Receipt,
  Droplets,
  Printer,
  Share2,
  PieChart as PieIcon,
  BarChart3,
  CheckCircle2,
  Clock,
  Lock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useEstate } from '../context/EstateContext';
import {
  EXPENSE_CATEGORY_LABELS,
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
  round2,
} from '../utils/calculations';
import { ExpenseCategory } from '../types/estate';

const EXPENSE_COLORS: Record<string, string> = {
  salaries: '#1e6637',
  bonuses: '#84cc16',
  ammonia_acid: '#0ea5e9',
  fertilizer: '#f59e0b',
  weeding_labor: '#8b5cf6',
  equipment: '#ec4899',
  transport: '#14b8a6',
  other: '#64748b',
};

export const ReportsDashboardPage: React.FC = () => {
  const { lang, db, user } = useEstate();
  const isOwner = user?.role === 'owner';

  const currentYM = getCurrentYearMonth();

  const availableMonths = useMemo(() => {
    const fromLogs = db.dailyLogs.map((l) => l.logDate.slice(0, 7));
    const fromLorry = db.lorryCollections.map((c) => c.collectionDate.slice(0, 7));
    const fromExp = db.estateExpenses.map((e) => e.expenseDate.slice(0, 7));
    const fromScrap = db.scrapRecords.map((s) => s.recordDate.slice(0, 7));
    return getAvailableMonths([...fromLogs, ...fromLorry, ...fromExp, ...fromScrap]);
  }, [db.dailyLogs, db.lorryCollections, db.estateExpenses, db.scrapRecords]);

  const [scope, setScope] = useState<'monthly' | 'all'>('monthly');
  const [selectedMonth, setSelectedMonth] = useState<string>(
    availableMonths.includes(currentYM) ? currentYM : availableMonths[0]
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

  // Prefix filter: 'YYYY-MM' for monthly, '' for all-time
  const datePrefix = scope === 'monthly' ? selectedMonth : '';

  const report = useMemo(() => {
    const logs = db.dailyLogs.filter((l) => !datePrefix || l.logDate.startsWith(datePrefix));
    const tappedLogs = logs.filter((l) => l.status === 'tapped');
    const rainDays = logs.filter((l) => l.status === 'rain').length;
    const noTappingDays = logs.filter((l) => l.status === 'no_tapping').length;

    const totalTappedLiters = round2(
      tappedLogs.reduce((s, l) => s + Number(l.totalLiters || 0), 0)
    );

    let totalShifts = 0;
    let workerBaseWages = 0;
    for (const log of tappedLogs) {
      for (const att of log.attendance) {
        totalShifts += 1;
        workerBaseWages += Number(att.dailyWageSnapshot || 1500);
      }
    }
    workerBaseWages = round2(workerBaseWages);

    const adjs = db.workerAdjustments.filter(
      (a) => !datePrefix || a.adjustmentDate.startsWith(datePrefix)
    );
    const workerBonuses = round2(
      adjs.filter((a) => a.type === 'bonus').reduce((s, b) => s + Number(b.amount || 0), 0)
    );
    const workerAdvances = round2(
      adjs.filter((a) => a.type === 'advance').reduce((s, a) => s + Number(a.amount || 0), 0)
    );
    const totalLaborCost = round2(workerBaseWages + workerBonuses);
    const netSalaryBalanceAfterAdvances = round2(totalLaborCost - workerAdvances);

    // Lorry income & deductions
    const lorries = db.lorryCollections.filter(
      (c) => !datePrefix || c.collectionDate.startsWith(datePrefix)
    );
    const lorryGrossIncome = round2(
      lorries.reduce((s, c) => s + Number(c.grossAmount || 0), 0)
    );
    const lorryDeductions = round2(
      lorries.reduce(
        (s, c) =>
          s +
          Number(c.ammoniaDeduction || 0) +
          Number(c.transportDeduction || 0) +
          Number(c.otherDeduction || 0),
        0
      )
    );
    const lorryNetIncome = round2(lorries.reduce((s, c) => s + Number(c.netAmount || 0), 0));
    const lorryMeasuredLiters = round2(
      lorries.reduce((s, c) => s + Number(c.lorryMeasuredLiters || 0), 0)
    );
    const lorryDryKg = round2(lorries.reduce((s, c) => s + Number(c.dryRubberKg || 0), 0));

    // Scrap income
    const scraps = db.scrapRecords.filter(
      (r) => !datePrefix || r.recordDate.startsWith(datePrefix)
    );
    const scrapSoldKg = round2(
      scraps
        .filter((r) => r.recordType === 'sold')
        .reduce((s, r) => s + Number(r.weightKg || 0), 0)
    );
    const scrapIncome = round2(
      scraps
        .filter((r) => r.recordType === 'sold')
        .reduce((s, r) => s + Number(r.totalAmount || 0), 0)
    );

    // Estate expenses by category
    const expenses = db.estateExpenses.filter(
      (e) => !datePrefix || e.expenseDate.startsWith(datePrefix)
    );
    const byCategory: Record<ExpenseCategory, number> = {
      ammonia_acid: 0,
      fertilizer: 0,
      weeding_labor: 0,
      equipment: 0,
      transport: 0,
      other: 0,
    };
    for (const exp of expenses) {
      byCategory[exp.category] = round2((byCategory[exp.category] || 0) + Number(exp.amount || 0));
    }
    const otherExpensesTotal = round2(
      expenses.reduce((s, e) => s + Number(e.amount || 0), 0)
    );

    // Totals
    const totalNetIncome = round2(lorryNetIncome + scrapIncome);
    const totalAllExpenses = round2(totalLaborCost + otherExpensesTotal);
    const netProfit = round2(totalNetIncome - totalAllExpenses);
    const profitMarginPct =
      totalNetIncome > 0 ? round2((netProfit / totalNetIncome) * 100) : 0;
    const roiPct =
      totalAllExpenses > 0 ? round2((netProfit / totalAllExpenses) * 100) : 0;

    return {
      tappedDays: tappedLogs.length,
      rainDays,
      noTappingDays,
      totalTappedLiters,
      totalShifts,
      workerBaseWages,
      workerBonuses,
      workerAdvances,
      totalLaborCost,
      netSalaryBalanceAfterAdvances,
      lorryCount: lorries.length,
      lorryGrossIncome,
      lorryDeductions,
      lorryNetIncome,
      lorryMeasuredLiters,
      lorryDryKg,
      scrapSoldKg,
      scrapIncome,
      byCategory,
      otherExpensesTotal,
      totalNetIncome,
      totalAllExpenses,
      netProfit,
      profitMarginPct,
      roiPct,
    };
  }, [
    db.dailyLogs,
    db.workerAdjustments,
    db.lorryCollections,
    db.scrapRecords,
    db.estateExpenses,
    datePrefix,
  ]);

  // Per-worker payroll rows for selected month (when in monthly mode)
  const monthlyPayrollRows = useMemo(() => {
    if (scope !== 'monthly') return [];
    return calculateMonthlyPayroll(
      selectedMonth,
      db.workers,
      db.dailyLogs,
      db.workerAdjustments,
      db.salaryPayments
    );
  }, [scope, selectedMonth, db.workers, db.dailyLogs, db.workerAdjustments, db.salaryPayments]);

  // Multi-month comparison chart (up to 6 most recent months with activity)
  const multiMonthChartData = useMemo(() => {
    const activeMonths = availableMonths
      .filter((ym) => {
        return (
          db.dailyLogs.some((l) => l.logDate.startsWith(ym)) ||
          db.lorryCollections.some((c) => c.collectionDate.startsWith(ym)) ||
          db.estateExpenses.some((e) => e.expenseDate.startsWith(ym)) ||
          db.scrapRecords.some((s) => s.recordDate.startsWith(ym))
        );
      })
      .slice(0, 6)
      .reverse();

    return activeMonths.map((ym) => {
      const f = calculateMonthlyFinancials(
        ym,
        db.dailyLogs,
        db.lorryCollections,
        db.workerAdjustments,
        db.estateExpenses,
        db.scrapRecords
      );
      return {
        month: formatYearMonthLabel(ym, lang).replace(/^\d{4}\s*/, ''),
        income: f.totalIncome,
        expenses: f.totalExpenses,
        profit: f.netProfit,
      };
    });
  }, [
    availableMonths,
    db.dailyLogs,
    db.lorryCollections,
    db.workerAdjustments,
    db.estateExpenses,
    db.scrapRecords,
    lang,
  ]);

  // Expense breakdown pie data
  const expensePieData = useMemo(() => {
    const items: Array<{ name: string; value: number; color: string }> = [];
    if (report.workerBaseWages > 0) {
      items.push({
        name: t(lang, 'සේවක මූලික වැටුප්', 'Base Salaries'),
        value: report.workerBaseWages,
        color: EXPENSE_COLORS.salaries,
      });
    }
    if (report.workerBonuses > 0) {
      items.push({
        name: t(lang, 'සේවක දීමනා', 'Bonuses'),
        value: report.workerBonuses,
        color: EXPENSE_COLORS.bonuses,
      });
    }
    (Object.keys(report.byCategory) as ExpenseCategory[]).forEach((cat) => {
      const val = report.byCategory[cat];
      if (val > 0) {
        items.push({
          name: EXPENSE_CATEGORY_LABELS[cat][lang],
          value: val,
          color: EXPENSE_COLORS[cat] || '#64748b',
        });
      }
    });
    return items;
  }, [report, lang]);

  // Proportional allocation bar percentages
  const allocationPcts = useMemo(() => {
    const base = Math.max(report.totalNetIncome, report.totalAllExpenses, 1);
    const salPct = Math.min(100, Math.round((report.totalLaborCost / base) * 100));
    const othPct = Math.min(100 - salPct, Math.round((report.otherExpensesTotal / base) * 100));
    const profPct =
      report.netProfit > 0 ? Math.max(0, 100 - salPct - othPct) : 0;
    return { salPct, othPct, profPct };
  }, [report]);

  const estimatedWithTank =
    (scope === 'all' || selectedMonth === currentYM) && tank.currentLiters > 0
      ? round2(report.netProfit + tank.estimatedGrossValue)
      : null;

  const periodLabel =
    scope === 'monthly'
      ? formatYearMonthLabel(selectedMonth, lang)
      : t(lang, 'සමස්ත වාර්තාව (All-Time)', 'All-Time Summary');

  const handleShareSummary = async () => {
    const summaryText = [
      `🌿 *${db.settings.estateName} - සම්පූර්ණ ලාභ/වියදම් වාර්තාව*`,
      `📅 කාලසීමාව: *${periodLabel}*`,
      `------------------------`,
      `💧 කැපූ මුළු කිරි: ${report.totalTappedLiters} L (දින ${report.tappedDays} | වැසි දින ${report.rainDays})`,
      `🚛 ශුද්ධ කිරි ආදායම: ${formatRs(report.lorryNetIncome)}`,
      `📦 ඔට්ටපාලු ආදායම: ${formatRs(report.scrapIncome)}`,
      `💵 *මුළු ආදායම: ${formatRs(report.totalNetIncome)}*`,
      `------------------------`,
      `👷 සේවක වැටුප් සහ දීමනා: -${formatRs(report.totalLaborCost)}`,
      `   (දුන් අත්තිකාරම්: ${formatRs(report.workerAdvances)})`,
      `🧾 වත්තේ වෙනත් වියදම්: -${formatRs(report.otherExpensesTotal)}`,
      `📉 *මුළු වියදම: -${formatRs(report.totalAllExpenses)}*`,
      `------------------------`,
      `💰 *පඩි සහ වියදම් ගියාට පසු ශුද්ධ ලාභය: ${formatRs(report.netProfit)}*`,
      `📊 ලාභ ප්‍රතිශතය: ${report.profitMarginPct}% | ROI: ${report.roiPct}%`,
    ].join('\n');

    try {
      const canShare = await CapShare.canShare();
      if (canShare.value) {
        await CapShare.share({
          title: `${db.settings.estateName} - ${periodLabel}`,
          text: summaryText,
        });
        return;
      }
    } catch {
      // fallback to WhatsApp
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(summaryText)}`, '_blank', 'noopener,noreferrer');
  };

  if (!isOwner) {
    return (
      <div className="bg-white rounded-[26px] p-8 text-center space-y-3 border border-slate-100 shadow-xs">
        <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-extrabold text-[#123d22]">
          {t(lang, 'වතු හිමිකරු සඳහා පමණි', 'Estate Owner Access Only')}
        </h2>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          {t(
            lang,
            'සම්පූර්ණ මාසික ආදායම්, වියදම් සහ ශුද්ධ ලාභ වාර්තා බැලිය හැක්කේ වතු හිමිකරු (Owner) ගිණුමට පමණි.',
            'Full profit & loss financial reports are visible only to the Estate Owner account.'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#123d22] tracking-tight">
            {t(lang, 'සම්පූර්ණ වාර්තා සහ ශුද්ධ ලාභය', 'Full P&L Reports Dashboard')}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
            {t(
              lang,
              'පඩි, අත්තිකාරම් සහ සියලු වියදම් ගියාට පසු මාසික ශුද්ධ ලාභය එකම තැනකින්',
              'All-in-one income, salaries, expenses & net profit breakdown'
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShareSummary}
            className="px-3.5 py-2 rounded-full bg-[#1e6637] hover:bg-[#154d29] text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t(lang, 'WhatsApp වාර්තාව', 'Share')}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-full bg-white border border-slate-200 text-[#123d22] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t(lang, 'මුද්‍රණය', 'Print')}</span>
          </button>
        </div>
      </div>

      {/* Period Toggle Bar (Monthly vs All-Time) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white p-2 rounded-full border border-slate-200/80 shadow-2xs no-print">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setScope('monthly')}
            className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
              scope === 'monthly'
                ? 'bg-[#1e6637] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t(lang, 'මාසික වාර්තාව', 'Monthly')}
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
              scope === 'all'
                ? 'bg-[#1e6637] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t(lang, 'සමස්ත වාර්තාව', 'All-Time')}
          </button>
        </div>

        {scope === 'monthly' && (
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-[#eef8dc] text-[#11381e] font-extrabold text-xs outline-none cursor-pointer"
          >
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatYearMonthLabel(ym, lang)}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* HERO NET PROFIT CARD (After All Salaries & Expenses!) */}
      <div className="bg-[#123d22] text-white rounded-[28px] p-5 sm:p-6 shadow-[0_12px_32px_rgba(17,60,33,0.2)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold bg-white/12 text-[#c4f06b] px-3 py-1 rounded-full">
              {report.netProfit >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-rose-300" />
              )}
              {periodLabel} •{' '}
              {t(lang, 'පඩි සහ වියදම් ගියාට පසු ශුද්ධ ලාභය', 'Net Profit After All Costs')}
            </span>

            <div
              className={`text-3xl sm:text-4xl font-extrabold tracking-tight mt-2.5 ${
                report.netProfit >= 0 ? 'text-[#c4f06b]' : 'text-rose-300'
              }`}
            >
              {formatRs(report.netProfit)}
            </div>

            {estimatedWithTank !== null && (
              <div className="mt-1.5 text-xs text-white/80 font-medium">
                💧 {t(lang, 'ටැංකියේ දැනට ඇති කිරි', 'Including current tank')} (
                {tank.currentLiters} L ≈ {formatRs(tank.estimatedGrossValue)}){' '}
                {t(lang, 'සමඟ අනුමාන ලාභය:', '→ Est. Profit:')}{' '}
                <strong className="text-[#c4f06b]">{formatRs(estimatedWithTank)}</strong>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2 text-center">
              <div className="text-[10px] text-white/70 font-bold">
                {t(lang, 'ලාභ ප්‍රතිශතය', 'Margin')}
              </div>
              <div className="text-base font-extrabold text-[#c4f06b]">
                {report.profitMarginPct}%
              </div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2 text-center">
              <div className="text-[10px] text-white/70 font-bold">ROI</div>
              <div className="text-base font-extrabold text-white">{report.roiPct}%</div>
            </div>
          </div>
        </div>

        {/* Visual Stacked Allocation Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="w-full h-3 rounded-full bg-white/15 overflow-hidden flex">
            <div
              className="h-full bg-[#c4f06b] transition-all duration-500"
              style={{ width: `${allocationPcts.profPct}%` }}
            />
            <div
              className="h-full bg-amber-400 transition-all duration-500"
              style={{ width: `${allocationPcts.salPct}%` }}
            />
            <div
              className="h-full bg-rose-400 transition-all duration-500"
              style={{ width: `${allocationPcts.othPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/80 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#c4f06b]" />
              {t(lang, 'ශුද්ධ ලාභය', 'Net Profit')} ({allocationPcts.profPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              {t(lang, 'සේවක වැටුප්', 'Salaries')} ({allocationPcts.salPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              {t(lang, 'වෙනත් වියදම්', 'Other Costs')} ({allocationPcts.othPct}%)
            </span>
          </div>
        </div>
      </div>

      {/* 2x2 Executive Financial KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100">
          <div className="flex items-start justify-between gap-1">
            <span className="text-xs font-bold text-slate-500">
              {t(lang, 'මුළු ආදායම', 'Total Income')}
            </span>
            <div className="w-8 h-8 rounded-full bg-[#e6f7ec] text-[#1e6637] flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-extrabold text-[#123d22] mt-2 truncate">
            {formatRs(report.totalNetIncome)}
          </div>
          <div className="text-[10px] sm:text-[11px] font-bold text-[#1e6637] mt-1 truncate">
            {t(lang, `කිරි: ${formatRs(report.lorryNetIncome)}`, `Latex: ${formatRs(report.lorryNetIncome)}`)}
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100">
          <div className="flex items-start justify-between gap-1">
            <span className="text-xs font-bold text-slate-500">
              {t(lang, 'සේවක වැටුප්', 'Total Salaries')}
            </span>
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-extrabold text-[#123d22] mt-2 truncate">
            {formatRs(report.totalLaborCost)}
          </div>
          <div className="text-[10px] sm:text-[11px] font-bold text-amber-700 mt-1 truncate">
            {t(
              lang,
              `වැඩ මුර ${report.totalShifts} • අත්තිකාරම් ${formatRs(report.workerAdvances)}`,
              `${report.totalShifts} shifts • Adv ${formatRs(report.workerAdvances)}`
            )}
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100">
          <div className="flex items-start justify-between gap-1">
            <span className="text-xs font-bold text-slate-500">
              {t(lang, 'වත්තේ වෙනත් වියදම්', 'Other Expenses')}
            </span>
            <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-extrabold text-[#123d22] mt-2 truncate">
            {formatRs(report.otherExpensesTotal)}
          </div>
          <div className="text-[10px] sm:text-[11px] font-bold text-rose-600 mt-1 truncate">
            {t(
              lang,
              `ලොරි අඩුකිරීම්: ${formatRs(report.lorryDeductions)}`,
              `Lorry ded: ${formatRs(report.lorryDeductions)}`
            )}
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100">
          <div className="flex items-start justify-between gap-1">
            <span className="text-xs font-bold text-slate-500">
              {t(lang, 'මුළු වියදම', 'Total Expenses')}
            </span>
            <div className="w-8 h-8 rounded-full bg-[#efeaff] text-violet-600 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-extrabold text-rose-700 mt-2 truncate">
            {formatRs(report.totalAllExpenses)}
          </div>
          <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 mt-1 truncate">
            {t(lang, 'වැටුප් + වත්තේ වියදම්', 'Salaries + Estate Costs')}
          </div>
        </div>
      </div>

      {/* COMPLETE PROFIT & LOSS STATEMENT (Full P&L Ledger) */}
      <div className="bg-white rounded-[26px] p-4 sm:p-6 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-extrabold text-base sm:text-lg text-[#123d22]">
              {t(lang, 'සම්පූර්ණ ආදායම් හා වියදම් වාර්තාව (P&L Statement)', 'Complete Profit & Loss Statement')}
            </h2>
            <p className="text-[11px] text-slate-500">{periodLabel}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#eef8dc] text-[#174d29] text-[11px] font-extrabold">
            {t(lang, `කැපූ දින ${report.tappedDays} | වැසි ${report.rainDays}`, `${report.tappedDays} Tapped | ${report.rainDays} Rain`)}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* INCOME SECTION */}
          <div className="bg-[#f8faf7] rounded-2xl p-4 space-y-2.5 text-xs sm:text-sm">
            <div className="font-extrabold text-[#1e6637] uppercase tracking-wide text-xs border-b border-slate-200 pb-2">
              1. {t(lang, 'ආදායම් විස්තරය (INCOME)', 'INCOME BREAKDOWN')}
            </div>

            <div className="flex justify-between">
              <span className="text-slate-600">
                {t(
                  lang,
                  `රබර් කිරි දළ ආදායම (${report.lorryDryKg} Dry kg)`,
                  `Gross Latex Income (${report.lorryDryKg} Dry kg)`
                )}
              </span>
              <span className="font-bold text-slate-900">{formatRs(report.lorryGrossIncome)}</span>
            </div>

            <div className="flex justify-between text-rose-600">
              <span>{t(lang, 'ලොරි බිලේ අඩුකිරීම් (ඇමෝනියා/ප්‍රවාහන)', 'Lorry Bill Deductions')}</span>
              <span className="font-bold">-{formatRs(report.lorryDeductions)}</span>
            </div>

            <div className="flex justify-between border-t border-dashed border-slate-200 pt-2">
              <span className="font-bold text-slate-800">
                {t(lang, 'ශුද්ධ රබර් කිරි ආදායම', 'Net Latex Payout')}
              </span>
              <span className="font-extrabold text-[#1e6637]">{formatRs(report.lorryNetIncome)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-600">
                {t(
                  lang,
                  `ඔට්ටපාලු විකුණුම් ආදායම (${report.scrapSoldKg} kg)`,
                  `Scrap Rubber Sales (${report.scrapSoldKg} kg)`
                )}
              </span>
              <span className="font-extrabold text-[#1e6637]">+{formatRs(report.scrapIncome)}</span>
            </div>

            <div className="flex justify-between border-t-2 border-[#1e6637] pt-2.5 text-sm sm:text-base font-extrabold text-[#123d22]">
              <span>{t(lang, 'මුළු ආදායම (Total Income)', 'Total Net Income')}</span>
              <span>{formatRs(report.totalNetIncome)}</span>
            </div>
          </div>

          {/* EXPENSES SECTION */}
          <div className="bg-[#f8faf7] rounded-2xl p-4 space-y-2.5 text-xs sm:text-sm">
            <div className="font-extrabold text-rose-700 uppercase tracking-wide text-xs border-b border-slate-200 pb-2">
              2. {t(lang, 'වියදම් විස්තරය (EXPENSES)', 'EXPENSES BREAKDOWN')}
            </div>

            <div className="flex justify-between">
              <span className="text-slate-600">
                {t(
                  lang,
                  `සේවක මූලික වැටුප් (වැඩ මුර ${report.totalShifts})`,
                  `Worker Base Wages (${report.totalShifts} shifts)`
                )}
              </span>
              <span className="font-bold text-slate-900">{formatRs(report.workerBaseWages)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-600">
                {t(lang, 'සේවක අමතර දීමනා (Bonuses)', 'Worker Bonuses')}
              </span>
              <span className="font-bold text-slate-900">{formatRs(report.workerBonuses)}</span>
            </div>

            <div className="text-[11px] bg-amber-50 text-amber-800 px-3 py-1.5 rounded-xl font-semibold">
              💡 {t(lang, 'මෙයින් දැනට දුන් අත්තිකාරම්:', 'Advances already paid:')}{' '}
              <strong>{formatRs(report.workerAdvances)}</strong> •{' '}
              {t(lang, 'අතට ගෙවීමට ඉතිරි පඩිය:', 'Balance due:')}{' '}
              <strong>{formatRs(report.netSalaryBalanceAfterAdvances)}</strong>
            </div>

            {(Object.keys(report.byCategory) as ExpenseCategory[]).map((cat) => {
              const val = report.byCategory[cat];
              if (val <= 0) return null;
              return (
                <div key={cat} className="flex justify-between">
                  <span className="text-slate-600">{EXPENSE_CATEGORY_LABELS[cat][lang]}</span>
                  <span className="font-bold text-slate-900">{formatRs(val)}</span>
                </div>
              );
            })}

            {report.otherExpensesTotal === 0 && (
              <div className="flex justify-between text-slate-400">
                <span>{t(lang, 'වත්තේ වෙනත් වියදම්', 'Other Estate Expenses')}</span>
                <span>{formatRs(0)}</span>
              </div>
            )}

            <div className="flex justify-between border-t-2 border-rose-600 pt-2.5 text-sm sm:text-base font-extrabold text-rose-700">
              <span>{t(lang, 'මුළු වියදම් එකතුව', 'Total All Expenses')}</span>
              <span>-{formatRs(report.totalAllExpenses)}</span>
            </div>
          </div>
        </div>

        {/* Bottom Net Profit Summary Bar */}
        <div
          className={`rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 ${
            report.netProfit >= 0
              ? 'bg-gradient-to-r from-[#d6f594] to-[#b8e85d] text-[#11381e]'
              : 'bg-rose-50 border border-rose-200 text-rose-900'
          }`}
        >
          <div className="font-extrabold text-sm sm:text-base">
            {t(
              lang,
              'අවසන් ශුද්ධ ලාභය (මුළු ආදායම − මුළු වියදම)',
              'Final Net Profit (Total Income − Total Expenses)'
            )}
          </div>
          <div className="text-xl sm:text-2xl font-extrabold">{formatRs(report.netProfit)}</div>
        </div>
      </div>

      {/* VISUAL CHARTS ROW: Multi-Month Profit Trend + Expense Breakdown Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Multi-Month Comparison Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-[26px] p-4 sm:p-5 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-[#1e6637]" />
            <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
              {t(lang, 'මාසයෙන් මාසය ආදායම්, වියදම් සහ ලාභය', 'Monthly Income, Expenses & Profit')}
            </h3>
          </div>

          <div className="h-60 w-full">
            {multiMonthChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                {t(lang, 'ප්‍රස්තාර පෙන්වීමට තවම දත්ත නොමැත', 'No monthly data yet')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={multiMonthChartData}
                  margin={{ top: 8, right: 6, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2ee" />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fontWeight: 700 }}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: number) => formatRs(val)}
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="income"
                    name={t(lang, 'ආදායම', 'Income')}
                    fill="#1e6637"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="expenses"
                    name={t(lang, 'වියදම', 'Expenses')}
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="profit"
                    name={t(lang, 'ශුද්ධ ලාභය', 'Net Profit')}
                    fill="#84cc16"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Expense Breakdown Donut */}
        <div className="lg:col-span-5 bg-white rounded-[26px] p-4 sm:p-5 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <PieIcon className="w-4 h-4 text-[#1e6637]" />
            <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
              {t(lang, 'වියදම් බෙදී යන ආකාරය', 'Where Expenses Go')}
            </h3>
          </div>

          {expensePieData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              {t(lang, 'මෙම කාලසීමාවේ වියදම් නොමැත', 'No expenses recorded in this period')}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expensePieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={68}
                      paddingAngle={3}
                    >
                      {expensePieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => formatRs(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-1.5 text-xs">
                {expensePieData.map((item, idx) => {
                  const pct =
                    report.totalAllExpenses > 0
                      ? Math.round((item.value / report.totalAllExpenses) * 100)
                      : 0;
                  return (
                    <div key={idx} className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-semibold text-slate-700 truncate">{item.name}</span>
                      </span>
                      <span className="font-extrabold text-[#123d22] shrink-0">
                        {formatRs(item.value)}{' '}
                        <span className="text-[10px] text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Per-Worker Salary Settlement Summary (Monthly Mode) */}
      {scope === 'monthly' && monthlyPayrollRows.length > 0 && (
        <div className="bg-white rounded-[26px] p-4 sm:p-5 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100 space-y-3">
          <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
            {formatYearMonthLabel(selectedMonth, lang)} —{' '}
            {t(lang, 'සේවක වැටුප් සාරාංශය', 'Worker Salary Summary')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {monthlyPayrollRows.map((row) => (
              <div
                key={row.worker.id}
                className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#f8faf7] border border-slate-100 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-extrabold text-[#123d22] truncate">{row.worker.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {t(lang, `දින ${row.daysWorked}`, `${row.daysWorked} days`)} •{' '}
                    {t(lang, 'අත්තිකාරම්:', 'Adv:')} {formatRs(row.totalAdvances)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold text-sm text-[#123d22]">
                    {formatRs(row.netPayable)}
                  </div>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold ${
                      row.isPaid ? 'text-[#1e6637]' : 'text-amber-700'
                    }`}
                  >
                    {row.isPaid ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> {t(lang, 'ගෙවා ඇත', 'Paid')}
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3" /> {t(lang, 'ගෙවීමට ඇත', 'Unpaid')}
                      </>
                    )}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
