import React, { useMemo, useState } from 'react';
import { Share as CapShare } from '@capacitor/share';
import {
  Users,
  Plus,
  FileText,
  CheckCircle2,
  Printer,
  Share2,
  X,
  Edit3,
  Trash2,
  HandCoins,
  Award,
  Copy,
  CalendarDays,
  History,
  Banknote,
} from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import {
  formatDateFriendly,
  formatYearMonthLabel,
  getAvailableMonths,
  t,
} from '../i18n/translations';
import {
  calculateMonthlyPayroll,
  formatRs,
  getCurrentYearMonth,
  getTodayISO,
  round2,
  WorkerMonthlyPayrollRow,
} from '../utils/calculations';
import { AdjustmentType, Worker } from '../types/estate';

type SubView = 'payroll' | 'adjustments' | 'grid' | 'history';

export const WorkersPayrollPage: React.FC = () => {
  const {
    lang,
    db,
    user,
    upsertWorker,
    deleteWorker,
    addWorkerAdjustment,
    deleteWorkerAdjustment,
    markSalaryPaid,
  } = useEstate();

  const isOwner = user?.role === 'owner';

  const availableMonths = useMemo(() => {
    const extra = db.dailyLogs.map((l) => l.logDate.slice(0, 7));
    const fromPay = db.salaryPayments.map((p) => p.yearMonth);
    return getAvailableMonths([...extra, ...fromPay]);
  }, [db.dailyLogs, db.salaryPayments]);

  const [selectedMonth, setSelectedMonth] = useState<string>(
    availableMonths.includes(getCurrentYearMonth()) ? getCurrentYearMonth() : availableMonths[0]
  );
  const [subView, setSubView] = useState<SubView>('payroll');

  // Adjustment form
  const [adjWorkerId, setAdjWorkerId] = useState<string>(db.workers[0]?.id ?? '');
  const [adjType, setAdjType] = useState<AdjustmentType>('advance');
  const [adjDate, setAdjDate] = useState<string>(getTodayISO());
  const [adjAmount, setAdjAmount] = useState<string>('');
  const [adjReason, setAdjReason] = useState<string>('');

  // Worker modal
  const [showWorkerForm, setShowWorkerForm] = useState<boolean>(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [wName, setWName] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wRate, setWRate] = useState(String(db.settings.defaultDailyWage || 1500));
  const [wNotes, setWNotes] = useState('');
  const [wActive, setWActive] = useState(true);

  // Payment Confirmation Modal
  const [payingRow, setPayingRow] = useState<WorkerMonthlyPayrollRow | null>(null);
  const [payAmount, setPayAmount] = useState<string>('');
  const [payDate, setPayDate] = useState<string>(getTodayISO());
  const [payNote, setPayNote] = useState<string>('');

  // Payslip modal
  const [payslipRow, setPayslipRow] = useState<WorkerMonthlyPayrollRow | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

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

  const daysInSelectedMonth = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const totalDays = new Date(y, m, 0).getDate();
    const logByDate = new Map(db.dailyLogs.map((l) => [l.logDate, l]));
    return Array.from({ length: totalDays }, (_, idx) => {
      const d = idx + 1;
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return { day: d, iso, log: logByDate.get(iso) };
    });
  }, [selectedMonth, db.dailyLogs]);

  const monthAdjustments = useMemo(
    () =>
      db.workerAdjustments
        .filter((a) => a.adjustmentDate.startsWith(selectedMonth))
        .sort((a, b) => b.adjustmentDate.localeCompare(a.adjustmentDate)),
    [db.workerAdjustments, selectedMonth]
  );

  const totals = useMemo(() => {
    return payrollRows.reduce(
      (acc, r) => {
        const paidAmt = r.isPaid
          ? Number(r.paymentRecord?.paidAmount ?? r.netPayable)
          : 0;
        const unpaidAmt = r.isPaid ? 0 : Math.max(0, r.netPayable);
        return {
          totalDaysWorked: acc.totalDaysWorked + r.daysWorked,
          basePay: round2(acc.basePay + r.basePay),
          bonus: round2(acc.bonus + r.totalBonus),
          advances: round2(acc.advances + r.totalAdvances),
          netPayable: round2(acc.netPayable + r.netPayable),
          paidTotal: round2(acc.paidTotal + paidAmt),
          unpaidTotal: round2(acc.unpaidTotal + unpaidAmt),
          paidWorkersCount: acc.paidWorkersCount + (r.isPaid ? 1 : 0),
          activePayableWorkers: acc.activePayableWorkers + (r.daysWorked > 0 || r.netPayable > 0 ? 1 : 0),
        };
      },
      {
        totalDaysWorked: 0,
        basePay: 0,
        bonus: 0,
        advances: 0,
        netPayable: 0,
        paidTotal: 0,
        unpaidTotal: 0,
        paidWorkersCount: 0,
        activePayableWorkers: 0,
      }
    );
  }, [payrollRows]);

  // All-time worker stats & payment history
  const lifetimeStats = useMemo(() => {
    return db.workers.map((w) => {
      let totalDays = 0;
      for (const log of db.dailyLogs) {
        if (log.status === 'tapped' && log.attendance.some((a) => a.workerId === w.id)) {
          totalDays += 1;
        }
      }
      const paidRecords = db.salaryPayments.filter(
        (p) => p.workerId === w.id && p.status === 'paid'
      );
      const totalPaidAllTime = round2(
        paidRecords.reduce((s, p) => s + Number(p.paidAmount || 0), 0)
      );
      return {
        worker: w,
        totalDays,
        monthsPaid: paidRecords.length,
        totalPaidAllTime,
      };
    });
  }, [db.workers, db.dailyLogs, db.salaryPayments]);

  const paidHistoryList = useMemo(() => {
    return [...db.salaryPayments]
      .filter((p) => p.status === 'paid')
      .sort((a, b) => (b.paidDate || b.yearMonth).localeCompare(a.paidDate || a.yearMonth));
  }, [db.salaryPayments]);

  const handleAddAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveWorkerId = adjWorkerId || db.workers[0]?.id;
    const amt = Number(adjAmount) || 0;
    if (!effectiveWorkerId || amt <= 0) return;
    await addWorkerAdjustment({
      workerId: effectiveWorkerId,
      adjustmentDate: adjDate,
      type: adjType,
      amount: amt,
      reason:
        adjReason.trim() ||
        (adjType === 'advance'
          ? t(lang, 'අත්තිකාරම් මුදල්', 'Salary Advance')
          : t(lang, 'අමතර දීමනාව', 'Bonus')),
      recordedBy: user?.fullName || '',
    });
    setAdjAmount('');
    setAdjReason('');
    setSelectedMonth(adjDate.slice(0, 7));
  };

  const openNewWorkerModal = () => {
    setEditingWorker(null);
    setWName('');
    setWPhone('');
    setWRate(String(db.settings.defaultDailyWage || 1500));
    setWNotes('');
    setWActive(true);
    setShowWorkerForm(true);
  };

  const openEditWorkerModal = (w: Worker) => {
    setEditingWorker(w);
    setWName(w.name);
    setWPhone(w.phone);
    setWRate(String(w.dailyRate));
    setWNotes(w.notes);
    setWActive(w.active);
    setShowWorkerForm(true);
  };

  const handleSaveWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName.trim()) return;
    await upsertWorker({
      id: editingWorker?.id,
      name: wName.trim(),
      phone: wPhone.trim(),
      dailyRate: Number(wRate) || 1500,
      active: wActive,
      joinedDate: editingWorker?.joinedDate || getTodayISO(),
      notes: wNotes.trim(),
    });
    setShowWorkerForm(false);
  };

  const openPayModal = (row: WorkerMonthlyPayrollRow) => {
    setPayingRow(row);
    setPayAmount(String(Math.max(0, row.netPayable)));
    setPayDate(getTodayISO());
    setPayNote(t(lang, 'මුදලින් ගෙවන ලදී (Cash)', 'Paid in Cash'));
  };

  const confirmMarkPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingRow) return;
    await markSalaryPaid({
      id: payingRow.paymentRecord?.id,
      workerId: payingRow.worker.id,
      yearMonth: payingRow.yearMonth,
      daysWorked: payingRow.daysWorked,
      basePay: payingRow.basePay,
      totalBonus: payingRow.totalBonus,
      totalAdvances: payingRow.totalAdvances,
      netPayable: payingRow.netPayable,
      paidAmount: Number(payAmount) || 0,
      paidDate: payDate,
      status: 'paid',
      notes: payNote.trim(),
    });
    setPayingRow(null);
  };

  const undoSalaryPaid = async (row: WorkerMonthlyPayrollRow) => {
    if (
      !window.confirm(
        t(lang, 'මෙම වැටුප් ගෙවීම අවලංගු කරන්නද?', 'Mark this salary back as Unpaid?')
      )
    ) {
      return;
    }
    await markSalaryPaid({
      id: row.paymentRecord?.id,
      workerId: row.worker.id,
      yearMonth: row.yearMonth,
      daysWorked: row.daysWorked,
      basePay: row.basePay,
      totalBonus: row.totalBonus,
      totalAdvances: row.totalAdvances,
      netPayable: row.netPayable,
      paidAmount: 0,
      paidDate: getTodayISO(),
      status: 'unpaid',
      notes: '',
    });
  };

  const buildWhatsAppPayslipText = (row: WorkerMonthlyPayrollRow): string => {
    const monthTitle = formatYearMonthLabel(row.yearMonth, 'si');
    const workedDaysNums = row.workedDates.map((d) => Number(d.slice(8))).join(', ');
    return [
      `🌿 *${db.settings.estateName} - වැටුප් විස්තරය*`,
      `📅 මාසය: *${monthTitle}*`,
      `👤 සේවක නම: *${row.worker.name}*`,
      `------------------------`,
      `✅ වැඩ කළ දින ගණන: *දින ${row.daysWorked}*`,
      row.workedDates.length > 0 ? `🗓️ පැමිණි දිනයන්: (${workedDaysNums})` : '',
      `💵 මූලික වැටුප: ${formatRs(row.basePay)}`,
      row.totalBonus > 0 ? `🎁 අමතර දීමනා (+): ${formatRs(row.totalBonus)}` : '',
      row.totalAdvances > 0 ? `➖ අත්තිකාරම් අඩුකිරීම් (-): ${formatRs(row.totalAdvances)}` : '',
      `------------------------`,
      `💰 *අතට ලැබෙන ශුද්ධ වැටුප: ${formatRs(row.netPayable)}*`,
      row.isPaid && row.paymentRecord?.paidDate
        ? `✓ ගෙවූ දිනය: ${formatDateFriendly(row.paymentRecord.paidDate, 'si')}`
        : '',
      `ස්තුතියි!`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const shareViaWhatsApp = async (row: WorkerMonthlyPayrollRow) => {
    const rawText = buildWhatsAppPayslipText(row);
    const digits = row.worker.phone.replace(/\D/g, '');
    const intlPhone = digits.startsWith('0')
      ? `94${digits.slice(1)}`
      : digits.startsWith('94')
      ? digits
      : '';

    if (intlPhone) {
      const url = `https://wa.me/${intlPhone}?text=${encodeURIComponent(rawText)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    try {
      const canNativeShare = await CapShare.canShare();
      if (canNativeShare.value) {
        await CapShare.share({
          title: `${db.settings.estateName} - වැටුප් විස්තරය`,
          text: rawText,
        });
        return;
      }
    } catch {
      // fallback
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(rawText)}`, '_blank', 'noopener,noreferrer');
  };

  const paidProgressPct =
    totals.activePayableWorkers > 0
      ? Math.min(100, Math.round((totals.paidWorkersCount / totals.activePayableWorkers) * 100))
      : 0;

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 no-print">
        <div>
          <h1 className="text-xl font-extrabold text-[#141a15] tracking-tight">
            {t(lang, 'සේවක වැටුප්', 'Workers & Payroll')}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
            {t(
              lang,
              'වැඩ කළ දින ගණන, මාස අවසාන ගෙවීම් සහ පඩි පත්‍රිකා',
              'Days worked, month-end settlements & payment history'
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.04)] font-extrabold text-xs text-[#141a15] outline-none cursor-pointer"
          >
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatYearMonthLabel(ym, lang)}
              </option>
            ))}
          </select>

          {isOwner && (
            <button
              type="button"
              onClick={openNewWorkerModal}
              className="px-3.5 py-2 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t(lang, 'සේවකයෙක්', 'Worker')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Month-End Payroll Payment Progress Hero Card (Soft Lime) */}
      <div className="bg-[#d8f59d] rounded-[26px] p-4 sm:p-5 text-[#141a15] space-y-3 no-print">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#2d401c]">
              {formatYearMonthLabel(selectedMonth, lang)} —{' '}
              {t(lang, 'මාස අවසාන වැටුප් ගෙවීම් තත්ත්වය', 'Month-End Salary Settlement')}
            </div>
            <div className="text-2xl font-extrabold mt-0.5">{formatRs(totals.netPayable)}</div>
          </div>
          <div className="text-right">
            <span className="inline-block px-3 py-1 rounded-full bg-white/80 text-xs font-extrabold text-[#141a15]">
              {t(lang, `වැඩ මුර ${totals.totalDaysWorked}`, `${totals.totalDaysWorked} Days`)}
            </span>
          </div>
        </div>

        {/* Paid Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-[#2d401c]">
            <span>
              {t(
                lang,
                `ගෙවා අවසන්: ${totals.paidWorkersCount} / ${totals.activePayableWorkers} දෙනෙක්`,
                `Paid: ${totals.paidWorkersCount} / ${totals.activePayableWorkers} workers`
              )}
            </span>
            <span>{paidProgressPct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white overflow-hidden">
            <div
              className="h-full rounded-full bg-[#67b824] transition-all duration-500"
              style={{ width: `${paidProgressPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white/75 rounded-2xl p-2">
            <div className="text-[10px] font-bold text-[#2d401c]/80">
              {t(lang, 'ගෙවා අවසන්', 'Paid')}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#141a15] truncate">
              {formatRs(totals.paidTotal)}
            </div>
          </div>
          <div className="bg-white/75 rounded-2xl p-2">
            <div className="text-[10px] font-bold text-amber-700">
              {t(lang, 'ගෙවීමට ඉතිරි', 'Unpaid Due')}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-amber-700 truncate">
              {formatRs(totals.unpaidTotal)}
            </div>
          </div>
          <div className="bg-white/75 rounded-2xl p-2">
            <div className="text-[10px] font-bold text-slate-600">
              {t(lang, 'අත්තිකාරම්', 'Advances')}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#141a15] truncate">
              {formatRs(totals.advances)}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Pill Sub-Tab Switcher */}
      <div className="grid grid-cols-4 gap-1 bg-white p-1 rounded-full shadow-[0_2px_12px_rgba(0,0,0,0.03)] no-print">
        <button
          type="button"
          onClick={() => setSubView('payroll')}
          className={`py-2 px-1.5 rounded-full text-[11px] font-extrabold transition cursor-pointer truncate ${
            subView === 'payroll' ? 'bg-[#d8f59d] text-[#141a15]' : 'text-slate-500'
          }`}
        >
          {t(lang, 'වැටුප්', 'Payroll')}
        </button>
        <button
          type="button"
          onClick={() => setSubView('adjustments')}
          className={`py-2 px-1.5 rounded-full text-[11px] font-extrabold transition cursor-pointer truncate ${
            subView === 'adjustments' ? 'bg-[#d8f59d] text-[#141a15]' : 'text-slate-500'
          }`}
        >
          {t(lang, 'අත්තිකාරම්', 'Advances')}
        </button>
        <button
          type="button"
          onClick={() => setSubView('grid')}
          className={`py-2 px-1.5 rounded-full text-[11px] font-extrabold transition cursor-pointer truncate ${
            subView === 'grid' ? 'bg-[#d8f59d] text-[#141a15]' : 'text-slate-500'
          }`}
        >
          {t(lang, 'පැමිණීම', 'Grid')}
        </button>
        <button
          type="button"
          onClick={() => setSubView('history')}
          className={`py-2 px-1.5 rounded-full text-[11px] font-extrabold transition cursor-pointer truncate ${
            subView === 'history' ? 'bg-[#d8f59d] text-[#141a15]' : 'text-slate-500'
          }`}
        >
          {t(lang, 'ඉතිහාසය', 'History')}
        </button>
      </div>

      {/* SUBVIEW 1: Worker Payroll Cards with Worked Date Chips & Paid Proof */}
      {subView === 'payroll' && (
        <div className="space-y-3 no-print">
          {payrollRows.length === 0 ? (
            <div className="bg-white rounded-[26px] p-8 text-center space-y-3 shadow-[0_2px_16px_rgba(0,0,0,0.03)]">
              <p className="text-xs font-semibold text-slate-500">
                {t(lang, 'තවම සේවකයින් එක් කර නැත.', 'No workers added yet.')}
              </p>
              {isOwner && (
                <button
                  type="button"
                  onClick={openNewWorkerModal}
                  className="px-5 py-2.5 rounded-full bg-[#92df3c] text-[#141a15] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t(lang, 'පළමු සේවකයා එක් කරන්න', 'Add First Worker')}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {payrollRows.map((row) => (
                <div
                  key={row.worker.id}
                  className="bg-white rounded-[24px] p-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] space-y-3"
                >
                  {/* Top: Avatar + Name + Days Worked Pill + Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#eef8dc] text-[#5ea81e] font-extrabold text-sm flex items-center justify-center shrink-0">
                        {row.worker.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-[#141a15] flex items-center gap-1.5 truncate">
                          <span className="truncate">{row.worker.name}</span>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => openEditWorkerModal(row.worker)}
                              className="text-slate-400 hover:text-[#141a15] shrink-0 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {formatRs(row.worker.dailyRate)}/{t(lang, 'දින', 'day')} •{' '}
                          <strong className="text-[#141a15]">
                            {t(lang, `වැඩ කළ දින: ${row.daysWorked}`, `${row.daysWorked} days worked`)}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                        row.isPaid
                          ? 'bg-[#d8f59d] text-[#141a15]'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {row.isPaid ? t(lang, '✓ ගෙවා ඇත', '✓ Paid') : t(lang, 'ගෙවීමට', 'Unpaid')}
                    </span>
                  </div>

                  {/* Exact Worked Dates Strip */}
                  {row.workedDates.length > 0 && (
                    <div className="bg-[#f6f7f6] rounded-2xl px-3 py-2 space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        <span>
                          {t(lang, 'මෙම මස පැමිණි දිනයන්:', 'Dates Worked This Month:')}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {row.workedDates.map((iso) => (
                          <span
                            key={iso}
                            className="px-2 py-0.5 rounded-full bg-white text-[#141a15] text-[10px] font-extrabold shadow-2xs"
                          >
                            {Number(iso.slice(8))}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 3-Column Breakdown */}
                  <div className="grid grid-cols-3 gap-2 bg-[#f6f7f6] p-2.5 rounded-2xl text-center">
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold">
                        {t(lang, 'මූලික වැටුප', 'Base')}
                      </div>
                      <div className="text-xs font-extrabold text-[#141a15]">
                        {formatRs(row.basePay)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#5ea81e] font-bold">
                        {t(lang, 'දීමනා (+)', 'Bonus')}
                      </div>
                      <div className="text-xs font-extrabold text-[#5ea81e]">
                        {row.totalBonus > 0 ? formatRs(row.totalBonus) : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-amber-700 font-bold">
                        {t(lang, 'අත්තිකාරම් (-)', 'Advances')}
                      </div>
                      <div className="text-xs font-extrabold text-amber-700">
                        {row.totalAdvances > 0 ? formatRs(row.totalAdvances) : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Paid Proof Banner if Paid */}
                  {row.isPaid && row.paymentRecord && (
                    <div className="px-3 py-2 rounded-2xl bg-[#eef8dc] text-[11px] font-bold text-[#2d401c] flex flex-wrap items-center justify-between gap-1">
                      <span>
                        ✓ {t(lang, 'ගෙවූ මුදල:', 'Paid:')} {formatRs(row.paymentRecord.paidAmount)}
                      </span>
                      <span>
                        {row.paymentRecord.paidDate
                          ? formatDateFriendly(row.paymentRecord.paidDate, lang)
                          : ''}
                        {row.paymentRecord.notes ? ` • ${row.paymentRecord.notes}` : ''}
                      </span>
                    </div>
                  )}

                  {/* Bottom Net Payable + Actions */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div>
                      <div className="text-[10px] font-bold text-slate-400">
                        {t(lang, 'මාස අවසාන ඉතිරිය', 'Month-End Balance')}
                      </div>
                      <div className="text-lg font-extrabold text-[#141a15]">
                        {formatRs(row.netPayable)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPayslipRow(row)}
                        className="px-3.5 py-2 rounded-full bg-[#f6f7f6] hover:bg-[#eef8dc] text-[#141a15] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#5ea81e]" />
                        <span>{t(lang, 'පඩි පත', 'Payslip')}</span>
                      </button>

                      {isOwner &&
                        (row.isPaid ? (
                          <button
                            type="button"
                            onClick={() => undoSalaryPaid(row)}
                            className="px-3.5 py-2 rounded-full bg-slate-100 text-slate-600 font-extrabold text-xs cursor-pointer"
                          >
                            {t(lang, 'අවලංගු', 'Undo')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openPayModal(row)}
                            className="px-3.5 py-2 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>{t(lang, 'ගෙවන්න', 'Pay')}</span>
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 2: Advances & Bonuses */}
      {subView === 'adjustments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 no-print">
          <form
            onSubmit={handleAddAdjustment}
            className="lg:col-span-5 bg-white rounded-[26px] shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-4 sm:p-5 space-y-3.5"
          >
            <h3 className="font-extrabold text-sm sm:text-base text-[#141a15]">
              {t(lang, 'අත්තිකාරම් හෝ දීමනා එක් කරන්න', 'Record Advance or Bonus')}
            </h3>

            <div className="grid grid-cols-2 gap-2 bg-[#f6f7f6] p-1 rounded-full">
              <button
                type="button"
                onClick={() => setAdjType('advance')}
                className={`py-2 px-3 rounded-full font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  adjType === 'advance' ? 'bg-amber-400 text-[#141a15]' : 'text-slate-500'
                }`}
              >
                <HandCoins className="w-3.5 h-3.5" />
                <span>{t(lang, 'අත්තිකාරම් (-)', 'Advance')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdjType('bonus')}
                className={`py-2 px-3 rounded-full font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  adjType === 'bonus' ? 'bg-[#d8f59d] text-[#141a15]' : 'text-slate-500'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{t(lang, 'දීමනා (+)', 'Bonus')}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {t(lang, 'සේවකයා', 'Worker')}
              </label>
              <select
                value={adjWorkerId || db.workers[0]?.id || ''}
                onChange={(e) => setAdjWorkerId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f6f7f6] text-sm font-bold outline-none"
              >
                {db.workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'දිනය', 'Date')}
                </label>
                <input
                  type="date"
                  required
                  value={adjDate}
                  onChange={(e) => setAdjDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-[#f6f7f6] text-xs sm:text-sm font-semibold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'මුදල (රු.)', 'Amount (Rs.)')}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  min="1"
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(e.target.value)}
                  placeholder="2500"
                  className="w-full px-3 py-2.5 rounded-2xl bg-[#f6f7f6] text-sm font-extrabold outline-none"
                />
              </div>
            </div>

            <input
              type="text"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder={t(lang, 'විස්තරය (උදා: මැද මාසයේ අත්තිකාරම්)', 'Note / Reason')}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f6f7f6] text-xs sm:text-sm outline-none"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-xs sm:text-sm cursor-pointer shadow-sm"
            >
              {adjType === 'advance'
                ? t(lang, 'අත්තිකාරම් මුදල සුරකින්න', 'Save Advance')
                : t(lang, 'අමතර දීමනාව සුරකින්න', 'Save Bonus')}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-[26px] shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-4 sm:p-5 space-y-3">
            <h3 className="font-extrabold text-sm sm:text-base text-[#141a15]">
              {formatYearMonthLabel(selectedMonth, lang)} —{' '}
              {t(lang, 'සටහන් ලැයිස්තුව', 'Recorded Adjustments')}
            </h3>

            {monthAdjustments.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                {t(lang, 'මෙම මාසයේ සටහන් කිසිවක් නොමැත.', 'No advances or bonuses this month.')}
              </div>
            ) : (
              <div className="space-y-2">
                {monthAdjustments.map((adj) => {
                  const w = db.workers.find((x) => x.id === adj.workerId);
                  return (
                    <div
                      key={adj.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#f6f7f6]"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-xs sm:text-sm text-[#141a15] truncate">
                          {w?.name || 'Worker'}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {formatDateFriendly(adj.adjustmentDate, lang)} • {adj.reason}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-extrabold text-xs sm:text-sm ${
                            adj.type === 'advance' ? 'text-amber-700' : 'text-[#5ea81e]'
                          }`}
                        >
                          {adj.type === 'advance' ? '-' : '+'}
                          {formatRs(adj.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteWorkerAdjustment(adj.id)}
                          className="w-7 h-7 rounded-full bg-white text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBVIEW 3: Visual Attendance Matrix */}
      {subView === 'grid' && (
        <div className="bg-white rounded-[26px] shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-4 sm:p-5 space-y-3 no-print">
          <div>
            <h2 className="font-extrabold text-sm sm:text-base text-[#141a15]">
              {formatYearMonthLabel(selectedMonth, lang)} —{' '}
              {t(lang, 'පැමිණීමේ සටහන', 'Attendance Matrix')}
            </h2>
            <p className="text-[11px] text-slate-500">
              {t(
                lang,
                'කොළ (✓) = පැමිණියා | නිල් = වැසි දින | දකුණට Swipe කර සියලු දින බලන්න',
                'Green = Present | Blue = Rain | Swipe horizontally to inspect all days'
              )}
            </p>
          </div>

          <div className="overflow-x-auto pb-1">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  <th className="sticky left-0 bg-white z-10 text-left py-2 pr-2 font-extrabold text-slate-700 min-w-[110px]">
                    {t(lang, 'සේවකයා', 'Worker')}
                  </th>
                  {daysInSelectedMonth.map((d) => (
                    <th
                      key={d.day}
                      className="px-0.5 py-1.5 text-center font-bold text-slate-400 min-w-[24px]"
                    >
                      {d.day}
                    </th>
                  ))}
                  <th className="pl-2 py-2 text-right font-extrabold text-[#5ea81e] min-w-[42px]">
                    {t(lang, 'දින', 'Days')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payrollRows.map((row) => {
                  const workedSet = new Set(row.workedDates);
                  return (
                    <tr key={row.worker.id}>
                      <td className="sticky left-0 bg-white py-2 pr-2 font-bold text-[#141a15] truncate max-w-[115px]">
                        {row.worker.name.split(' ')[0]}
                      </td>
                      {daysInSelectedMonth.map((d) => {
                        const worked = workedSet.has(d.iso);
                        const isRain = d.log?.status === 'rain';
                        return (
                          <td key={d.iso} className="p-0.5 text-center">
                            <div
                              className={`w-5 h-5 mx-auto rounded-full flex items-center justify-center text-[10px] font-extrabold ${
                                worked
                                  ? 'bg-[#92df3c] text-[#141a15]'
                                  : isRain
                                  ? 'bg-sky-100 text-sky-700'
                                  : 'bg-slate-100 text-slate-300'
                              }`}
                            >
                              {worked ? '✓' : isRain ? '🌧' : '·'}
                            </div>
                          </td>
                        );
                      })}
                      <td className="pl-2 py-2 text-right font-extrabold text-[#141a15]">
                        {row.daysWorked}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBVIEW 4: Month-End Payment History & Lifetime Days Worked */}
      {subView === 'history' && (
        <div className="space-y-4 no-print">
          {/* Lifetime Worker Days & Total Paid Summary */}
          <div className="bg-white rounded-[26px] shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-4 sm:p-5 space-y-3">
            <h3 className="font-extrabold text-sm sm:text-base text-[#141a15] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#5ea81e]" />
              <span>
                {t(lang, 'සේවකයන්ගේ සමස්ත වැඩ දින සහ ගෙවීම්', 'Lifetime Days Worked & Total Paid')}
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {lifetimeStats.map((st) => (
                <div
                  key={st.worker.id}
                  className="p-3.5 rounded-2xl bg-[#f6f7f6] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#141a15] truncate">{st.worker.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {t(
                        lang,
                        `මුළු වැඩ දින: දින ${st.totalDays} • ගෙවූ මාස: ${st.monthsPaid}`,
                        `Total worked: ${st.totalDays} days • ${st.monthsPaid} months paid`
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-400 font-bold">
                      {t(lang, 'මුළු ගෙවූ මුදල', 'Total Paid')}
                    </div>
                    <div className="font-extrabold text-sm text-[#141a15]">
                      {formatRs(st.totalPaidAllTime)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chronological Month-End Payment Records */}
          <div className="bg-white rounded-[26px] shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-4 sm:p-5 space-y-3">
            <h3 className="font-extrabold text-sm sm:text-base text-[#141a15] flex items-center gap-2">
              <History className="w-4 h-4 text-[#5ea81e]" />
              <span>
                {t(lang, 'මාස අවසාන වැටුප් ගෙවීම් ඉතිහාසය', 'Month-End Salary Payment History')}
              </span>
            </h3>

            {paidHistoryList.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                {t(lang, 'තවම මාස අවසාන වැටුප් ගෙවීම් සටහන් වී නැත.', 'No completed salary payments yet.')}
              </div>
            ) : (
              <div className="space-y-2">
                {paidHistoryList.map((p) => {
                  const w = db.workers.find((x) => x.id === p.workerId);
                  return (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-2xl bg-[#f6f7f6] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#141a15] truncate">
                          {w?.name || 'Worker'}{' '}
                          <span className="ml-1 px-2 py-0.5 rounded-full bg-[#d8f59d] text-[#141a15] text-[10px]">
                            {formatYearMonthLabel(p.yearMonth, lang)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {t(lang, `වැඩ දින ${p.daysWorked}`, `${p.daysWorked} days`)} •{' '}
                          {t(lang, 'ගෙවූ දිනය:', 'Paid:')}{' '}
                          {p.paidDate ? formatDateFriendly(p.paidDate, lang) : '-'}
                          {p.notes ? ` • ${p.notes}` : ''}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-sm text-[#5ea81e]">
                          {formatRs(p.paidAmount)}
                        </div>
                        {p.totalAdvances > 0 && (
                          <div className="text-[10px] text-slate-400">
                            {t(lang, 'අත්තිකාරම්:', 'Adv:')} {formatRs(p.totalAdvances)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Month-End Payment Confirmation Bottom-Sheet Modal */}
      {payingRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <form
            onSubmit={confirmMarkPaid}
            className="bg-white rounded-t-[30px] sm:rounded-[28px] max-w-md w-full p-5 sm:p-6 pb-safe space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#141a15] flex items-center gap-2">
                <Banknote className="w-5 h-5 text-[#5ea81e]" />
                <span>{t(lang, 'මාස අවසාන වැටුප් ගෙවීම', 'Confirm Salary Payment')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setPayingRow(null)}
                className="w-8 h-8 rounded-full bg-[#f6f7f6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#f6f7f6] rounded-2xl p-3.5 text-xs space-y-1">
              <div className="font-extrabold text-sm text-[#141a15]">{payingRow.worker.name}</div>
              <div className="text-slate-500">
                {formatYearMonthLabel(payingRow.yearMonth, lang)} •{' '}
                {t(lang, `වැඩ කළ දින ${payingRow.daysWorked}`, `${payingRow.daysWorked} days worked`)}
              </div>
              <div className="pt-1 flex justify-between font-bold text-slate-700">
                <span>{t(lang, 'ගෙවිය යුතු ශුද්ධ ඉතිරිය:', 'Net Payable Balance:')}</span>
                <span className="text-[#141a15]">{formatRs(payingRow.netPayable)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'ගෙවන මුදල (රු.) *', 'Paid Amount (Rs.) *')}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  min="0"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f6f7f6] font-extrabold text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'ගෙවූ දිනය', 'Payment Date')}
                </label>
                <input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-[#f6f7f6] font-semibold text-xs sm:text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {t(lang, 'ගෙවූ ආකාරය / සටහන', 'Payment Method / Note')}
              </label>
              <input
                type="text"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#f6f7f6] text-xs sm:text-sm outline-none"
              />
              <div className="flex gap-1.5 mt-1.5">
                {[
                  t(lang, 'මුදලින් ගෙවන ලදී (Cash)', 'Paid in Cash'),
                  t(lang, 'බැංකු ගිණුමට (Bank)', 'Bank Transfer'),
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPayNote(preset)}
                    className="px-2.5 py-1 rounded-full bg-[#f6f7f6] hover:bg-[#d8f59d] text-[10px] font-bold text-slate-700 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-sm cursor-pointer shadow-sm"
            >
              {t(lang, '✓ වැටුප් ගෙවූ බව තහවුරු කරන්න', '✓ Confirm Salary Paid')}
            </button>
          </form>
        </div>
      )}

      {/* Add / Edit Worker Modal */}
      {showWorkerForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <form
            onSubmit={handleSaveWorker}
            className="bg-white rounded-t-[30px] sm:rounded-[28px] max-w-md w-full p-5 sm:p-6 pb-safe space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#141a15] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#5ea81e]" />
                {editingWorker
                  ? t(lang, 'සේවක විස්තර වෙනස් කරන්න', 'Edit Worker')
                  : t(lang, 'නව සේවකයෙකු එක් කරන්න', 'Add New Worker')}
              </h3>
              <button
                type="button"
                onClick={() => setShowWorkerForm(false)}
                className="w-8 h-8 rounded-full bg-[#f6f7f6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'සේවක නම *', 'Worker Name *')}
              </label>
              <input
                type="text"
                required
                value={wName}
                onChange={(e) => setWName(e.target.value)}
                placeholder={t(lang, 'උදා: සුනිල් රත්නායක', 'e.g. Sunil Rathnayake')}
                className="w-full px-4 py-3 rounded-2xl bg-[#f6f7f6] outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'දෛනික වැටුප (රු.) *', 'Daily Wage (Rs.) *')}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  min="100"
                  value={wRate}
                  onChange={(e) => setWRate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-2xl bg-[#f6f7f6] font-extrabold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'දුරකථන (WhatsApp)', 'Phone (WhatsApp)')}
                </label>
                <input
                  type="tel"
                  value={wPhone}
                  onChange={(e) => setWPhone(e.target.value)}
                  placeholder="0771234567"
                  className="w-full px-3.5 py-3 rounded-2xl bg-[#f6f7f6] outline-none"
                />
              </div>
            </div>

            <input
              type="text"
              value={wNotes}
              onChange={(e) => setWNotes(e.target.value)}
              placeholder={t(lang, 'සටහන් (උදා: A කොටස)', 'Notes (e.g. Block A)')}
              className="w-full px-4 py-3 rounded-2xl bg-[#f6f7f6] outline-none"
            />

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={wActive}
                onChange={(e) => setWActive(e.target.checked)}
                className="rounded text-[#5ea81e]"
              />
              <span>{t(lang, 'සක්‍රිය සේවකයෙකි (Active)', 'Currently active worker')}</span>
            </label>

            <div className="flex items-center justify-between gap-2 pt-2">
              {editingWorker && (
                <button
                  type="button"
                  onClick={async () => {
                    if (
                      window.confirm(
                        t(lang, 'මෙම සේවකයා ඉවත් කිරීමට විශ්වාසද?', 'Remove this worker?')
                      )
                    ) {
                      await deleteWorker(editingWorker.id);
                      setShowWorkerForm(false);
                    }
                  }}
                  className="px-4 py-2.5 rounded-full border border-rose-200 text-rose-600 text-xs font-bold cursor-pointer"
                >
                  {t(lang, 'ඉවත් කරන්න', 'Delete')}
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowWorkerForm(false)}
                  className="px-4 py-2.5 rounded-full bg-[#f6f7f6] text-slate-700 text-xs font-bold cursor-pointer"
                >
                  {t(lang, 'අවලංගු', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#92df3c] text-[#141a15] text-xs font-extrabold cursor-pointer"
                >
                  {t(lang, 'සුරකින්න', 'Save')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Printable Sinhala Payslip Modal */}
      {payslipRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-t-[30px] sm:rounded-[28px] max-w-lg w-full p-5 sm:p-6 pb-safe shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 no-print">
              <h3 className="font-extrabold text-base text-[#141a15]">
                {t(lang, 'සේවක මාසික පඩි පත්‍රිකාව', 'Monthly Worker Payslip')}
              </h3>
              <button
                type="button"
                onClick={() => setPayslipRow(null)}
                className="w-8 h-8 rounded-full bg-[#f6f7f6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="border-2 border-[#141a15] rounded-2xl p-4 sm:p-5 space-y-3.5 bg-white">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <h2 className="text-base sm:text-lg font-extrabold text-[#141a15]">
                  {db.settings.estateName}
                </h2>
                <p className="text-xs font-bold text-slate-600 mt-0.5">
                  මාසික වැටුප් පත්‍රිකාව — {formatYearMonthLabel(payslipRow.yearMonth, 'si')}
                </p>
              </div>

              <div className="flex justify-between text-xs sm:text-sm">
                <div>
                  <span className="text-[11px] text-slate-500 block">සේවක නම:</span>
                  <strong className="text-slate-900">{payslipRow.worker.name}</strong>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">දෛනික වැටුප:</span>
                  <strong className="text-slate-900">{formatRs(payslipRow.worker.dailyRate)}</strong>
                </div>
              </div>

              <div className="bg-[#f6f7f6] rounded-xl p-3 text-xs space-y-1">
                <div className="font-extrabold text-[#141a15]">
                  වැඩ කළ මුළු දින ගණන: දින {payslipRow.daysWorked}
                </div>
                {payslipRow.workedDates.length > 0 && (
                  <div className="text-slate-600 leading-relaxed">
                    පැමිණි දිනයන්: {payslipRow.workedDates.map((d) => Number(d.slice(8))).join(', ')}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 text-xs sm:text-sm border-t border-slate-200 pt-3">
                <div className="flex justify-between">
                  <span>මූලික වැටුප (දින {payslipRow.daysWorked}):</span>
                  <strong>{formatRs(payslipRow.basePay)}</strong>
                </div>

                {payslipRow.bonuses.map((b) => (
                  <div key={b.id} className="flex justify-between text-[#5ea81e] text-xs">
                    <span>+ දීමනා ({b.adjustmentDate.slice(5)}):</span>
                    <strong>+{formatRs(b.amount)}</strong>
                  </div>
                ))}

                {payslipRow.advances.map((a) => (
                  <div key={a.id} className="flex justify-between text-rose-700 text-xs">
                    <span>- අත්තිකාරම් ({a.adjustmentDate.slice(5)}):</span>
                    <strong>-{formatRs(a.amount)}</strong>
                  </div>
                ))}

                <div className="flex justify-between items-center border-t-2 border-[#141a15] pt-2.5 text-sm sm:text-base font-extrabold text-[#141a15]">
                  <span>අතට ගෙවිය යුතු ශුද්ධ වැටුප:</span>
                  <span className="text-lg sm:text-xl">{formatRs(payslipRow.netPayable)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => shareViaWhatsApp(payslipRow)}
                className="flex-1 py-3 px-4 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>{t(lang, 'WhatsApp යවන්න', 'WhatsApp')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(buildWhatsAppPayslipText(payslipRow));
                  setCopiedMsg(true);
                  setTimeout(() => setCopiedMsg(false), 2000);
                }}
                className="py-3 px-3.5 rounded-full bg-[#f6f7f6] text-slate-700 font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedMsg ? (
                  <CheckCircle2 className="w-4 h-4 text-[#5ea81e]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedMsg ? 'OK' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="py-3 px-4 rounded-full bg-[#141a15] text-white font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
