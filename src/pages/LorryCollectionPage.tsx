import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Scale,
  Calculator,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useEstate } from '../context/EstateContext';
import { TankGaugeWidget } from '../components/TankGaugeWidget';
import { formatDateFriendly, formatYearMonthLabel, getAvailableMonths, t } from '../i18n/translations';
import {
  calculateTankStock,
  formatRs,
  getCurrentYearMonth,
  getTodayISO,
  round2,
} from '../utils/calculations';
import { LorryCollection, PaymentStatus } from '../types/estate';

export const LorryCollectionPage: React.FC = () => {
  const { lang, db, user, upsertLorryCollection, deleteLorryCollection } = useEstate();
  const isOwner = user?.role === 'owner';

  const liveTank = useMemo(
    () =>
      calculateTankStock(
        db.dailyLogs,
        db.lorryCollections,
        db.settings.defaultFactor,
        db.settings.defaultRatePerKg
      ),
    [db.dailyLogs, db.lorryCollections, db.settings]
  );

  const [showForm, setShowForm] = useState<boolean>(() => db.lorryCollections.length === 0);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [collectionDate, setCollectionDate] = useState<string>(getTodayISO());
  const [companyName, setCompanyName] = useState<string>(db.settings.defaultCompanyName);
  const [lorryNumber, setLorryNumber] = useState<string>('');
  const [includeTodayLatex, setIncludeTodayLatex] = useState<boolean>(true);
  const [lorryLiters, setLorryLiters] = useState<string>('');
  const [boleReading, setBoleReading] = useState<string>(String(db.settings.defaultBole || 150));
  const [factor, setFactor] = useState<string>(String(db.settings.defaultFactor || 0.4));
  const [manualDryKg, setManualDryKg] = useState<string>('');
  const [ratePerKg, setRatePerKg] = useState<string>(String(db.settings.defaultRatePerKg || 690));
  const [ammoniaDed, setAmmoniaDed] = useState<string>('0');
  const [transportDed, setTransportDed] = useState<string>('0');
  const [otherDed, setOtherDed] = useState<string>('0');
  const [emptiesTank, setEmptiesTank] = useState<boolean>(true);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending');
  const [receiptNo, setReceiptNo] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const availableMonths = useMemo(() => {
    const fromLorry = db.lorryCollections.map((c) => c.collectionDate.slice(0, 7));
    return getAvailableMonths(fromLorry);
  }, [db.lorryCollections]);

  const [settlementMonth, setSettlementMonth] = useState<string>(
    availableMonths.includes(getCurrentYearMonth()) ? getCurrentYearMonth() : availableMonths[0]
  );

  const monthSettlement = useMemo(() => {
    const items = db.lorryCollections.filter((c) =>
      c.collectionDate.startsWith(settlementMonth)
    );
    const pendingItems = items.filter((c) => c.paymentStatus === 'pending');
    const pendingAmount = round2(
      pendingItems.reduce((s, c) => s + Number(c.netAmount || 0), 0)
    );
    const paidAmount = round2(
      items
        .filter((c) => c.paymentStatus === 'paid')
        .reduce((s, c) => s + Number(c.netAmount || 0), 0)
    );
    const totalDryKg = round2(items.reduce((s, c) => s + Number(c.dryRubberKg || 0), 0));
    const totalLiters = round2(
      items.reduce((s, c) => s + Number(c.lorryMeasuredLiters || 0), 0)
    );
    return {
      trips: items.length,
      pendingItems,
      pendingAmount,
      paidAmount,
      totalAmount: round2(pendingAmount + paidAmount),
      totalDryKg,
      totalLiters,
    };
  }, [db.lorryCollections, settlementMonth]);

  const handleSettleAllMonthPickups = async () => {
    if (monthSettlement.pendingItems.length === 0) return;
    if (
      !window.confirm(
        t(
          lang,
          `${formatYearMonthLabel(settlementMonth, 'si')} මාසයේ ලොරි ගමන් ${monthSettlement.pendingItems.length} සඳහා මුළු මුදල (${formatRs(monthSettlement.pendingAmount)}) ලැබුණු බව ලකුණු කරන්නද?`,
          `Mark all ${monthSettlement.pendingItems.length} pending lorry pickups (${formatRs(monthSettlement.pendingAmount)}) as Paid?`
        )
      )
    ) {
      return;
    }
    for (const col of monthSettlement.pendingItems) {
      await upsertLorryCollection({ ...col, paymentStatus: 'paid' });
    }
    setToast(
      t(
        lang,
        'මාස අවසාන සියලු ලොරි ගෙවීම් ලැබුණු බව සටහන් කරන ලදී!',
        'All month-end lorry payouts marked as Paid!'
      )
    );
    setTimeout(() => setToast(null), 3500);
  };

  const expectedTankForDate = useMemo(() => {
    return calculateTankStock(
      db.dailyLogs,
      db.lorryCollections,
      db.settings.defaultFactor,
      db.settings.defaultRatePerKg,
      collectionDate,
      includeTodayLatex,
      editingId
    ).currentLiters;
  }, [
    db.dailyLogs,
    db.lorryCollections,
    db.settings,
    collectionDate,
    includeTodayLatex,
    editingId,
  ]);

  const parsedBole = Number(boleReading) || 0;
  const suggestedProportionalFactor =
    parsedBole > 0 ? Number(((parsedBole / 150) * 0.4).toFixed(4)) : 0.4;

  useEffect(() => {
    if (!editingId && parsedBole === 150) {
      setFactor('0.4');
    }
  }, [parsedBole, editingId]);

  const parsedLorryLiters = Number(lorryLiters) || 0;
  const parsedFactor = Number(factor) || 0;
  const computedDryKg = round2(parsedLorryLiters * parsedFactor);
  const effectiveDryKg = manualDryKg !== '' ? Number(manualDryKg) || 0 : computedDryKg;
  const parsedRate = Number(ratePerKg) || 0;
  const grossAmount = round2(effectiveDryKg * parsedRate);
  const totalDeductions = round2(
    (Number(ammoniaDed) || 0) + (Number(transportDed) || 0) + (Number(otherDed) || 0)
  );
  const netAmount = round2(grossAmount - totalDeductions);
  const varianceLiters = round2(parsedLorryLiters - expectedTankForDate);

  const resetForm = () => {
    setEditingId(undefined);
    setCollectionDate(getTodayISO());
    setCompanyName(db.settings.defaultCompanyName);
    setLorryNumber('');
    setIncludeTodayLatex(true);
    setLorryLiters('');
    setBoleReading(String(db.settings.defaultBole || 150));
    setFactor(String(db.settings.defaultFactor || 0.4));
    setManualDryKg('');
    setRatePerKg(String(db.settings.defaultRatePerKg || 690));
    setAmmoniaDed('0');
    setTransportDed('0');
    setOtherDed('0');
    setEmptiesTank(true);
    setPaymentStatus('pending');
    setReceiptNo('');
    setNotes('');
    setError(null);
  };

  const startEdit = (col: LorryCollection) => {
    setEditingId(col.id);
    setCollectionDate(col.collectionDate);
    setCompanyName(col.companyName);
    setLorryNumber(col.lorryNumber);
    setIncludeTodayLatex(col.includeCollectionDayLatex);
    setLorryLiters(String(col.lorryMeasuredLiters));
    setBoleReading(String(col.boleReading));
    setFactor(String(col.multiplierFactor));
    const autoKg = round2(col.lorryMeasuredLiters * col.multiplierFactor);
    setManualDryKg(autoKg !== col.dryRubberKg ? String(col.dryRubberKg) : '');
    setRatePerKg(String(col.ratePerKg));
    setAmmoniaDed(String(col.ammoniaDeduction));
    setTransportDed(String(col.transportDeduction));
    setOtherDed(String(col.otherDeduction));
    setEmptiesTank(col.emptiesTank);
    setPaymentStatus(col.paymentStatus);
    setReceiptNo(col.receiptNo);
    setNotes(col.notes);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (parsedLorryLiters <= 0) {
      setError(
        t(
          lang,
          'කරුණාකර ලොරියෙන් මැන ගත් කිරි ලීටර් ගණන ඇතුළත් කරන්න.',
          'Please enter the actual liters measured by the lorry.'
        )
      );
      return;
    }

    await upsertLorryCollection({
      id: editingId,
      collectionDate,
      companyName: companyName.trim() || db.settings.defaultCompanyName,
      lorryNumber: lorryNumber.trim(),
      includeCollectionDayLatex: includeTodayLatex,
      estateTankLiters: expectedTankForDate,
      lorryMeasuredLiters: parsedLorryLiters,
      varianceLiters,
      boleReading: parsedBole,
      multiplierFactor: parsedFactor,
      dryRubberKg: effectiveDryKg,
      ratePerKg: parsedRate,
      grossAmount,
      ammoniaDeduction: Number(ammoniaDed) || 0,
      transportDeduction: Number(transportDed) || 0,
      otherDeduction: Number(otherDed) || 0,
      netAmount,
      emptiesTank,
      paymentStatus,
      receiptNo: receiptNo.trim(),
      notes: notes.trim(),
    });

    setToast(
      t(
        lang,
        'ලොරි කිරි භාරදීමේ සටහන සාර්ථකව සුරකින ලදී!',
        'Lorry collection record saved!'
      )
    );
    setTimeout(() => setToast(null), 3500);
    resetForm();
  };

  const sortedCollections = useMemo(
    () => [...db.lorryCollections].sort((a, b) => b.collectionDate.localeCompare(a.collectionDate)),
    [db.lorryCollections]
  );

  const chartData = useMemo(
    () =>
      [...db.lorryCollections]
        .sort((a, b) => a.collectionDate.localeCompare(b.collectionDate))
        .slice(-8)
        .map((c) => ({
          date: c.collectionDate.slice(5),
          estateLiters: c.estateTankLiters,
          lorryLiters: c.lorryMeasuredLiters,
        })),
    [db.lorryCollections]
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-[#141a15] tracking-tight">
            {t(lang, 'ලොරි සහ බෝලේ ගණනය', 'Lorry & Bole')}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
            {t(lang, 'ටැංකියේ කිරි vs ලොරි බෝලේ (150 → ×0.4)', 'Tank stock vs. Lorry Metrolac settlement')}
          </p>
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={() => {
              if (editingId) resetForm();
              setShowForm((v) => !v);
            }}
            className="px-4 py-2.5 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
          >
            {showForm ? <ChevronUp className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showForm ? t(lang, 'හකුළන්න', 'Close') : t(lang, 'නව ලොරි බිලක්', 'New Pickup')}</span>
          </button>
        )}
      </div>

      {/* Hero Lime 3-Barrel Tank Card */}
      <TankGaugeWidget
        lang={lang}
        tank={liveTank}
        capacityLiters={db.settings.tankCapacityLiters}
        showValue={isOwner}
        onOpenLorry={
          isOwner && !showForm
            ? () => {
                setShowForm(true);
              }
            : undefined
        }
      />

      {/* Month-End Company Payment Settlement Card (All Pickups Settled Together at Month-End) */}
      {isOwner && (
        <div className="bg-white rounded-[26px] p-4 sm:p-5 shadow-[0_2px_16px_rgba(0,0,0,0.03)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#141a15]">
                {t(lang, 'මාස අවසාන ලොරි ගෙවීම් සාරාංශය', 'Month-End Company Settlement')}
              </h2>
              <p className="text-[11px] text-slate-400">
                {t(
                  lang,
                  'මස තුළ බැරල් පිරුණු සෑම ලොරි ගමනකම මුළු මුදල මාස අන්තිමේදී ලැබේ',
                  'Combined company payout across all pickups in the month'
                )}
              </p>
            </div>
            <select
              value={settlementMonth}
              onChange={(e) => setSettlementMonth(e.target.value)}
              className="px-3 py-1.5 rounded-full bg-[#f6f7f6] font-extrabold text-xs text-[#141a15] outline-none cursor-pointer"
            >
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatYearMonthLabel(ym, lang)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center bg-[#f6f7f6] p-3 rounded-2xl">
            <div>
              <div className="text-[10px] font-bold text-slate-500">
                {t(lang, 'ලොරි ගමන්', 'Trips')}
              </div>
              <div className="text-sm font-extrabold text-[#141a15]">{monthSettlement.trips}</div>
              <div className="text-[10px] text-slate-400">{monthSettlement.totalDryKg} kg</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-amber-600">
                {t(lang, 'ලැබීමට ඇත', 'Pending')}
              </div>
              <div className="text-sm font-extrabold text-amber-700 truncate">
                {formatRs(monthSettlement.pendingAmount)}
              </div>
              <div className="text-[10px] text-slate-400">
                {monthSettlement.pendingItems.length} {t(lang, 'බිල්', 'bills')}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#5ea81e]">
                {t(lang, 'ලැබුණු මුදල', 'Received')}
              </div>
              <div className="text-sm font-extrabold text-[#141a15] truncate">
                {formatRs(monthSettlement.paidAmount)}
              </div>
              <div className="text-[10px] text-slate-400">
                {t(lang, 'මුළු:', 'Tot:')} {formatRs(monthSettlement.totalAmount)}
              </div>
            </div>
          </div>

          {monthSettlement.pendingItems.length > 0 && (
            <button
              type="button"
              onClick={handleSettleAllMonthPickups}
              className="w-full py-2.5 px-4 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {t(
                  lang,
                  `මාස අවසාන මුළු මුදල (${formatRs(monthSettlement.pendingAmount)}) ලැබුණු බව ලකුණු කරන්න`,
                  `Mark All Month-End Payout (${formatRs(monthSettlement.pendingAmount)}) Received`
                )}
              </span>
            </button>
          )}
        </div>
      )}

      {toast && (
        <div className="p-3.5 rounded-2xl bg-[#eef8dc] border border-[#b7e864] text-[#11381e] text-xs font-extrabold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1e6637]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Lorry Entry Form (Owner Only) */}
      {isOwner ? (
        showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.05)] p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#eef8dc] text-[#1e6637] flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#123d22]">
                  {editingId
                    ? t(lang, 'ලොරි වාර්තාව සංස්කරණය', 'Edit Lorry Pickup')
                    : t(lang, 'ලොරි කිරි ලබාදීම සටහන් කරන්න', 'Record Lorry Pickup')}
                </h2>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-bold text-slate-500 px-3 py-1 rounded-full bg-[#f4f6f3] cursor-pointer"
                >
                  {t(lang, 'අවලංගු', 'Cancel')}
                </button>
              )}
            </div>

            {/* Date & Company */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'ලොරිය පැමිණි දිනය', 'Collection Date')}
                </label>
                <input
                  type="date"
                  required
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] font-bold text-sm outline-none focus:border-[#1e6637]"
                />
                <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeTodayLatex}
                    onChange={(e) => setIncludeTodayLatex(e.target.checked)}
                    className="rounded text-[#1e6637]"
                  />
                  <span>{t(lang, 'අද කැපූ කිරිත් ඇතුළත්', 'Includes today’s latex')}</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'කිරි ලබාගන්නා ආයතනය', 'Buyer Company')}
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm outline-none focus:border-[#1e6637]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {t(lang, 'ලොරි අංකය', 'Lorry No.')}
                  </label>
                  <input
                    type="text"
                    value={lorryNumber}
                    onChange={(e) => setLorryNumber(e.target.value)}
                    placeholder="WP LB-4582"
                    className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {t(lang, 'බිල් අංකය', 'Receipt #')}
                  </label>
                  <input
                    type="text"
                    value={receiptNo}
                    onChange={(e) => setReceiptNo(e.target.value)}
                    placeholder="LL-1194"
                    className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Tank vs Lorry Liters */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#f4f6f3] p-3.5 rounded-2xl">
              <div>
                <div className="text-[11px] font-bold text-slate-500">
                  {t(lang, 'අපේ ටැංකි සටහන', 'Estate Tank')}
                </div>
                <div className="text-xl font-extrabold text-[#123d22] mt-0.5">
                  {expectedTankForDate.toLocaleString()} L
                </div>
                <button
                  type="button"
                  onClick={() => setLorryLiters(String(expectedTankForDate))}
                  className="text-[11px] font-extrabold text-[#1e6637] hover:underline cursor-pointer"
                >
                  {t(lang, 'මෙම අගය ගන්න →', 'Copy →')}
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[#123d22] mb-1">
                  {t(lang, 'ලොරියේ ලීටර් *', 'Lorry Liters *')}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  required
                  value={lorryLiters}
                  onChange={(e) => setLorryLiters(e.target.value)}
                  placeholder="950"
                  className="w-full text-lg font-extrabold px-3 py-2 rounded-xl border-2 border-[#84cc16] bg-white outline-none"
                />
              </div>

              <div className="col-span-2 sm:col-span-1 flex sm:flex-col items-center sm:items-start justify-between sm:justify-center pt-1 sm:pt-0">
                <span className="text-[11px] font-bold text-slate-500">
                  {t(lang, 'වෙනස (Variance):', 'Variance:')}
                </span>
                {parsedLorryLiters > 0 ? (
                  <span
                    className={`inline-flex items-center gap-1 text-sm font-extrabold ${
                      varianceLiters < 0 ? 'text-rose-600' : 'text-[#1e6637]'
                    }`}
                  >
                    {varianceLiters < 0 && <AlertTriangle className="w-3.5 h-3.5" />}
                    {varianceLiters > 0 ? `+${varianceLiters} L` : `${varianceLiters} L`}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </div>
            </div>

            {/* Bole 150 -> x0.4 Box (2x2 Mobile Grid) */}
            <div className="bg-[#eef8dc] border border-[#c4f06b] rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-[#11381e] font-extrabold text-xs">
                <Scale className="w-4 h-4 text-[#1e6637]" />
                <span>{t(lang, 'බෝලේ (ඝනත්වය) සහ වියළි රබර් ගණනය', 'Bole & Dry Kg Calculation')}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#1c542e] mb-1">
                    {t(lang, 'බෝලේ අගය', 'Bole Reading')}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={boleReading}
                    onChange={(e) => setBoleReading(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-white font-extrabold text-sm outline-none"
                  />
                  <div className="flex gap-1 mt-1">
                    {[140, 150, 160].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setBoleReading(String(val));
                          if (val === 150) setFactor('0.4');
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold cursor-pointer ${
                          Number(boleReading) === val
                            ? 'bg-[#1e6637] text-white'
                            : 'bg-white/80 text-slate-700'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1c542e] mb-1">
                    {t(lang, 'ගුණ කරන අගය', 'Factor')}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.0001"
                    value={factor}
                    onChange={(e) => setFactor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-white font-extrabold text-sm outline-none"
                  />
                  {parsedBole !== 150 &&
                    parsedBole > 0 &&
                    Number(factor) !== suggestedProportionalFactor && (
                      <button
                        type="button"
                        onClick={() => setFactor(String(suggestedProportionalFactor))}
                        className="mt-1 text-[10px] font-extrabold text-[#1e6637] underline cursor-pointer"
                      >
                        {suggestedProportionalFactor} ?
                      </button>
                    )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1c542e] mb-1">
                    {t(lang, 'වියළි රබර් (kg)', 'Dry Rubber (kg)')}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={manualDryKg !== '' ? manualDryKg : computedDryKg || ''}
                    onChange={(e) => setManualDryKg(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#84cc16] font-extrabold text-sm text-[#11381e] outline-none"
                  />
                  <div className="text-[10px] text-[#1c542e] mt-0.5 truncate">
                    {parsedLorryLiters || 0}×{parsedFactor}={computedDryKg}kg
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1c542e] mb-1">
                    {t(lang, '1kg මිල (රු.)', 'Rate/kg (Rs.)')}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={ratePerKg}
                    onChange={(e) => setRatePerKg(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-white font-extrabold text-sm outline-none"
                  />
                  <div className="text-[10px] font-extrabold text-[#1e6637] mt-0.5 truncate">
                    {formatRs(grossAmount)}
                  </div>
                </div>
              </div>
            </div>

            {/* Deductions (3 compact cols) + Net Payout */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1 truncate">
                  {t(lang, 'ඇමෝනියා (-)', 'Ammonia (-)')}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={ammoniaDed}
                  onChange={(e) => setAmmoniaDed(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f9faf8] text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1 truncate">
                  {t(lang, 'ප්‍රවාහන (-)', 'Transport (-)')}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={transportDed}
                  onChange={(e) => setTransportDed(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f9faf8] text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1 truncate">
                  {t(lang, 'වෙනත් (-)', 'Other (-)')}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={otherDed}
                  onChange={(e) => setOtherDed(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f9faf8] text-xs font-bold"
                />
              </div>
            </div>

            {/* Final Net Payout Card */}
            <div className="bg-[#d8f59d] text-[#141a15] rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-[#2d401c] font-bold">
                  {t(lang, 'අතට ලැබෙන ශුද්ධ මුදල (Net Payout)', 'Net Payout Receivable')}
                </div>
                <div className="text-2xl font-extrabold text-[#141a15] mt-0.5">
                  {formatRs(netAmount)}
                </div>
              </div>
              <Calculator className="w-7 h-7 text-[#5ea81e] shrink-0" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emptiesTank}
                    onChange={(e) => setEmptiesTank(e.target.checked)}
                    className="w-4 h-4 rounded text-[#1e6637]"
                  />
                  <span>{t(lang, 'බැරල් 3 හිස් විය (Reset)', 'Barrels Emptied')}</span>
                </label>

                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="px-3 py-1.5 rounded-full border border-slate-200 text-xs font-extrabold text-[#141a15] bg-[#f6f7f6]"
                >
                  <option value="pending">
                    {t(lang, '⏳ මාස අවසානයේ මුදල් ලැබේ (Pending)', '⏳ Month-End Pending')}
                  </option>
                  <option value="paid">{t(lang, '✓ මුදල් ලැබුණි (Paid)', '✓ Paid')}</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {editingId
                    ? t(lang, 'ලොරි වාර්තාව යාවත්කාලීන කරන්න', 'Update Record')
                    : t(lang, 'ලොරි වාර්තාව සුරකින්න', 'Save Lorry Pickup')}
                </span>
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {error}
              </div>
            )}
          </form>
        )
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center gap-2.5 text-amber-900 text-xs font-semibold">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            {t(
              lang,
              'ලොරි බිල්පත් සහ මුදල් විස්තර ඇතුළත් කිරීම වතු හිමිකරු විසින් සිදු කරයි.',
              'Entering lorry settlement bills is restricted to the Estate Owner.'
            )}
          </span>
        </div>
      )}

      {/* Comparison Bar Chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-5">
          <h3 className="font-extrabold text-sm sm:text-base text-[#123d22] mb-1">
            {t(lang, 'අපේ ටැංකිය vs ලොරියේ මිනුම (L)', 'Estate Tank vs. Lorry Liters')}
          </h3>
          <div className="h-52 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2ee" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '16px', border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  dataKey="estateLiters"
                  name={t(lang, 'අපේ ලීටර්', 'Estate L')}
                  fill="#c9efb2"
                  radius={[8, 8, 8, 8]}
                />
                <Bar
                  dataKey="lorryLiters"
                  name={t(lang, 'ලොරි ලීටර්', 'Lorry L')}
                  fill="#1e6637"
                  radius={[8, 8, 8, 8]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Lorry Pickup History — Mobile Cards on Phone, Table on Desktop */}
      <div className="space-y-3">
        <h3 className="font-extrabold text-sm sm:text-base text-[#123d22] px-1">
          {t(lang, 'පසුගිය ලොරි වාර්තා', 'Lorry Pickup History')}
        </h3>

        {sortedCollections.length === 0 ? (
          <div className="bg-white rounded-[24px] p-8 text-center text-xs font-semibold text-slate-400 border border-slate-100">
            {t(lang, 'තවම ලොරි වාර්තා ඇතුළත් කර නැත.', 'No lorry collections recorded yet.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedCollections.map((c) => {
              const deds =
                Number(c.ammoniaDeduction) +
                Number(c.transportDeduction) +
                Number(c.otherDeduction);
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-[24px] p-4 border border-slate-100 shadow-[0_4px_18px_rgba(17,60,33,0.04)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm text-[#123d22]">
                        {formatDateFriendly(c.collectionDate, lang)}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{c.companyName}</div>
                    </div>

                    {isOwner && (
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            c.paymentStatus === 'paid'
                              ? 'bg-[#e8f8ed] text-[#1a7a3a]'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {c.paymentStatus === 'paid'
                            ? t(lang, 'ලැබුණි', 'Paid')
                            : t(lang, 'ලැබීමට', 'Pending')}
                        </span>
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="w-7 h-7 rounded-full bg-[#f4f6f3] hover:bg-[#eef8dc] text-slate-600 flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                t(lang, 'මෙම වාර්තාව මකන්නද?', 'Delete this lorry record?')
                              )
                            ) {
                              deleteLorryCollection(c.id);
                            }
                          }}
                          className="w-7 h-7 rounded-full bg-[#f4f6f3] hover:bg-rose-50 text-rose-500 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 3 Pill Metrics */}
                  <div className="grid grid-cols-3 gap-2 text-center bg-[#f8faf7] p-2.5 rounded-2xl">
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        {t(lang, 'ලොරි ලීටර්', 'Lorry L')}
                      </div>
                      <div className="text-xs sm:text-sm font-extrabold text-[#123d22]">
                        {c.lorryMeasuredLiters} L
                      </div>
                      <div
                        className={`text-[10px] font-bold ${
                          c.varianceLiters < 0 ? 'text-rose-600' : 'text-[#1e6637]'
                        }`}
                      >
                        ({c.varianceLiters > 0 ? `+${c.varianceLiters}` : c.varianceLiters}L)
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        {t(lang, 'බෝලේ', 'Bole')}
                      </div>
                      <div className="text-xs sm:text-sm font-extrabold text-[#123d22]">
                        {c.boleReading}
                      </div>
                      <div className="text-[10px] font-bold text-[#1e6637]">
                        ×{c.multiplierFactor}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        {t(lang, 'වියළි බර', 'Dry Kg')}
                      </div>
                      <div className="text-xs sm:text-sm font-extrabold text-[#123d22]">
                        {c.dryRubberKg} kg
                      </div>
                      {isOwner && (
                        <div className="text-[10px] text-slate-500">@{c.ratePerKg}</div>
                      )}
                    </div>
                  </div>

                  {isOwner && (
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                      <span className="text-slate-500 font-semibold">
                        {deds > 0
                          ? `${t(lang, 'අඩුකිරීම්:', 'Ded:')} ${formatRs(deds)}`
                          : t(lang, 'අඩුකිරීම් නැත', 'No deductions')}
                      </span>
                      <span className="text-base font-extrabold text-[#1e6637]">
                        {formatRs(c.netAmount)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
