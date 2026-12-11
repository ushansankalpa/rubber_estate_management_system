import React, { useMemo, useState } from 'react';
import { Package, Receipt, Trash2, Plus } from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import { EXPENSE_CATEGORY_LABELS, formatDateFriendly, t } from '../i18n/translations';
import { calculateScrapStockKg, formatRs, getTodayISO, round2 } from '../utils/calculations';
import { ExpenseCategory, ScrapRecordType } from '../types/estate';

export const ScrapAndExpensesPage: React.FC = () => {
  const {
    lang,
    db,
    user,
    addScrapRecord,
    deleteScrapRecord,
    addEstateExpense,
    deleteEstateExpense,
  } = useEstate();

  const scrapStockKg = useMemo(
    () => calculateScrapStockKg(db.scrapRecords),
    [db.scrapRecords]
  );

  // Scrap form state
  const [scrapType, setScrapType] = useState<ScrapRecordType>('collected');
  const [scrapDate, setScrapDate] = useState<string>(getTodayISO());
  const [scrapKg, setScrapKg] = useState<string>('');
  const [scrapRate, setScrapRate] = useState<string>('350');
  const [buyerName, setBuyerName] = useState<string>('');
  const [scrapNotes, setScrapNotes] = useState<string>('');

  // Expense form state
  const [expDate, setExpDate] = useState<string>(getTodayISO());
  const [expCat, setExpCat] = useState<ExpenseCategory>('ammonia_acid');
  const [expDesc, setExpDesc] = useState<string>('');
  const [expAmount, setExpAmount] = useState<string>('');

  const handleAddScrap = async (e: React.FormEvent) => {
    e.preventDefault();
    const kg = Number(scrapKg) || 0;
    if (kg <= 0) return;
    const rate = scrapType === 'sold' ? Number(scrapRate) || 0 : 0;
    const total = scrapType === 'sold' ? round2(kg * rate) : 0;

    await addScrapRecord({
      recordDate: scrapDate,
      recordType: scrapType,
      weightKg: kg,
      ratePerKg: rate,
      totalAmount: total,
      buyerName: scrapType === 'sold' ? buyerName.trim() : '',
      notes: scrapNotes.trim(),
    });
    setScrapKg('');
    setScrapNotes('');
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount) || 0;
    if (amt <= 0) return;

    await addEstateExpense({
      expenseDate: expDate,
      category: expCat,
      description:
        expDesc.trim() || EXPENSE_CATEGORY_LABELS[expCat][lang],
      amount: amt,
      recordedBy: user?.fullName || '',
    });
    setExpAmount('');
    setExpDesc('');
  };

  const sortedScrap = useMemo(
    () => [...db.scrapRecords].sort((a, b) => b.recordDate.localeCompare(a.recordDate)),
    [db.scrapRecords]
  );

  const sortedExpenses = useMemo(
    () => [...db.estateExpenses].sort((a, b) => b.expenseDate.localeCompare(a.expenseDate)),
    [db.estateExpenses]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          {t(lang, 'ඔට්ටපාලු ආදායම් සහ වත්තේ වෙනත් වියදම්', 'Scrap Rubber (ඔට්ටපාලු) & Estate Expenses')}
        </h1>
        <p className="text-sm text-slate-600">
          {t(
            lang,
            'ඔට්ටපාලු එකතු කිරීම්/විකිණීම් සහ පොහොර, ඇමෝනියා, එළිපෙහෙළි කිරීම් වැනි වියදම් සටහන් කරන්න',
            'Track cup-lump/scrap rubber stock & sales alongside fertilizer, ammonia, and maintenance expenses'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* LEFT: SCRAP RUBBER (ඔට්ටපාලු) */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                <Package className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-bold text-amber-800">
                  {t(lang, 'ගබඩාවේ දැනට ඉතිරි ඔට්ටපාලු තොගය', 'Current Scrap Rubber Stock')}
                </div>
                <div className="text-2xl font-extrabold text-amber-950">{scrapStockKg} kg</div>
              </div>
            </div>
          </div>

          <form onSubmit={handleAddScrap} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScrapType('collected')}
                className={`py-2.5 px-3 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                  scrapType === 'collected'
                    ? 'border-amber-600 bg-amber-50 text-amber-950'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                {t(lang, '+ ඔට්ටපාලු එකතු කිරීම', '+ Scrap Collected')}
              </button>
              <button
                type="button"
                onClick={() => setScrapType('sold')}
                className={`py-2.5 px-3 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                  scrapType === 'sold'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                {t(lang, '💰 ඔට්ටපාලු විකිණීම', '💰 Scrap Sold')}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'දිනය', 'Date')}
                </label>
                <input
                  type="date"
                  required
                  value={scrapDate}
                  onChange={(e) => setScrapDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'බර (kg) *', 'Weight (kg) *')}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={scrapKg}
                  onChange={(e) => setScrapKg(e.target.value)}
                  placeholder="25"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-extrabold"
                />
              </div>
            </div>

            {scrapType === 'sold' && (
              <div className="grid grid-cols-2 gap-3 bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t(lang, '1kg මිල (රු.)', 'Price per kg (Rs.)')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={scrapRate}
                    onChange={(e) => setScrapRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t(lang, 'ගැනුම්කරු', 'Buyer Name')}
                  </label>
                  <input
                    type="text"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder={t(lang, 'වෙළඳසැලේ නම', 'Buyer')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div className="col-span-2 text-xs font-extrabold text-emerald-900">
                  {t(lang, 'ලැබෙන මුළු මුදල:', 'Total Sale Income:')}{' '}
                  {formatRs(round2((Number(scrapKg) || 0) * (Number(scrapRate) || 0)))}
                </div>
              </div>
            )}

            <input
              type="text"
              value={scrapNotes}
              onChange={(e) => setScrapNotes(e.target.value)}
              placeholder={t(lang, 'සටහන් (අත්‍යවශ්‍ය නොවේ)', 'Optional notes')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {scrapType === 'collected'
                ? t(lang, 'ඔට්ටපාලු එකතුව සුරකින්න', 'Save Scrap Collection')
                : t(lang, 'ඔට්ටපාලු විකිණීම සුරකින්න', 'Save Scrap Sale')}
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pt-2 border-t border-slate-100">
            {sortedScrap.map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-slate-100 text-sm"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {rec.weightKg} kg{' '}
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                        rec.recordType === 'sold'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {rec.recordType === 'sold'
                        ? t(lang, 'විකිණීම', 'Sold')
                        : t(lang, 'එකතු කිරීම', 'Collected')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatDateFriendly(rec.recordDate, lang)}
                    {rec.notes ? ` • ${rec.notes}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  {rec.recordType === 'sold' && (
                    <span className="font-extrabold text-emerald-800">
                      +{formatRs(rec.totalAmount)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteScrapRecord(rec.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: ESTATE EXPENSES */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3 bg-rose-50 border border-rose-200 rounded-2xl p-4">
            <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-rose-950">
                {t(lang, 'වත්තේ වෙනත් වියදම් සටහන්', 'Estate Maintenance & Supply Expenses')}
              </div>
              <div className="text-xs text-rose-700">
                {t(lang, 'ඇමෝනියා, පොහොර, උපකරණ සහ එළිපෙහෙළි කිරීම්', 'Ammonia, fertilizer, knives & clearing')}
              </div>
            </div>
          </div>

          <form onSubmit={handleAddExpense} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'දිනය', 'Date')}
                </label>
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(lang, 'වියදම් වර්ගය', 'Category')}
                </label>
                <select
                  value={expCat}
                  onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
                >
                  {(Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {EXPENSE_CATEGORY_LABELS[cat][lang]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'වියදම් මුදල (රු.) *', 'Expense Amount (Rs.) *')}
              </label>
              <input
                type="number"
                min="1"
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="3500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-extrabold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'විස්තරය', 'Description')}
              </label>
              <input
                type="text"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder={t(
                  lang,
                  'උදා: රබර් පොහොර මිටි 2ක් / තණකොළ කැපීම',
                  'e.g. 2 bags fertilizer / weeding labor'
                )}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t(lang, 'වියදම සටහන් කරන්න', 'Save Expense')}
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pt-2 border-t border-slate-100">
            {sortedExpenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-slate-100 text-sm"
              >
                <div>
                  <div className="font-bold text-slate-900">{exp.description}</div>
                  <div className="text-xs text-slate-500">
                    {formatDateFriendly(exp.expenseDate, lang)} •{' '}
                    {EXPENSE_CATEGORY_LABELS[exp.category][lang]}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-extrabold text-rose-700">-{formatRs(exp.amount)}</span>
                  <button
                    type="button"
                    onClick={() => deleteEstateExpense(exp.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
