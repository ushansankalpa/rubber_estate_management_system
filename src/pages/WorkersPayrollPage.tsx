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
  WorkerMonthlyPayrollRow,
} from '../utils/calculations';
import { AdjustmentType, Worker } from '../types/estate';

type SubView = 'payroll' | 'adjustments' | 'grid';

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
    return getAvailableMonths(extra);
  }, [db.dailyLogs]);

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
      (acc, r) => ({
        basePay: acc.basePay + r.basePay,
        bonus: acc.bonus + r.totalBonus,
        advances: acc.advances + r.totalAdvances,
        netPayable: acc.netPayable + r.netPayable,
      }),
      { basePay: 0, bonus: 0, advances: 0, netPayable: 0 }
    );
  }, [payrollRows]);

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

  const toggleSalaryPaid = async (row: WorkerMonthlyPayrollRow) => {
    const nextStatus = row.isPaid ? 'unpaid' : 'paid';
    await markSalaryPaid({
      id: row.paymentRecord?.id,
      workerId: row.worker.id,
      yearMonth: row.yearMonth,
      daysWorked: row.daysWorked,
      basePay: row.basePay,
      totalBonus: row.totalBonus,
      totalAdvances: row.totalAdvances,
      netPayable: row.netPayable,
      paidAmount: nextStatus === 'paid' ? Math.max(0, row.netPayable) : 0,
      paidDate: getTodayISO(),
      status: nextStatus,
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

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 no-print">
        <div>
          <h1 className="text-xl font-extrabold text-[#141a15] tracking-tight">
            {t(lang, 'සේවක වැටුප්', 'Workers & Payroll')}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
            {t(lang, 'වැඩ කළ දින, අත්තිකාරම් සහ පඩි පත්‍රිකා', 'Attendance, advances & Sinhala payslips')}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 rounded-full border border-slate-200 bg-white font-extrabold text-xs text-[#123d22] outline-none cursor-pointer"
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

      {/* 2x2 Crisp Mobile Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 no-print">
        <div className="bg-white rounded-[22px] p-3.5 border border-slate-100 shadow-[0_4px_18px_rgba(17,60,33,0.04)]">
          <div className="text-[11px] font-bold text-slate-500">
            {t(lang, 'මූලික වැටුප්', 'Base Wages')}
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#123d22] mt-1 truncate">
            {formatRs(totals.basePay)}
          </div>
        </div>
        <div className="bg-white rounded-[22px] p-3.5 border border-slate-100 shadow-[0_4px_18px_rgba(17,60,33,0.04)]">
          <div className="text-[11px] font-bold text-[#1e6637]">
            {t(lang, 'දීමනා (+)', 'Bonuses (+)')}
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#1e6637] mt-1 truncate">
            {formatRs(totals.bonus)}
          </div>
        </div>
        <div className="bg-white rounded-[22px] p-3.5 border border-slate-100 shadow-[0_4px_18px_rgba(17,60,33,0.04)]">
          <div className="text-[11px] font-bold text-amber-700">
            {t(lang, 'අත්තිකාරම් (-)', 'Advances (-)')}
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-amber-700 mt-1 truncate">
            {formatRs(totals.advances)}
          </div>
        </div>
        <div className="bg-gradient-to-br from-[#d6f594] to-[#b8e85d] rounded-[22px] p-3.5 text-[#11381e] shadow-xs">
          <div className="text-[11px] font-extrabold opacity-80">
            {t(lang, 'ගෙවිය යුතු ඉතිරිය', 'Net Payable')}
          </div>
          <div className="text-lg sm:text-xl font-extrabold mt-1 truncate">
            {formatRs(totals.netPayable)}
          </div>
        </div>
      </div>

      {/* Segmented Pill Sub-Tab Switcher (Eliminates Endless Mobile Scrolling!) */}
      <div className="flex bg-white p-1 rounded-full border border-slate-200/80 shadow-2xs no-print">
        <button
          type="button"
          onClick={() => setSubView('payroll')}
          className={`flex-1 py-2 px-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
            subView === 'payroll'
              ? 'bg-[#d8f59d] text-[#141a15] shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t(lang, 'වැටුප් සහ පඩි පත්', 'Payroll Sheet')}
        </button>
        <button
          type="button"
          onClick={() => setSubView('adjustments')}
          className={`flex-1 py-2 px-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
            subView === 'adjustments'
              ? 'bg-[#d8f59d] text-[#141a15] shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t(lang, 'අත්තිකාරම් / දීමනා', 'Advances')}
        </button>
        <button
          type="button"
          onClick={() => setSubView('grid')}
          className={`flex-1 py-2 px-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
            subView === 'grid'
              ? 'bg-[#d8f59d] text-[#141a15] shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t(lang, 'පැමිණීමේ Grid', 'Attendance')}
        </button>
      </div>

      {/* SUBVIEW 1: Mobile-Native Worker Payroll Cards */}
      {subView === 'payroll' && (
        <div className="space-y-3 no-print">
          {payrollRows.length === 0 ? (
            <div className="bg-white rounded-[26px] p-8 text-center space-y-3 border border-slate-100">
              <p className="text-xs font-semibold text-slate-500">
                {t(lang, 'තවම සේවකයින් එක් කර නැත.', 'No workers added yet.')}
              </p>
              {isOwner && (
                <button
                  type="button"
                  onClick={openNewWorkerModal}
                  className="px-5 py-2.5 rounded-full bg-[#1e6637] text-white font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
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
                  className="bg-white rounded-[24px] p-4 border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] space-y-3.5"
                >
                  {/* Top Row: Avatar + Name + Status Pill */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#eef8dc] text-[#1e6637] font-extrabold text-sm flex items-center justify-center shrink-0">
                        {row.worker.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-[#123d22] flex items-center gap-1.5 truncate">
                          <span className="truncate">{row.worker.name}</span>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => openEditWorkerModal(row.worker)}
                              className="text-slate-400 hover:text-[#1e6637] shrink-0 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {formatRs(row.worker.dailyRate)}/{t(lang, 'දින', 'day')} •{' '}
                          <strong className="text-[#1e6637]">
                            {row.daysWorked} {t(lang, 'දිනක් වැඩ', 'days')}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                        row.isPaid
                          ? 'bg-[#e8f8ed] text-[#1a7a3a]'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {row.isPaid ? t(lang, '✓ ගෙවා ඇත', '✓ Paid') : t(lang, 'ගෙවීමට', 'Unpaid')}
                    </span>
                  </div>

                  {/* Middle Breakdown Strip */}
                  <div className="grid grid-cols-3 gap-2 bg-[#f8faf7] p-2.5 rounded-2xl text-center">
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        {t(lang, 'මූලික', 'Base')}
                      </div>
                      <div className="text-xs font-extrabold text-slate-800">
                        {formatRs(row.basePay)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#1e6637] font-bold">
                        {t(lang, 'දීමනා (+)', 'Bonus')}
                      </div>
                      <div className="text-xs font-extrabold text-[#1e6637]">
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

                  {/* Bottom Net Payable + Actions */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div>
                      <div className="text-[10px] font-bold text-slate-400">
                        {t(lang, 'ශුද්ධ ඉතිරිය', 'Net Balance')}
                      </div>
                      <div className="text-lg font-extrabold text-[#123d22]">
                        {formatRs(row.netPayable)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPayslipRow(row)}
                        className="px-3.5 py-2 rounded-full bg-[#eef8dc] hover:bg-[#e1f3c1] text-[#11381e] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#1e6637]" />
                        <span>{t(lang, 'පඩි පත', 'Payslip')}</span>
                      </button>

                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => toggleSalaryPaid(row)}
                          className={`px-3.5 py-2 rounded-full font-extrabold text-xs cursor-pointer transition ${
                            row.isPaid
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-[#1e6637] text-white shadow-2xs'
                          }`}
                        >
                          {row.isPaid ? t(lang, 'අවලංගු', 'Undo') : t(lang, 'ගෙව්වා', 'Pay')}
                        </button>
                      )}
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
            className="lg:col-span-5 bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-5 space-y-3.5"
          >
            <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
              {t(lang, 'අත්තිකාරම් හෝ දීමනා එක් කරන්න', 'Record Advance or Bonus')}
            </h3>

            <div className="grid grid-cols-2 gap-2 bg-[#f4f6f3] p-1 rounded-full">
              <button
                type="button"
                onClick={() => setAdjType('advance')}
                className={`py-2 px-3 rounded-full font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  adjType === 'advance'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <HandCoins className="w-3.5 h-3.5" />
                <span>{t(lang, 'අත්තිකාරම් (-)', 'Advance')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdjType('bonus')}
                className={`py-2 px-3 rounded-full font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  adjType === 'bonus'
                    ? 'bg-[#d8f59d] text-[#141a15] shadow-2xs'
                    : 'text-slate-600'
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
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-bold"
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
                  className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm font-semibold"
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
                  className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-extrabold"
                />
              </div>
            </div>

            <input
              type="text"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder={t(lang, 'විස්තරය (උදා: මැද මාසයේ අත්තිකාරම්)', 'Note / Reason')}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#1e6637] hover:bg-[#154d29] text-white font-extrabold text-xs sm:text-sm cursor-pointer shadow-sm"
            >
              {adjType === 'advance'
                ? t(lang, 'අත්තිකාරම් මුදල සුරකින්න', 'Save Advance')
                : t(lang, 'අමතර දීමනාව සුරකින්න', 'Save Bonus')}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-5 space-y-3">
            <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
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
                      className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#f8faf7] border border-slate-100"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-xs sm:text-sm text-[#123d22] truncate">
                          {w?.name || 'Worker'}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {formatDateFriendly(adj.adjustmentDate, lang)} • {adj.reason}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-extrabold text-xs sm:text-sm ${
                            adj.type === 'advance' ? 'text-amber-700' : 'text-[#1e6637]'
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
        <div className="bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-5 space-y-3 no-print">
          <div>
            <h2 className="font-extrabold text-sm sm:text-base text-[#123d22]">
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
                  <th className="pl-2 py-2 text-right font-extrabold text-[#1e6637] min-w-[42px]">
                    {t(lang, 'දින', 'Days')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payrollRows.map((row) => {
                  const workedSet = new Set(row.workedDates);
                  return (
                    <tr key={row.worker.id}>
                      <td className="sticky left-0 bg-white py-2 pr-2 font-bold text-[#123d22] truncate max-w-[115px]">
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
                                  ? 'bg-[#84cc16] text-[#11381e]'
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
                      <td className="pl-2 py-2 text-right font-extrabold text-[#1e6637]">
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

      {/* Add / Edit Worker Bottom-Sheet Modal */}
      {showWorkerForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <form
            onSubmit={handleSaveWorker}
            className="bg-white rounded-t-[30px] sm:rounded-[28px] max-w-md w-full p-5 sm:p-6 pb-safe space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#123d22] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#1e6637]" />
                {editingWorker
                  ? t(lang, 'සේවක විස්තර වෙනස් කරන්න', 'Edit Worker')
                  : t(lang, 'නව සේවකයෙකු එක් කරන්න', 'Add New Worker')}
              </h3>
              <button
                type="button"
                onClick={() => setShowWorkerForm(false)}
                className="w-8 h-8 rounded-full bg-[#f4f6f3] flex items-center justify-center cursor-pointer"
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
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8]"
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
                  className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8] font-extrabold"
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
                  className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8]"
                />
              </div>
            </div>

            <input
              type="text"
              value={wNotes}
              onChange={(e) => setWNotes(e.target.value)}
              placeholder={t(lang, 'සටහන් (උදා: A කොටස)', 'Notes (e.g. Block A)')}
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8]"
            />

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={wActive}
                onChange={(e) => setWActive(e.target.checked)}
                className="rounded text-[#1e6637]"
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
                  className="px-4 py-2.5 rounded-full bg-[#f4f6f3] text-slate-700 text-xs font-bold cursor-pointer"
                >
                  {t(lang, 'අවලංගු', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#1e6637] text-white text-xs font-extrabold cursor-pointer"
                >
                  {t(lang, 'සුරකින්න', 'Save')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Printable Sinhala Payslip & WhatsApp Bottom-Sheet Modal */}
      {payslipRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-t-[30px] sm:rounded-[28px] max-w-lg w-full p-5 sm:p-6 pb-safe shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 no-print">
              <h3 className="font-extrabold text-base text-[#123d22]">
                {t(lang, 'සේවක මාසික පඩි පත්‍රිකාව', 'Monthly Worker Payslip')}
              </h3>
              <button
                type="button"
                onClick={() => setPayslipRow(null)}
                className="w-8 h-8 rounded-full bg-[#f4f6f3] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="border-2 border-[#123d22] rounded-2xl p-4 sm:p-5 space-y-3.5 bg-white">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <h2 className="text-base sm:text-lg font-extrabold text-[#123d22]">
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

              <div className="bg-[#f4f6f3] rounded-xl p-3 text-xs space-y-1">
                <div className="font-extrabold text-[#123d22]">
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
                  <div key={b.id} className="flex justify-between text-[#1e6637] text-xs">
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

                <div className="flex justify-between items-center border-t-2 border-[#123d22] pt-2.5 text-sm sm:text-base font-extrabold text-[#123d22]">
                  <span>අතට ගෙවිය යුතු ශුද්ධ වැටුප:</span>
                  <span className="text-lg sm:text-xl">{formatRs(payslipRow.netPayable)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => shareViaWhatsApp(payslipRow)}
                className="flex-1 py-3 px-4 rounded-full bg-[#1e6637] hover:bg-[#154d29] text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
                className="py-3 px-3.5 rounded-full bg-[#f4f6f3] text-slate-700 font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedMsg ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1e6637]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedMsg ? 'OK' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="py-3 px-4 rounded-full bg-slate-900 text-white font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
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
