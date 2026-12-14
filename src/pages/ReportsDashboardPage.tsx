import React, { useMemo, useState } from 'react';
import { Share as CapShare } from '@capacitor/share';
import {
  Wallet,
  Users,
  Receipt,
  Droplets,
  Printer,
  Share2,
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
  Tooltip,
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
  salaries: '#86d630',
  bonuses: '#cef09e',
  ammonia_acid: '#38bdf8',
  fertilizer: '#fbbf24',
  weeding_labor: '#a78bfa',
  equipment: '#f472b6',
  transport: '#2dd4bf',
  other: '#94a3b8',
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

  const datePrefix = scope === 'monthly' ? selectedMonth : '';

  const report = useMemo(() => {
    const logs = db.dailyLogs.filter((l) => !datePrefix || l.logDate.startsWith(datePrefix));
    const tappedLogs = logs.filter((l) => l.status === 'tapped');
    const rainDays = logs.filter((l) => l.status === 'rain').length;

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
    const lorryPendingIncome = round2(
      lorries
        .filter((c) => c.paymentStatus === 'pending')
        .reduce((s, c) => s + Number(c.netAmount || 0), 0)
    );
    const lorryReceivedIncome = round2(lorryNetIncome - lorryPendingIncome);
    const lorryDryKg = round2(lorries.reduce((s, c) => s + Number(c.dryRubberKg || 0), 0));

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

    const totalNetIncome = round2(lorryNetIncome + scrapIncome);
    const totalAllExpenses = round2(totalLaborCost + otherExpensesTotal);
    const netProfit = round2(totalNetIncome - totalAllExpenses);
    const profitMarginPct =
      totalNetIncome > 0 ? round2((netProfit / totalNetIncome) * 100) : 0;
    const roiPct =
      totalAllExpenses > 0 ? round2((netProfit / totalAllExpenses) * 100) : 0;

    // Calculated income directly from daily collected latex liters (L * defaultFactor * defaultRate)
    const calcDailyDryKg = round2(totalTappedLiters * db.settings.defaultFactor);
    const calcDailyLatexIncome = round2(calcDailyDryKg * db.settings.defaultRatePerKg);
    const calcDailyEstProfit = round2(calcDailyLatexIncome + scrapIncome - totalAllExpenses);

    return {
      tappedDays: tappedLogs.length,
      rainDays,
      totalTappedLiters,
      calcDailyDryKg,
      calcDailyLatexIncome,
      calcDailyEstProfit,
      totalShifts,
      workerBaseWages,
      workerBonuses,
      workerAdvances,
      totalLaborCost,
      netSalaryBalanceAfterAdvances,
      lorryGrossIncome,
      lorryDeductions,
      lorryNetIncome,
      lorryPendingIncome,
      lorryReceivedIncome,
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
    db.settings.defaultFactor,
    db.settings.defaultRatePerKg,
    datePrefix,
  ]);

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

  // Capsule Lime Vertical Bars Chart Data (Reference Screen 2 "Statistic" Style!)
  const capsuleChartData = useMemo(() => {
    const activeMonths = availableMonths
      .filter((ym) => {
        return (
          db.dailyLogs.some((l) => l.logDate.startsWith(ym)) ||
          db.lorryCollections.some((c) => c.collectionDate.startsWith(ym)) ||
          db.estateExpenses.some((e) => e.expenseDate.startsWith(ym))
        );
      })
      .slice(0, 7)
      .reverse();

    const rows = activeMonths.map((ym) => {
      const f = calculateMonthlyFinancials(
        ym,
        db.dailyLogs,
        db.lorryCollections,
        db.workerAdjustments,
        db.estateExpenses,
        db.scrapRecords
      );
      return {
        label: formatYearMonthLabel(ym, lang).replace(/^\d{4}\s*/, '').slice(0, 6),
        income: f.totalIncome,
        expenses: f.totalExpenses,
        profit: Math.max(0, f.netProfit),
        rawProfit: f.netProfit,
      };
    });

    const maxIncome = Math.max(...rows.map((r) => r.income), 1);
    return rows.map((r) => ({ ...r, isPeak: r.income === maxIncome && r.income > 0 }));
  }, [
    availableMonths,
    db.dailyLogs,
    db.lorryCollections,
    db.workerAdjustments,
    db.estateExpenses,
    db.scrapRecords,
    lang,
  ]);

  const expensePieData = useMemo(() => {
    const items: Array<{ name: string; value: number; color: string }> = [];
    if (report.workerBaseWages > 0) {
      items.push({
        name: t(lang, 'සේවක වැටුප්', 'Salaries'),
        value: report.workerBaseWages,
        color: EXPENSE_COLORS.salaries,
      });
    }
    if (report.workerBonuses > 0) {
      items.push({
        name: t(lang, 'දීමනා', 'Bonuses'),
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
          color: EXPENSE_COLORS[cat] || '#94a3b8',
        });
      }
    });
    return items;
  }, [report, lang]);

  const estimatedWithTank =
    (scope === 'all' || selectedMonth === currentYM) && tank.currentLiters > 0
      ? round2(report.netProfit + tank.estimatedGrossValue)
      : null;

  const periodLabel =
    scope === 'monthly'
      ? formatYearMonthLabel(selectedMonth, lang)
      : t(lang, 'සමස්ත වාර්තාව', 'All-Time');

  const handleShareSummary = async () => {
    const summaryText = [
      `🌿 *${db.settings.estateName} - ලාභ/වියදම් වාර්තාව*`,
      `📅 කාලසීමාව: *${periodLabel}*`,
      `------------------------`,
      `💧 කැපූ කිරි: ${report.totalTappedLiters} L (දින ${report.tappedDays})`,
      `🚛 කිරි ආදායම: ${formatRs(report.lorryNetIncome)}`,
      `📦 ඔට්ටපාලු ආදායම: ${formatRs(report.scrapIncome)}`,
      `💵 *මුළු ආදායම: ${formatRs(report.totalNetIncome)}*`,
      `------------------------`,
      `👷 සේවක වැටුප්: -${formatRs(report.totalLaborCost)}`,
      `🧾 වෙනත් වියදම්: -${formatRs(report.otherExpensesTotal)}`,
      `------------------------`,
      `💰 *ශුද්ධ ලාභය: ${formatRs(report.netProfit)}*`,
    ].join('\n');

    try {
      const canShare = await CapShare.canShare();
      if (canShare.value) {
        await CapShare.share({ title: `${db.settings.estateName} - ${periodLabel}`, text: summaryText });
        return;
      }
    } catch {
      // fallback
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(summaryText)}`, '_blank', 'noopener,noreferrer');
  };

  if (!isOwner) {
    return (
      <div className="bg-white rounded-[26px] p-8 text-center space-y-3 shadow-[0_2px_16px_rgba(0,0,0,0.03)]">
        <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-base font-extrabold text-[#141a15]">
          {t(lang, 'වතු හිමිකරු සඳහා පමණි', 'Owner Access Only')}
        </h2>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Minimal Statistic Header (Reference Screen 2 Style) */}
      <div className="flex items-center justify-between gap-2 no-print">
        <h1 className="text-xl font-extrabold text-[#141a15] tracking-tight">
          {t(lang, 'සම්පූර්ණ වාර්තා', 'Statistics & P&L')}
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShareSummary}
            title={t(lang, 'WhatsApp යවන්න', 'Share')}
            className="w-9 h-9 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.04)] text-[#141a15] hover:bg-[#d8f59d] flex items-center justify-center cursor-pointer transition"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            title={t(lang, 'මුද්‍රණය', 'Print')}
            className="w-9 h-9 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.04)] text-[#141a15] hover:bg-[#d8f59d] flex items-center justify-center cursor-pointer transition"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Period Toggle Pill Bar */}
      <div className="flex items-center justify-between gap-2 bg-white p-1.5 rounded-full shadow-[0_2px_14px_rgba(0,0,0,0.03)] no-print">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setScope('monthly')}
            className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
              scope === 'monthly' ? 'bg-[#d8f59d] text-[#141a15]' : 'text-slate-500'
            }`}
          >
            {t(lang, 'මාසික', 'Monthly')}
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
              scope === 'all' ? 'bg-[#d8f59d] text-[#141a15]' : 'text-slate-500'
            }`}
          >
            {t(lang, 'සමස්ත', 'All-Time')}
          </button>
        </div>

        {scope === 'monthly' && (
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-[#f6f7f6] font-extrabold text-xs text-[#141a15] outline-none cursor-pointer"
          >
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatYearMonthLabel(ym, lang)}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* HERO STATISTIC CARD (Reference Screen 2 "Calories 1250 Kcal" + Capsule Lime Bars!) */}
      <div className="bg-white rounded-[28px] p-5 shadow-[0_2px_16px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-400">
              {t(lang, 'පඩි සහ වියදම් ගියාට පසු ශුද්ධ ලාභය', 'Net Profit After All Costs')}
            </div>
            <div
              className={`text-3xl sm:text-4xl font-extrabold tracking-tight mt-0.5 ${
                report.netProfit >= 0 ? 'text-[#141a15]' : 'text-rose-600'
              }`}
            >
              {formatRs(report.netProfit)}
            </div>
          </div>

          <div className="text-right">
            <span className="inline-block px-3 py-1 rounded-full bg-[#d8f59d] text-[#141a15] text-xs font-extrabold">
              ROI {report.roiPct}% • {report.profitMarginPct}%
            </span>
            {estimatedWithTank !== null && (
              <div className="text-[11px] font-semibold text-slate-500 mt-1">
                {t(lang, 'ටැංකිය සමඟ:', 'With Tank:')}{' '}
                <strong className="text-[#141a15]">{formatRs(estimatedWithTank)}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Calculated Income from Daily Collected Latex Strip */}
        <div className="grid grid-cols-2 gap-2.5 bg-[#f6f7f6] p-3 rounded-2xl text-xs">
          <div>
            <div className="text-[10px] font-bold text-slate-400">
              {t(
                lang,
                `දිනපතා ගෙනා කිරි (${report.totalTappedLiters}L) ගණනය කළ ආදායම`,
                `Calculated Daily Latex Income (${report.totalTappedLiters}L)`
              )}
            </div>
            <div className="text-base font-extrabold text-[#141a15] mt-0.5">
              {formatRs(report.calcDailyLatexIncome)}
            </div>
            <div className="text-[10px] text-slate-500">
              {report.calcDailyDryKg} kg × රු. {db.settings.defaultRatePerKg}
            </div>
          </div>

          <div className="bg-[#eef8dc] rounded-xl p-2.5">
            <div className="text-[10px] font-bold text-[#2d401c]">
              {t(lang, 'ගණනය කළ අනුමාන ශුද්ධ ලාභය', 'Calculated Est. Net Profit')}
            </div>
            <div
              className={`text-base font-extrabold mt-0.5 ${
                report.calcDailyEstProfit >= 0 ? 'text-[#141a15]' : 'text-rose-600'
              }`}
            >
              {formatRs(report.calcDailyEstProfit)}
            </div>
            <div className="text-[10px] text-[#2d401c]/75">
              {t(lang, 'පඩි සහ වියදම් අඩු කළ පසු', 'After salaries & expenses')}
            </div>
          </div>
        </div>

        {/* Capsule Lime Vertical Bar Chart with Soft Gray Tracks (Reference Screen 2 Exact Look!) */}
        <div className="h-52 w-full pt-2">
          {capsuleChartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              {t(lang, 'ප්‍රස්තාර පෙන්වීමට තවම දත්ත නොමැත', 'No monthly records yet')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={capsuleChartData}
                margin={{ top: 8, right: 4, left: -16, bottom: 0 }}
              >
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip
                  formatter={(val: number) => formatRs(val)}
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{
                    borderRadius: '16px',
                    border: 'none',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="income"
                  name={t(lang, 'ආදායම', 'Income')}
                  radius={[10, 10, 10, 10]}
                  barSize={18}
                  background={{ fill: '#f3f4f3', radius: 10 }}
                >
                  {capsuleChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.isPeak ? '#86d630' : '#cef09e'} />
                  ))}
                </Bar>
                <Bar
                  dataKey="expenses"
                  name={t(lang, 'මුළු වියදම', 'Expenses')}
                  fill="#141a15"
                  radius={[10, 10, 10, 10]}
                  barSize={12}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 2x2 Minimal Financial Stat Cards (Reference Screen 2 Bottom Grid Style) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#eef8dc] text-[#67b824] flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-500 truncate">
              {t(lang, 'මුළු ආදායම', 'Total Income')}
            </span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#141a15] mt-3 truncate">
            {formatRs(report.totalNetIncome)}
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-500 truncate">
              {t(lang, 'සේවක වැටුප්', 'Salaries')}
            </span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#141a15] mt-3 truncate">
            {formatRs(report.totalLaborCost)}
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-500 truncate">
              {t(lang, 'වෙනත් වියදම්', 'Other Costs')}
            </span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#141a15] mt-3 truncate">
            {formatRs(report.otherExpensesTotal)}
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-violet-50 text-violet-500 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-500 truncate">
              {t(lang, 'මුළු වියදම', 'Total Costs')}
            </span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-rose-600 mt-3 truncate">
            {formatRs(report.totalAllExpenses)}
          </div>
        </div>
      </div>

      {/* Complete Profit & Loss Breakdown Ledger */}
      <div className="bg-white rounded-[28px] p-5 shadow-[0_2px_16px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-base text-[#141a15]">
            {t(lang, 'ආදායම් සහ වියදම් විස්තරය', 'Profit & Loss Ledger')}
          </h2>
          <span className="text-xs font-bold text-slate-400">{periodLabel}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs sm:text-sm">
          {/* Income */}
          <div className="bg-[#f6f7f6] rounded-2xl p-4 space-y-2">
            <div className="text-xs font-extrabold text-[#5ea81e] uppercase">
              {t(lang, 'ආදායම් (Income)', 'Income')}
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                {t(lang, `රබර් කිරි දළ (${report.lorryDryKg} kg)`, `Gross Latex (${report.lorryDryKg} kg)`)}
              </span>
              <span className="font-bold">{formatRs(report.lorryGrossIncome)}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>{t(lang, 'ලොරි අඩුකිරීම්', 'Lorry Deductions')}</span>
              <span className="font-bold">-{formatRs(report.lorryDeductions)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                {t(lang, `ඔට්ටපාලු (${report.scrapSoldKg} kg)`, `Scrap (${report.scrapSoldKg} kg)`)}
              </span>
              <span className="font-bold">+{formatRs(report.scrapIncome)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold text-[#141a15]">
              <span>{t(lang, 'මුළු ආදායම', 'Total Income')}</span>
              <span>{formatRs(report.totalNetIncome)}</span>
            </div>
          </div>

          {/* Expenses */}
          <div className="bg-[#f6f7f6] rounded-2xl p-4 space-y-2">
            <div className="text-xs font-extrabold text-rose-600 uppercase">
              {t(lang, 'වියදම් (Expenses)', 'Expenses')}
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                {t(lang, `සේවක වැටුප් (මුර ${report.totalShifts})`, `Base Wages (${report.totalShifts})`)}
              </span>
              <span className="font-bold">{formatRs(report.workerBaseWages)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">{t(lang, 'සේවක දීමනා', 'Bonuses')}</span>
              <span className="font-bold">{formatRs(report.workerBonuses)}</span>
            </div>
            <div className="text-[11px] text-slate-500">
              ({t(lang, 'දුන් අත්තිකාරම්:', 'Advances paid:')} {formatRs(report.workerAdvances)} •{' '}
              {t(lang, 'ඉතිරි පඩිය:', 'Balance:')} {formatRs(report.netSalaryBalanceAfterAdvances)})
            </div>

            {(Object.keys(report.byCategory) as ExpenseCategory[]).map((cat) => {
              const val = report.byCategory[cat];
              if (val <= 0) return null;
              return (
                <div key={cat} className="flex justify-between">
                  <span className="text-slate-600">{EXPENSE_CATEGORY_LABELS[cat][lang]}</span>
                  <span className="font-bold">{formatRs(val)}</span>
                </div>
              );
            })}

            <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold text-rose-600">
              <span>{t(lang, 'මුළු වියදම', 'Total Expenses')}</span>
              <span>-{formatRs(report.totalAllExpenses)}</span>
            </div>
          </div>
        </div>

        {/* Clean Soft Lime Bottom Line */}
        <div
          className={`rounded-2xl p-4 flex items-center justify-between ${
            report.netProfit >= 0 ? 'bg-[#d8f59d] text-[#141a15]' : 'bg-rose-50 text-rose-800'
          }`}
        >
          <span className="font-extrabold text-sm">
            {t(lang, 'අවසන් ශුද්ධ ලාභය', 'Final Net Profit')}
          </span>
          <span className="text-xl font-extrabold">{formatRs(report.netProfit)}</span>
        </div>

        {/* Month-End Cash Settlement Breakdown (Company Pending vs Salaries Due) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
          <div className="bg-[#f6f7f6] rounded-2xl p-3">
            <div className="text-[11px] font-semibold text-slate-500">
              {t(lang, 'ලොරියෙන් මාස අන්තිමේ ලැබීමට ඇත', 'Pending Lorry Payout')}
            </div>
            <div className="text-base font-extrabold text-amber-700 mt-0.5">
              {formatRs(report.lorryPendingIncome)}
            </div>
            <div className="text-[10px] text-slate-400">
              {t(lang, 'දැනට ලැබුණු:', 'Received:')} {formatRs(report.lorryReceivedIncome)}
            </div>
          </div>

          <div className="bg-[#f6f7f6] rounded-2xl p-3">
            <div className="text-[11px] font-semibold text-slate-500">
              {t(lang, 'මාස අන්තිමේ සේවක ඉතිරි පඩිය', 'Month-End Salaries Due')}
            </div>
            <div className="text-base font-extrabold text-[#141a15] mt-0.5">
              {formatRs(report.netSalaryBalanceAfterAdvances)}
            </div>
            <div className="text-[10px] text-slate-400">
              {t(lang, 'අත්තිකාරම් අඩු කළ පසු', 'After advances deducted')}
            </div>
          </div>

          <div className="bg-[#eef8dc] rounded-2xl p-3">
            <div className="text-[11px] font-semibold text-[#2d401c]">
              {t(lang, 'මාස අන්තිම අතේ ඉතිරි මුදල', 'Month-End Cash Balance')}
            </div>
            <div className="text-base font-extrabold text-[#141a15] mt-0.5">
              {formatRs(round2(report.lorryNetIncome - report.netSalaryBalanceAfterAdvances))}
            </div>
            <div className="text-[10px] text-[#2d401c]/75">
              {t(lang, 'ලොරි මුදල − ඉතිරි සේවක පඩි', 'Lorry payout − due salaries')}
            </div>
          </div>
        </div>
      </div>

      {/* Expense Donut + Worker Salary Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white rounded-[28px] p-5 shadow-[0_2px_16px_rgba(0,0,0,0.03)] space-y-3">
          <h3 className="font-extrabold text-sm text-[#141a15]">
            {t(lang, 'වියදම් බෙදී යන ආකාරය', 'Expense Breakdown')}
          </h3>

          {expensePieData.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              {t(lang, 'වියදම් නොමැත', 'No expenses')}
            </div>
          ) : (
            <>
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expensePieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={64}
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
                {expensePieData.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-slate-600 truncate">{item.name}</span>
                    </span>
                    <span className="font-extrabold text-[#141a15] shrink-0">
                      {formatRs(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {scope === 'monthly' && (
          <div className="lg:col-span-7 bg-white rounded-[28px] p-5 shadow-[0_2px_16px_rgba(0,0,0,0.03)] space-y-3">
            <h3 className="font-extrabold text-sm text-[#141a15]">
              {t(lang, 'සේවක වැටුප් තත්ත්වය', 'Worker Salary Status')}
            </h3>
            {monthlyPayrollRows.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                {t(lang, 'සේවකයින් එක් කර නැත', 'No workers added yet')}
              </div>
            ) : (
              <div className="space-y-2">
                {monthlyPayrollRows.map((row) => (
                  <div
                    key={row.worker.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#f6f7f6] text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-[#141a15] truncate">
                        {row.worker.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {t(lang, `දින ${row.daysWorked}`, `${row.daysWorked}d`)} •{' '}
                        {t(lang, 'අත්තිකාරම්:', 'Adv:')} {formatRs(row.totalAdvances)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-sm text-[#141a15]">
                        {formatRs(row.netPayable)}
                      </div>
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                          row.isPaid ? 'text-[#5ea81e]' : 'text-amber-600'
                        }`}
                      >
                        {row.isPaid ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> {t(lang, 'ගෙවා ඇත', 'Paid')}
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" /> {t(lang, 'ගෙවීමට', 'Due')}
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
