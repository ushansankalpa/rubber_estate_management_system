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

  const [mobileSection, setMobileSection] = useState<'scrap' | 'expenses'>('scrap');

  const scrapStockKg = useMemo(
    () => calculateScrapStockKg(db.scrapRecords),
    [db.scrapRecords]
  );

  // Scrap form state
  const [scrapType, setScrapType] = useState<ScrapRecordType>('collected');
  const [scrapDate, setScrapDate] = useState<string>(getTodayISO());
  const [scrapKg, setScrapKg] = useState<string>('');
  const [scrapRate, setScrapRate] = useState<string>('380');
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
      description: expDesc.trim() || EXPENSE_CATEGORY_LABELS[expCat][lang],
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

  const totalExpensesAll = useMemo(
    () => sortedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [sortedExpenses]
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[#141a15] tracking-tight">
          {t(lang, 'ඔට්ටපාලු සහ වතු වියදම්', 'Scrap Rubber & Expenses')}
        </h1>
        <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
          {t(
            lang,
            'ඔට්ටපාලු තොග/විකිණීම් සහ පොහොර, ඇමෝනියා, එළිපෙහෙළි කිරීම් වියදම්',
            'Track scrap rubber stock/sales and estate maintenance costs'
          )}
        </p>
      </div>

      {/* Mobile Segmented Switcher */}
      <div className="xl:hidden flex bg-white p-1 rounded-full border border-slate-200/80 shadow-2xs">
        <button
          type="button"
          onClick={() => setMobileSection('scrap')}
          className={`flex-1 py-2.5 rounded-full text-xs font-extrabold transition cursor-pointer ${
            mobileSection === 'scrap'
              ? 'bg-[#d8f59d] text-[#141a15] shadow-2xs'
              : 'text-slate-600'
          }`}
        >
          {t(lang, `ඔට්ටපාලු (${scrapStockKg} kg)`, `Scrap (${scrapStockKg} kg)`)}
        </button>
        <button
          type="button"
          onClick={() => setMobileSection('expenses')}
          className={`flex-1 py-2.5 rounded-full text-xs font-extrabold transition cursor-pointer ${
            mobileSection === 'expenses'
              ? 'bg-[#d8f59d] text-[#141a15] shadow-2xs'
              : 'text-slate-600'
          }`}
        >
          {t(lang, 'වත්තේ වෙනත් වියදම්', 'Estate Expenses')}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* LEFT: SCRAP RUBBER */}
        <div
          className={`${
            mobileSection === 'scrap' ? 'block' : 'hidden xl:block'
          } bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-6 space-y-4`}
        >
          {/* Hero Lime/Amber Stock Banner */}
          <div className="bg-gradient-to-br from-[#d6f594] to-[#b8e85d] rounded-[22px] p-4 flex items-center justify-between text-[#11381e]">
            <div>
              <div className="text-[11px] font-extrabold opacity-80">
                {t(lang, 'ගබඩාවේ දැනට ඉතිරි ඔට්ටපාලු තොගය', 'Current Scrap Stock in Shed')}
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold mt-0.5">{scrapStockKg} kg</div>
            </div>
            <div className="w-11 h-11 rounded-full bg-white/70 flex items-center justify-center">
              <Package className="w-5 h-5 text-[#1e6637]" />
            </div>
          </div>

          <form onSubmit={handleAddScrap} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2 bg-[#f4f6f3] p-1 rounded-full">
              <button
                type="button"
                onClick={() => setScrapType('collected')}
                className={`py-2 px-3 rounded-full text-xs font-extrabold cursor-pointer transition ${
                  scrapType === 'collected'
                    ? 'bg-[#d8f59d] text-[#141a15] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                {t(lang, '+ එකතු කිරීම', '+ Collected')}
              </button>
              <button
                type="button"
                onClick={() => setScrapType('sold')}
                className={`py-2 px-3 rounded-full text-xs font-extrabold cursor-pointer transition ${
                  scrapType === 'sold'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                {t(lang, '💰 විකිණීම', '💰 Sold')}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'දිනය', 'Date')}
                </label>
                <input
                  type="date"
                  required
                  value={scrapDate}
                  onChange={(e) => setScrapDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'බර (kg) *', 'Weight (kg) *')}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0.1"
                  required
                  value={scrapKg}
                  onChange={(e) => setScrapKg(e.target.value)}
                  placeholder="25"
                  className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-extrabold"
                />
              </div>
            </div>

            {scrapType === 'sold' && (
              <div className="grid grid-cols-2 gap-2.5 bg-[#eef8dc] p-3.5 rounded-2xl border border-[#c4f06b]">
                <div>
                  <label className="block text-[11px] font-bold text-[#1c542e] mb-1">
                    {t(lang, '1kg මිල (රු.)', 'Rate/kg (Rs.)')}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    value={scrapRate}
                    onChange={(e) => setScrapRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white text-sm font-extrabold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#1c542e] mb-1">
                    {t(lang, 'ගැනුම්කරු', 'Buyer')}
                  </label>
                  <input
                    type="text"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder={t(lang, 'වෙළඳසැල', 'Shop')}
                    className="w-full px-3 py-2 rounded-xl bg-white text-sm"
                  />
                </div>
                <div className="col-span-2 text-xs font-extrabold text-[#11381e]">
                  {t(lang, 'මුළු මුදල:', 'Total:')}{' '}
                  {formatRs(round2((Number(scrapKg) || 0) * (Number(scrapRate) || 0)))}
                </div>
              </div>
            )}

            <input
              type="text"
              value={scrapNotes}
              onChange={(e) => setScrapNotes(e.target.value)}
              placeholder={t(lang, 'සටහන් (අත්‍යවශ්‍ය නොවේ)', 'Optional notes')}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#1e6637] hover:bg-[#154d29] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>
                {scrapType === 'collected'
                  ? t(lang, 'ඔට්ටපාලු එකතුව සුරකින්න', 'Save Scrap Collection')
                  : t(lang, 'ඔට්ටපාලු විකිණීම සුරකින්න', 'Save Scrap Sale')}
              </span>
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            {sortedScrap.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                {t(lang, 'තවම ඔට්ටපාලු සටහන් නොමැත', 'No scrap records yet')}
              </div>
            ) : (
              sortedScrap.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#f8faf7] border border-slate-100 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#123d22] flex items-center gap-1.5">
                      <span>{rec.weightKg} kg</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                          rec.recordType === 'sold'
                            ? 'bg-[#e8f8ed] text-[#1a7a3a]'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {rec.recordType === 'sold'
                          ? t(lang, 'විකිණීම', 'Sold')
                          : t(lang, 'එකතුව', 'Stored')}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {formatDateFriendly(rec.recordDate, lang)}
                      {rec.notes ? ` • ${rec.notes}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {rec.recordType === 'sold' && (
                      <span className="font-extrabold text-[#1e6637]">
                        +{formatRs(rec.totalAmount)}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteScrapRecord(rec.id)}
                      className="w-7 h-7 rounded-full bg-white text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT: ESTATE EXPENSES */}
        <div
          className={`${
            mobileSection === 'expenses' ? 'block' : 'hidden xl:block'
          } bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-6 space-y-4`}
        >
          <div className="bg-[#f4f6f3] rounded-[22px] p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-500">
                {t(lang, 'සටහන් වූ මුළු වතු වියදම්', 'Recorded Estate Expenses')}
              </div>
              <div className="text-2xl font-extrabold text-[#123d22] mt-0.5">
                {formatRs(totalExpensesAll)}
              </div>
            </div>
            <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>

          <form onSubmit={handleAddExpense} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'දිනය', 'Date')}
                </label>
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t(lang, 'වියදම් වර්ගය', 'Category')}
                </label>
                <select
                  value={expCat}
                  onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
                  className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm font-bold"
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
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {t(lang, 'වියදම් මුදල (රු.) *', 'Amount (Rs.) *')}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="3500"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8] text-base font-extrabold"
              />
            </div>

            <input
              type="text"
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              placeholder={t(lang, 'විස්තරය (උදා: පොහොර මිටි 2ක්)', 'Description')}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#123d22] hover:bg-[#1e6637] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{t(lang, 'වියදම සටහන් කරන්න', 'Save Expense')}</span>
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            {sortedExpenses.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                {t(lang, 'තවම වියදම් සටහන් නොමැත', 'No expenses recorded yet')}
              </div>
            ) : (
              sortedExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#f8faf7] border border-slate-100 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#123d22] truncate">{exp.description}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {formatDateFriendly(exp.expenseDate, lang)} •{' '}
                      {EXPENSE_CATEGORY_LABELS[exp.category][lang]}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-rose-600">-{formatRs(exp.amount)}</span>
                    <button
                      type="button"
                      onClick={() => deleteEstateExpense(exp.id)}
                      className="w-7 h-7 rounded-full bg-white text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
