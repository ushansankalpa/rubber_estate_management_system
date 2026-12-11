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
import { formatDateFriendly, t } from '../i18n/translations';
import {
  calculateTankStock,
  formatRs,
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

  // Form state for adding/editing a lorry pickup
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
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [receiptNo, setReceiptNo] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Expected tank liters up to collectionDate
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

  // When Bole reading is changed to 150, auto-set 0.4; also show suggested proportional factor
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
    setPaymentStatus('paid');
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
        'Lorry collection record saved successfully!'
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
          dryKg: c.dryRubberKg,
        })),
    [db.lorryCollections]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          {t(lang, 'කිරි ටැංකිය සහ ලොරි බෝලේ ගණනය', 'Latex Tank & Lorry Bole Settlement')}
        </h1>
        <p className="text-sm text-slate-600">
          {t(
            lang,
            'ටැංකියේ එකතු වූ කිරි ප්‍රමාණය සහ සමාගමේ ලොරියෙන් ලැබෙන බෝලේ (ඝනත්වය), වියළි කිලෝ සහ මුදල් පරීක්ෂාව',
            'Compare estate tank records against lorry measurements, Bole readings (150 → ×0.4), and payouts'
          )}
        </p>
      </div>

      {/* Live Tank Visual Gauge */}
      <TankGaugeWidget
        lang={lang}
        tank={liveTank}
        capacityLiters={db.settings.tankCapacityLiters}
        showValue={isOwner}
      />

      {/* Lorry Entry Form (Owner Only) */}
      {isOwner ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {editingId
                    ? t(lang, 'ලොරි වාර්තාව සංස්කරණය කරන්න', 'Edit Lorry Collection')
                    : t(lang, 'නව ලොරි කිරි ලබාදීමක් ඇතුළත් කරන්න', 'Record New Lorry Collection')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(
                    lang,
                    'ලොරි බිලේ සඳහන් ලීටර්, බෝලේ අගය සහ කිලෝවක මිල ඇතුළත් කරන්න',
                    'Enter actual measured liters, Bole reading, factor, and rate per dry kg'
                  )}
                </p>
              </div>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-xl bg-stone-100 cursor-pointer"
              >
                {t(lang, 'අවලංගු කරන්න (Cancel)', 'Cancel Edit')}
              </button>
            )}
          </div>

          {/* Row 1: Date & Company */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'ලොරිය පැමිණි දිනය', 'Collection Date')}
              </label>
              <input
                type="date"
                required
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm outline-none focus:border-emerald-600"
              />
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTodayLatex}
                  onChange={(e) => setIncludeTodayLatex(e.target.checked)}
                  className="rounded text-emerald-700"
                />
                <span>
                  {t(
                    lang,
                    'මෙම දිනයේ කැපූ කිරිත් මෙයට ඇතුළත්',
                    'Includes latex tapped on this date'
                  )}
                </span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'කිරි ලබාගන්නා ආයතනය', 'Buyer Company Name')}
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'ලොරි අංකය / බිල් අංකය', 'Lorry / Receipt No.')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={lorryNumber}
                  onChange={(e) => setLorryNumber(e.target.value)}
                  placeholder="WP LB-4582"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600"
                />
                <input
                  type="text"
                  value={receiptNo}
                  onChange={(e) => setReceiptNo(e.target.value)}
                  placeholder={t(lang, 'බිල් අංකය', 'Receipt #')}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Row 2: Tank Comparison & Actual Liters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-stone-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-500">
                {t(
                  lang,
                  'අපේ දෛනික සටහන් අනුව ටැංකියේ කිරි',
                  'Estate Recorded Tank Liters'
                )}
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {expectedTankForDate.toLocaleString()} L
              </div>
              <button
                type="button"
                onClick={() => setLorryLiters(String(expectedTankForDate))}
                className="mt-1 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                {t(lang, 'මෙම අගය ලොරි ලීටර් ලෙස ගන්න →', 'Copy to Lorry Liters →')}
              </button>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-emerald-900 mb-1">
                {t(lang, 'ලොරියෙන් මැන ගත් සැබෑ ලීටර් ගණන *', 'Actual Lorry Measured Liters *')}
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={lorryLiters}
                onChange={(e) => setLorryLiters(e.target.value)}
                placeholder={t(lang, 'උදා: 950', 'e.g. 950')}
                className="w-full text-xl font-extrabold px-3.5 py-2.5 rounded-xl border-2 border-emerald-500 bg-white outline-none"
              />
            </div>

            <div className="flex flex-col justify-center">
              <div className="text-xs font-bold text-slate-500">
                {t(lang, 'ලීටර් වෙනස (ලොරිය - අපේ සටහන)', 'Liter Variance (Lorry vs Estate)')}
              </div>
              {parsedLorryLiters > 0 ? (
                <div
                  className={`mt-1 inline-flex items-center gap-1.5 text-lg font-extrabold ${
                    varianceLiters < 0
                      ? 'text-rose-600'
                      : varianceLiters > 0
                      ? 'text-emerald-700'
                      : 'text-slate-800'
                  }`}
                >
                  {varianceLiters < 0 && <AlertTriangle className="w-4 h-4" />}
                  {varianceLiters > 0 ? `+${varianceLiters} L` : `${varianceLiters} L`}
                  <span className="text-xs font-semibold text-slate-500">
                    {varianceLiters === 0
                      ? t(lang, '(හරියටම සමානයි)', '(Exact match)')
                      : varianceLiters < 0
                      ? t(lang, '(අඩුවීමක්)', '(Shortage)')
                      : t(lang, '(වැඩිවීමක්)', '(Surplus)')}
                  </span>
                </div>
              ) : (
                <div className="text-sm text-slate-400 mt-1">—</div>
              )}
            </div>
          </div>

          {/* Row 3: BOLE (Metrolac) & Dry Kg Calculator */}
          <div className="bg-emerald-50/60 border-2 border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-emerald-950 font-extrabold text-sm">
              <Scale className="w-4 h-4 text-emerald-700" />
              <span>
                {t(
                  lang,
                  '"බෝලේ" (ඝනත්වය) සහ වියළි රබර් කිලෝ ගණනය (උදා: බෝලේ 150 → ලීටර් × 0.4)',
                  'Bole (Density) & Dry Rubber Weight Calculation (Bole 150 → Liters × 0.4)'
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'බෝලේ අගය (Bole Reading)', 'Bole Reading')}
                </label>
                <input
                  type="number"
                  step="1"
                  value={boleReading}
                  onChange={(e) => setBoleReading(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-extrabold text-base outline-none focus:border-emerald-600"
                />
                <div className="flex gap-1.5 mt-1.5">
                  {[140, 150, 160].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setBoleReading(String(val));
                        if (val === 150) setFactor('0.4');
                      }}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold border cursor-pointer ${
                        Number(boleReading) === val
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'ගුණ කරන අගය (Factor)', 'Multiplier Factor')}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={factor}
                  onChange={(e) => setFactor(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-extrabold text-base outline-none focus:border-emerald-600"
                />
                {parsedBole !== 150 && parsedBole > 0 && Number(factor) !== suggestedProportionalFactor && (
                  <button
                    type="button"
                    onClick={() => setFactor(String(suggestedProportionalFactor))}
                    className="mt-1 text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    {t(
                      lang,
                      `අනුපාත අගය (${suggestedProportionalFactor}) ගන්න`,
                      `Use proportional (${suggestedProportionalFactor})`
                    )}
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'වියළි රබර් බර (Dry Kg)', 'Dry Rubber Weight (kg)')}
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={manualDryKg !== '' ? manualDryKg : computedDryKg || ''}
                  onChange={(e) => setManualDryKg(e.target.value)}
                  placeholder={String(computedDryKg)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-400 bg-white font-extrabold text-base text-emerald-950 outline-none"
                />
                <div className="text-[11px] text-slate-500 mt-1">
                  {parsedLorryLiters || 0} L × {parsedFactor} = <strong>{computedDryKg} kg</strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, '1 kg මිල (රු. / Rate per kg)', 'Price per 1 Dry Kg (Rs.)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={ratePerKg}
                  onChange={(e) => setRatePerKg(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-extrabold text-base outline-none focus:border-emerald-600"
                />
                <div className="text-[11px] text-emerald-800 font-bold mt-1">
                  {t(lang, 'දළ මුදල:', 'Gross:')} {formatRs(grossAmount)}
                </div>
              </div>
            </div>
          </div>

          {/* Row 4: Deductions & Final Payout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'ඇමෝනියා අඩුකිරීම් (රු.)', 'Ammonia Deduction')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={ammoniaDed}
                  onChange={(e) => setAmmoniaDed(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'ප්‍රවාහන ගාස්තු (රු.)', 'Transport Deduction')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={transportDed}
                  onChange={(e) => setTransportDed(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'වෙනත් අඩුකිරීම් (රු.)', 'Other Deductions')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={otherDed}
                  onChange={(e) => setOtherDed(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="lg:col-span-5 bg-emerald-900 text-white rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-emerald-200 font-semibold">
                  {t(lang, 'ලැබෙන ශුද්ධ මුදල (Net Payout)', 'Net Amount Receivable')}
                </div>
                <div className="text-2xl font-extrabold mt-0.5">{formatRs(netAmount)}</div>
                {totalDeductions > 0 && (
                  <div className="text-[11px] text-emerald-300">
                    {t(lang, 'මුළු අඩුකිරීම්:', 'Deductions:')} {formatRs(totalDeductions)}
                  </div>
                )}
              </div>
              <Calculator className="w-8 h-8 text-emerald-400 shrink-0" />
            </div>
          </div>

          {/* Options & Submit */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emptiesTank}
                  onChange={(e) => setEmptiesTank(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-700"
                />
                <span>
                  {t(
                    lang,
                    'ලොරියෙන් පසු ටැංකිය හිස් විය (Reset Tank)',
                    'Tank emptied by this pickup'
                  )}
                </span>
              </label>

              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white"
              >
                <option value="paid">{t(lang, '✓ මුදල් ලැබුණි (Paid)', '✓ Payment Received')}</option>
                <option value="pending">
                  {t(lang, '⏳ මුදල් ලැබීමට නියමිතයි (Pending)', '⏳ Payment Pending')}
                </option>
              </select>
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm flex items-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingId
                ? t(lang, 'ලොරි වාර්තාව යාවත්කාලීන කරන්න', 'Update Lorry Record')
                : t(lang, 'ලොරි වාර්තාව සුරකින්න', 'Save Lorry Collection')}
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold">
              {error}
            </div>
          )}
          {toast && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>{toast}</span>
            </div>
          )}
        </form>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 text-amber-900 text-sm">
          <Lock className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            {t(
              lang,
              'ලොරි බිල්පත් සහ මුදල් විස්තර ඇතුළත් කිරීම වතු හිමිකරු (Owner) විසින් සිදු කරයි.',
              'Entering lorry settlement bills and payouts is restricted to the Estate Owner.'
            )}
          </span>
        </div>
      )}

      {/* Visual Chart: Estate Recorded Tank Liters vs Lorry Measured Liters */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-extrabold text-base text-slate-900 mb-1">
            {t(
              lang,
              'අපේ ටැංකි සටහන සහ ලොරියේ මිනුම අතර සංසන්දනය',
              'Estate Recorded Tank Liters vs. Lorry Measured Liters'
            )}
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            {t(
              lang,
              'සෑම ලොරි ගමනකදීම අපේ සටහන් වූ කිරි ලීටර් සහ ලොරියෙන් මැන ගත් ලීටර් ගණන',
              'Comparison of recorded tank volume against actual buyer measurement per pickup'
            )}
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="estateLiters"
                  name={t(lang, 'අපේ සටහන් ලීටර් (Estate L)', 'Estate Liters')}
                  fill="#94a3b8"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="lorryLiters"
                  name={t(lang, 'ලොරියේ ලීටර් (Lorry L)', 'Lorry Liters')}
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* History Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-extrabold text-base text-slate-900">
            {t(lang, 'පසුගිය ලොරි කිරි භාරදීම් වාර්තා', 'Lorry Collection History')}
          </h3>
        </div>

        {sortedCollections.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {t(lang, 'තවම ලොරි වාර්තා ඇතුළත් කර නැත.', 'No lorry collections recorded yet.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-stone-50 text-xs font-bold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">{t(lang, 'දිනය', 'Date')}</th>
                  <th className="px-4 py-3">{t(lang, 'අපේ / ලොරි ලීටර්', 'Estate / Lorry L')}</th>
                  <th className="px-4 py-3">{t(lang, 'බෝලේ (Factor)', 'Bole (Factor)')}</th>
                  <th className="px-4 py-3">{t(lang, 'වියළි රබර්', 'Dry Kg')}</th>
                  {isOwner && (
                    <>
                      <th className="px-4 py-3">{t(lang, '1kg මිල', 'Rate/kg')}</th>
                      <th className="px-4 py-3">{t(lang, 'අඩුකිරීම්', 'Deductions')}</th>
                      <th className="px-4 py-3">{t(lang, 'ශුද්ධ මුදල', 'Net Payout')}</th>
                      <th className="px-4 py-3 text-right">{t(lang, 'ක්‍රියා', 'Actions')}</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedCollections.map((c) => {
                  const deds =
                    Number(c.ammoniaDeduction) +
                    Number(c.transportDeduction) +
                    Number(c.otherDeduction);
                  return (
                    <tr key={c.id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900">
                          {formatDateFriendly(c.collectionDate, lang)}
                        </div>
                        <div className="text-xs text-slate-500">{c.companyName}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900">
                          {c.lorryMeasuredLiters} L{' '}
                          <span className="text-xs font-normal text-slate-500">
                            ({t(lang, 'අපේ:', 'Est:')} {c.estateTankLiters}L)
                          </span>
                        </div>
                        <div
                          className={`text-xs font-bold ${
                            c.varianceLiters < 0 ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {c.varianceLiters > 0 ? `+${c.varianceLiters} L` : `${c.varianceLiters} L`}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-semibold">
                        {c.boleReading}{' '}
                        <span className="text-xs text-emerald-700 font-bold">
                          (×{c.multiplierFactor})
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-slate-900">
                        {c.dryRubberKg} kg
                      </td>
                      {isOwner && (
                        <>
                          <td className="px-4 py-3.5">{formatRs(c.ratePerKg)}</td>
                          <td className="px-4 py-3.5 text-rose-600 font-medium">
                            {deds > 0 ? formatRs(deds) : '—'}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-extrabold text-emerald-800">
                              {formatRs(c.netAmount)}
                            </div>
                            <span
                              className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                c.paymentStatus === 'paid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {c.paymentStatus === 'paid'
                                ? t(lang, 'ලැබුණි', 'Paid')
                                : t(lang, 'ලැබීමට ඇත', 'Pending')}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEdit(c)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-700 cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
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
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
