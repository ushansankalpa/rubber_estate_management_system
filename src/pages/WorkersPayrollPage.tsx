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

  // Adjustment (Advance / Bonus) form state
  const [adjWorkerId, setAdjWorkerId] = useState<string>(db.workers[0]?.id ?? '');
  const [adjType, setAdjType] = useState<AdjustmentType>('advance');
  const [adjDate, setAdjDate] = useState<string>(getTodayISO());
  const [adjAmount, setAdjAmount] = useState<string>('');
  const [adjReason, setAdjReason] = useState<string>('');

  // Worker modal / form state
  const [showWorkerForm, setShowWorkerForm] = useState<boolean>(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [wName, setWName] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wRate, setWRate] = useState(String(db.settings.defaultDailyWage || 1500));
  const [wNotes, setWNotes] = useState('');
  const [wActive, setWActive] = useState(true);

  // Payslip Modal state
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

  // Attendance matrix days for selectedMonth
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
    const amt = Number(adjAmount) || 0;
    if (!adjWorkerId || amt <= 0) return;
    await addWorkerAdjustment({
      workerId: adjWorkerId,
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

    // If worker has a specific phone number, open WhatsApp directly to their chat
    if (intlPhone) {
      const url = `https://wa.me/${intlPhone}?text=${encodeURIComponent(rawText)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    // Otherwise try native mobile OS Share Sheet first (Android/iOS), fallback to WhatsApp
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
      // fallback to WhatsApp web URL
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(rawText)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* Header + Month Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {t(lang, 'සේවකයින්, පැමිණීම සහ මාසික වැටුප්', 'Workers, Attendance & Monthly Payroll')}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              lang,
              'එක් එක් සේවකයා වැඩ කළ දින ගණන, අත්තිකාරම් සහ මාස අවසාන පඩි පත්‍රිකා',
              'Track varying daily worker attendance, mid-month advances, bonuses, and Sinhala payslips'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2.5 rounded-2xl border-2 border-emerald-600 bg-white font-extrabold text-sm text-emerald-950 outline-none cursor-pointer"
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
              className="px-4 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {t(lang, 'නව සේවකයෙක්', 'Add Worker')}
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 no-print">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500">
            {t(lang, 'මුළු මූලික වැටුප් එකතුව', 'Total Base Wages')}
          </div>
          <div className="text-xl font-extrabold text-slate-900 mt-1">
            {formatRs(totals.basePay)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-bold text-emerald-700">
            {t(lang, 'අමතර දීමනා (Bonus)', 'Total Bonuses')}
          </div>
          <div className="text-xl font-extrabold text-emerald-800 mt-1">
            {formatRs(totals.bonus)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-bold text-amber-700">
            {t(lang, 'ලබා දුන් අත්තිකාරම්', 'Advances Given')}
          </div>
          <div className="text-xl font-extrabold text-amber-800 mt-1">
            {formatRs(totals.advances)}
          </div>
        </div>
        <div className="bg-emerald-900 text-white rounded-2xl p-4">
          <div className="text-xs font-semibold text-emerald-200">
            {t(lang, 'මාස අවසාන ගෙවිය යුතු ඉතිරිය', 'Month-End Net Payable')}
          </div>
          <div className="text-xl font-extrabold mt-1">{formatRs(totals.netPayable)}</div>
        </div>
      </div>

      {/* Visual Attendance Matrix: Who came on which day! */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-extrabold text-base text-slate-900">
              {t(
                lang,
                `${formatYearMonthLabel(selectedMonth, lang)} - සේවක පැමිණීමේ සටහන`,
                `${formatYearMonthLabel(selectedMonth, lang)} - Visual Attendance Grid`
              )}
            </h2>
            <p className="text-xs text-slate-500">
              {t(
                lang,
                'කොළ ලකුණ (✓) = කිරි කැපීමට පැමිණි දින | නිල් = වැසි දින | අළු = පැමිණියේ නැත',
                'Green = Worked | Blue = Rainy Day | Gray = Absent'
              )}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="sticky left-0 bg-white z-10 text-left py-2 pr-3 font-extrabold text-slate-700 min-w-[150px]">
                  {t(lang, 'සේවකයා', 'Worker')}
                </th>
                {daysInSelectedMonth.map((d) => (
                  <th
                    key={d.day}
                    className="px-1 py-1.5 text-center font-bold text-slate-500 min-w-[24px]"
                  >
                    {d.day}
                  </th>
                ))}
                <th className="pl-3 py-2 text-right font-extrabold text-emerald-800 min-w-[55px]">
                  {t(lang, 'දින', 'Days')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payrollRows.map((row) => {
                const workedSet = new Set(row.workedDates);
                return (
                  <tr key={row.worker.id} className="hover:bg-stone-50">
                    <td className="sticky left-0 bg-white py-2.5 pr-3 font-bold text-slate-900 truncate max-w-[170px]">
                      {row.worker.name}
                    </td>
                    {daysInSelectedMonth.map((d) => {
                      const worked = workedSet.has(d.iso);
                      const isRain = d.log?.status === 'rain';
                      return (
                        <td key={d.iso} className="p-0.5 text-center">
                          <div
                            title={`${d.iso}: ${
                              worked
                                ? t(lang, 'පැමිණියා', 'Worked')
                                : isRain
                                ? t(lang, 'වැසි දිනයක්', 'Rain')
                                : t(lang, 'නැත', 'Absent')
                            }`}
                            className={`w-5 h-5 mx-auto rounded-md flex items-center justify-center text-[10px] font-extrabold ${
                              worked
                                ? 'bg-emerald-600 text-white'
                                : isRain
                                ? 'bg-sky-100 text-sky-700'
                                : 'bg-stone-100 text-slate-300'
                            }`}
                          >
                            {worked ? '✓' : isRain ? '🌧' : '·'}
                          </div>
                        </td>
                      );
                    })}
                    <td className="pl-3 py-2 text-right font-extrabold text-emerald-800 text-sm">
                      {row.daysWorked}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Monthly Payroll Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden no-print">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-extrabold text-base text-slate-900">
            {t(lang, 'මාස අවසාන වැටුප් ලැයිස්තුව සහ පඩි පත්‍රිකා', 'Month-End Salary Sheet & Payslips')}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">{t(lang, 'සේවක නම', 'Worker')}</th>
                <th className="px-4 py-3">{t(lang, 'වැඩ කළ දින', 'Days Worked')}</th>
                <th className="px-4 py-3">{t(lang, 'මූලික වැටුප', 'Base Pay')}</th>
                <th className="px-4 py-3">{t(lang, 'දීමනා (+)', 'Bonus (+)')}</th>
                <th className="px-4 py-3">{t(lang, 'අත්තිකාරම් (-)', 'Advances (-)')}</th>
                <th className="px-4 py-3">{t(lang, 'ගෙවිය යුතු ඉතිරිය', 'Net Payable')}</th>
                <th className="px-4 py-3">{t(lang, 'තත්ත්වය', 'Status')}</th>
                <th className="px-4 py-3 text-right">{t(lang, 'පඩි පත / ක්‍රියා', 'Payslip & Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payrollRows.map((row) => (
                <tr key={row.worker.id} className="hover:bg-stone-50/80">
                  <td className="px-4 py-3.5">
                    <div className="font-extrabold text-slate-900 flex items-center gap-2">
                      <span>{row.worker.name}</span>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => openEditWorkerModal(row.worker)}
                          className="text-slate-400 hover:text-emerald-700 cursor-pointer"
                          title={t(lang, 'සේවක විස්තර වෙනස් කරන්න', 'Edit Worker')}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {t(lang, 'දිනකට:', 'Rate:')} {formatRs(row.worker.dailyRate)}
                      {row.worker.phone ? ` • ${row.worker.phone}` : ''}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-extrabold text-slate-900">
                    {row.daysWorked} {t(lang, 'දිනක්', 'days')}
                  </td>
                  <td className="px-4 py-3.5 font-semibold">{formatRs(row.basePay)}</td>
                  <td className="px-4 py-3.5 text-emerald-700 font-semibold">
                    {row.totalBonus > 0 ? `+${formatRs(row.totalBonus)}` : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-amber-700 font-semibold">
                    {row.totalAdvances > 0 ? `-${formatRs(row.totalAdvances)}` : '—'}
                  </td>
                  <td className="px-4 py-3.5 font-extrabold text-base text-emerald-900">
                    {formatRs(row.netPayable)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                        row.isPaid
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {row.isPaid
                        ? t(lang, '✓ ගෙවා ඇත', '✓ Paid')
                        : t(lang, 'ගෙවීමට ඇත', 'Unpaid')}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPayslipRow(row)}
                        className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 font-bold text-xs inline-flex items-center gap-1.5 border border-slate-200 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-700" />
                        {t(lang, 'පඩි පත', 'Payslip')}
                      </button>

                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => toggleSalaryPaid(row)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs cursor-pointer transition ${
                            row.isPaid
                              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              : 'bg-emerald-700 text-white hover:bg-emerald-800'
                          }`}
                        >
                          {row.isPaid
                            ? t(lang, 'අවලංගු', 'Undo')
                            : t(lang, 'ගෙවූ බව ලකුණු කරන්න', 'Mark Paid')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Advances & Bonuses Entry + Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        <form
          onSubmit={handleAddAdjustment}
          className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-4"
        >
          <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
            <HandCoins className="w-5 h-5 text-amber-600" />
            {t(lang, 'අත්තිකාරම් හෝ දීමනා සටහන් කරන්න', 'Record Advance or Bonus')}
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAdjType('advance')}
              className={`py-2.5 px-3 rounded-xl border-2 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                adjType === 'advance'
                  ? 'border-amber-500 bg-amber-50 text-amber-950'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <HandCoins className="w-4 h-4" />
              {t(lang, 'අත්තිකාරම් (Advance)', 'Advance (-)')}
            </button>
            <button
              type="button"
              onClick={() => setAdjType('bonus')}
              className={`py-2.5 px-3 rounded-xl border-2 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                adjType === 'bonus'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <Award className="w-4 h-4" />
              {t(lang, 'අමතර දීමනා (Bonus)', 'Bonus (+)')}
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t(lang, 'සේවකයා තෝරන්න', 'Select Worker')}
            </label>
            <select
              value={adjWorkerId}
              onChange={(e) => setAdjWorkerId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
            >
              {db.workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'දිනය', 'Date')}
              </label>
              <input
                type="date"
                required
                value={adjDate}
                onChange={(e) => setAdjDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'මුදල (රු.)', 'Amount (Rs.)')}
              </label>
              <input
                type="number"
                required
                min="1"
                value={adjAmount}
                onChange={(e) => setAdjAmount(e.target.value)}
                placeholder="2500"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-extrabold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t(lang, 'විස්තරය / හේතුව', 'Reason / Note')}
            </label>
            <input
              type="text"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder={
                adjType === 'advance'
                  ? t(lang, 'උදා: මැද මාසයේ අත්තිකාරම්', 'e.g. Mid-month cash advance')
                  : t(lang, 'උදා: ටැංකිය පිරිසිදු කිරීමේ දීමනාව', 'e.g. Tank cleaning bonus')
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm cursor-pointer transition"
          >
            {adjType === 'advance'
              ? t(lang, 'අත්තිකාරම් මුදල සටහන් කරන්න', 'Save Salary Advance')
              : t(lang, 'අමතර දීමනාව සටහන් කරන්න', 'Save Worker Bonus')}
          </button>
        </form>

        {/* List of Advances & Bonuses for Selected Month */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-extrabold text-base text-slate-900 mb-3">
            {t(
              lang,
              `${formatYearMonthLabel(selectedMonth, lang)} - අත්තිකාරම් සහ දීමනා සටහන්`,
              `${formatYearMonthLabel(selectedMonth, lang)} - Advances & Bonuses`
            )}
          </h3>
          {monthAdjustments.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              {t(
                lang,
                'මෙම මාසයේ අත්තිකාරම් හෝ දීමනා කිසිවක් සටහන් වී නැත.',
                'No advances or bonuses recorded for this month.'
              )}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {monthAdjustments.map((adj) => {
                const w = db.workers.find((x) => x.id === adj.workerId);
                return (
                  <div
                    key={adj.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-stone-50 border border-slate-100"
                  >
                    <div>
                      <div className="font-bold text-sm text-slate-900">
                        {w?.name || 'Worker'}{' '}
                        <span
                          className={`ml-1.5 text-[11px] px-2 py-0.5 rounded-full font-extrabold ${
                            adj.type === 'advance'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {adj.type === 'advance'
                            ? t(lang, 'අත්තිකාරම්', 'Advance')
                            : t(lang, 'දීමනා', 'Bonus')}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {formatDateFriendly(adj.adjustmentDate, lang)} • {adj.reason}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`font-extrabold text-sm ${
                          adj.type === 'advance' ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {adj.type === 'advance' ? '-' : '+'}
                        {formatRs(adj.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteWorkerAdjustment(adj.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Worker Modal */}
      {showWorkerForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form
            onSubmit={handleSaveWorker}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-700" />
                {editingWorker
                  ? t(lang, 'සේවක විස්තර සංස්කරණය', 'Edit Worker')
                  : t(lang, 'නව සේවකයෙකු එක් කරන්න', 'Add New Worker')}
              </h3>
              <button
                type="button"
                onClick={() => setShowWorkerForm(false)}
                className="p-1.5 rounded-xl hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'දෛනික වැටුප (රු.) *', 'Daily Wage (Rs.) *')}
                </label>
                <input
                  type="number"
                  required
                  min="100"
                  value={wRate}
                  onChange={(e) => setWRate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-extrabold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'දුරකථන අංකය (WhatsApp)', 'Phone (WhatsApp)')}
                </label>
                <input
                  type="text"
                  value={wPhone}
                  onChange={(e) => setWPhone(e.target.value)}
                  placeholder="0771234567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'සටහන්', 'Notes')}
              </label>
              <input
                type="text"
                value={wNotes}
                onChange={(e) => setWNotes(e.target.value)}
                placeholder={t(lang, 'උදා: A කොටසේ කිරි කපන්නා', 'e.g. Block A tapper')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={wActive}
                onChange={(e) => setWActive(e.target.checked)}
                className="rounded text-emerald-700"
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
                        t(
                          lang,
                          'මෙම සේවකයා ඉවත් කිරීමට විශ්වාසද?',
                          'Remove this worker permanently?'
                        )
                      )
                    ) {
                      await deleteWorker(editingWorker.id);
                      setShowWorkerForm(false);
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 cursor-pointer"
                >
                  {t(lang, 'ඉවත් කරන්න', 'Delete')}
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowWorkerForm(false)}
                  className="px-4 py-2.5 rounded-xl bg-stone-100 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  {t(lang, 'අවලංගු', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-extrabold cursor-pointer"
                >
                  {t(lang, 'සුරකින්න', 'Save')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Printable Sinhala Payslip & WhatsApp Modal */}
      {payslipRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 no-print">
              <h3 className="font-extrabold text-base text-slate-900">
                {t(lang, 'සේවක මාසික පඩි පත්‍රිකාව (Payslip)', 'Monthly Worker Payslip')}
              </h3>
              <button
                type="button"
                onClick={() => setPayslipRow(null)}
                className="p-1.5 rounded-xl hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Content */}
            <div className="border-2 border-slate-800 rounded-2xl p-5 space-y-4 bg-white">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {db.settings.estateName}
                </h2>
                <p className="text-xs font-bold text-slate-600 mt-0.5">
                  මාසික වැටුප් පත්‍රිකාව / Monthly Payslip —{' '}
                  {formatYearMonthLabel(payslipRow.yearMonth, 'si')}
                </p>
              </div>

              <div className="flex justify-between text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">සේවක නම / Worker:</span>
                  <strong className="text-slate-900">{payslipRow.worker.name}</strong>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 block">දෛනික වැටුප / Daily Rate:</span>
                  <strong className="text-slate-900">
                    {formatRs(payslipRow.worker.dailyRate)}
                  </strong>
                </div>
              </div>

              <div className="bg-stone-50 rounded-xl p-3 text-xs space-y-1">
                <div className="font-bold text-slate-700">
                  වැඩ කළ මුළු දින ගණන: දින {payslipRow.daysWorked}
                </div>
                {payslipRow.workedDates.length > 0 && (
                  <div className="text-slate-600 leading-relaxed">
                    පැමිණි දිනයන්:{' '}
                    {payslipRow.workedDates.map((d) => Number(d.slice(8))).join(', ')}
                  </div>
                )}
              </div>

              <div className="space-y-2 text-sm border-t border-slate-200 pt-3">
                <div className="flex justify-between">
                  <span>මූලික වැටුප (දින {payslipRow.daysWorked}):</span>
                  <strong className="text-slate-900">{formatRs(payslipRow.basePay)}</strong>
                </div>

                {payslipRow.bonuses.map((b) => (
                  <div key={b.id} className="flex justify-between text-emerald-800 text-xs">
                    <span>+ දීමනා ({b.adjustmentDate.slice(5)} - {b.reason}):</span>
                    <strong>+{formatRs(b.amount)}</strong>
                  </div>
                ))}

                {payslipRow.advances.map((a) => (
                  <div key={a.id} className="flex justify-between text-rose-700 text-xs">
                    <span>- අත්තිකාරම් ({a.adjustmentDate.slice(5)} - {a.reason}):</span>
                    <strong>-{formatRs(a.amount)}</strong>
                  </div>
                ))}

                <div className="flex justify-between items-center border-t-2 border-slate-800 pt-3 text-base font-extrabold text-emerald-950">
                  <span>අතට ගෙවිය යුතු ශුද්ධ වැටුප:</span>
                  <span className="text-xl">{formatRs(payslipRow.netPayable)}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 no-print">
              <button
                type="button"
                onClick={() => shareViaWhatsApp(payslipRow)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                {t(lang, 'WhatsApp පණිවිඩයක් යවන්න', 'Send via WhatsApp')}
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(buildWhatsAppPayslipText(payslipRow));
                  setCopiedMsg(true);
                  setTimeout(() => setCopiedMsg(false), 2000);
                }}
                className="py-2.5 px-3.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedMsg ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copiedMsg ? t(lang, 'පිටපත් විය', 'Copied') : t(lang, 'Copy', 'Copy')}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                {t(lang, 'මුද්‍රණය (Print)', 'Print')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
