import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Droplets,
  Plus,
  Save,
  SunMedium,
  Trash2,
  Truck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import { DayStatus } from '../types/estate';
import { formatDateFriendly, formatYearMonthLabel, t, WEEKDAYS_SHORT } from '../i18n/translations';
import { formatRs, getTodayISO, round2 } from '../utils/calculations';

function shiftDateISO(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export const DailyEntryPage: React.FC = () => {
  const { lang, db, upsertDailyLog, deleteDailyLog, user } = useEstate();

  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [calendarMonth, setCalendarMonth] = useState<string>(todayISO.slice(0, 7));
  const [showFullCalendarMobile, setShowFullCalendarMobile] = useState<boolean>(false);

  const existingLog = useMemo(
    () => db.dailyLogs.find((l) => l.logDate === selectedDate),
    [db.dailyLogs, selectedDate]
  );

  const activeWorkers = useMemo(
    () =>
      db.workers.filter(
        (w) => w.active || existingLog?.attendance.some((a) => a.workerId === w.id)
      ),
    [db.workers, existingLog]
  );

  const [status, setStatus] = useState<DayStatus>('tapped');
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [totalLiters, setTotalLiters] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setFormError(null);
    if (existingLog) {
      setStatus(existingLog.status);
      setSelectedWorkerIds(existingLog.attendance.map((a) => a.workerId));
      setTotalLiters(existingLog.totalLiters > 0 ? String(existingLog.totalLiters) : '');
      setNotes(existingLog.notes || '');
    } else {
      setStatus('tapped');
      setSelectedWorkerIds([]);
      setTotalLiters('');
      setNotes('');
    }
    setCalendarMonth(selectedDate.slice(0, 7));
  }, [selectedDate, existingLog]);

  const toggleWorker = (workerId: string) => {
    setSelectedWorkerIds((prev) =>
      prev.includes(workerId) ? prev.filter((id) => id !== workerId) : [...prev, workerId]
    );
  };

  const dailyWageTotal = useMemo(() => {
    if (status !== 'tapped') return 0;
    return selectedWorkerIds.reduce((sum, wid) => {
      const existingSnap = existingLog?.attendance.find(
        (a) => a.workerId === wid
      )?.dailyWageSnapshot;
      const workerRate =
        db.workers.find((w) => w.id === wid)?.dailyRate ?? db.settings.defaultDailyWage;
      return sum + (existingSnap ?? workerRate);
    }, 0);
  }, [status, selectedWorkerIds, existingLog, db.workers, db.settings.defaultDailyWage]);

  const parsedLiters = Number(totalLiters) || 0;
  const avgPerWorker =
    status === 'tapped' && selectedWorkerIds.length > 0 && parsedLiters > 0
      ? round2(parsedLiters / selectedWorkerIds.length)
      : 0;
  const estTodayDryKg = round2(parsedLiters * db.settings.defaultFactor);
  const estTodayIncome = round2(estTodayDryKg * db.settings.defaultRatePerKg);
  const estTodayNetAfterWages = round2(estTodayIncome - dailyWageTotal);

  const monthDailySummary = useMemo(() => {
    const logs = db.dailyLogs
      .filter((l) => l.logDate.startsWith(calendarMonth))
      .sort((a, b) => b.logDate.localeCompare(a.logDate));
    const totalLitersMonth = round2(
      logs.filter((l) => l.status === 'tapped').reduce((s, l) => s + Number(l.totalLiters || 0), 0)
    );
    const totalCalcIncomeMonth = round2(
      totalLitersMonth * db.settings.defaultFactor * db.settings.defaultRatePerKg
    );
    return { logs, totalLitersMonth, totalCalcIncomeMonth };
  }, [db.dailyLogs, calendarMonth, db.settings.defaultFactor, db.settings.defaultRatePerKg]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (status === 'tapped') {
      if (selectedWorkerIds.length === 0) {
        setFormError(
          t(
            lang,
            'කරුණාකර අද කිරි කැපීමට පැමිණි සේවකයින් තෝරන්න.',
            'Please select at least one worker who tapped today.'
          )
        );
        return;
      }
      if (parsedLiters <= 0) {
        setFormError(
          t(
            lang,
            'කරුණාකර අද දවසේ මුළු කිරි ලීටර් ගණන ඇතුළත් කරන්න.',
            'Please enter today’s total latex liters.'
          )
        );
        return;
      }
    }

    setSaving(true);
    try {
      const attendance =
        status === 'tapped'
          ? selectedWorkerIds.map((wid) => {
              const existingSnap = existingLog?.attendance.find(
                (a) => a.workerId === wid
              )?.dailyWageSnapshot;
              const workerRate =
                db.workers.find((w) => w.id === wid)?.dailyRate ?? db.settings.defaultDailyWage;
              return {
                workerId: wid,
                dailyWageSnapshot: existingSnap ?? workerRate,
              };
            })
          : [];

      await upsertDailyLog({
        id: existingLog?.id,
        logDate: selectedDate,
        status,
        totalLiters: status === 'tapped' ? parsedLiters : 0,
        attendance,
        notes: notes.trim(),
        recordedBy: user?.fullName || '',
      });

      setSavedToast(
        t(
          lang,
          `${formatDateFriendly(selectedDate, 'si')} දත්ත සුරකින ලදී!`,
          `Saved record for ${formatDateFriendly(selectedDate, 'en')}!`
        )
      );
      setTimeout(() => setSavedToast(null), 3500);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existingLog) return;
    if (
      window.confirm(
        t(lang, 'මෙම දිනයේ සටහන ඉවත් කිරීමට විශ්වාසද?', 'Delete this day’s record?')
      )
    ) {
      await deleteDailyLog(existingLog.id);
    }
  };

  // 7-day horizontal week strip centered on selectedDate (Reference Image 3 style!)
  const weekStrip = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const current = new Date(y, m - 1, d);
    const dayOfWeek = current.getDay(); // 0..6 (Sun..Sat)
    const logMap = new Map(db.dailyLogs.map((l) => [l.logDate, l]));

    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(y, m - 1, d - dayOfWeek + i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate()
      ).padStart(2, '0')}`;
      return {
        iso,
        dayNum: dt.getDate(),
        weekdayLabel: WEEKDAYS_SHORT[lang][i],
        log: logMap.get(iso),
      };
    });
  }, [selectedDate, db.dailyLogs, lang]);

  // Full Month Calendar Grid
  const calendarData = useMemo(() => {
    const [y, m] = calendarMonth.split('-').map(Number);
    const firstDayWeekday = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();

    const logByDate = new Map(db.dailyLogs.map((l) => [l.logDate, l]));
    const lorryDates = new Set(db.lorryCollections.map((c) => c.collectionDate));

    const cells: Array<{
      dateISO: string | null;
      dayNum: number | null;
      log?: (typeof db.dailyLogs)[number];
      hasLorry?: boolean;
    }> = [];

    for (let i = 0; i < firstDayWeekday; i++) {
      cells.push({ dateISO: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateISO: iso,
        dayNum: d,
        log: logByDate.get(iso),
        hasLorry: lorryDates.has(iso),
      });
    }
    return cells;
  }, [calendarMonth, db.dailyLogs, db.lorryCollections]);

  const shiftCalendarMonth = (delta: number) => {
    const [y, m] = calendarMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setCalendarMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-[#141a15] tracking-tight">
            {t(lang, 'දෛනික කිරි සටහන්', 'Daily Latex Entry')}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
            {formatDateFriendly(selectedDate, lang)}
          </p>
        </div>

        {selectedDate !== todayISO && (
          <button
            type="button"
            onClick={() => setSelectedDate(todayISO)}
            className="px-3.5 py-2 rounded-full bg-[#c4f06b] text-[#11381e] text-xs font-extrabold transition cursor-pointer shadow-2xs"
          >
            {t(lang, 'අද දිනය (Today)', 'Today')}
          </button>
        )}
      </div>

      {/* MOBILE WEEK STRIP CARD (Reference Image 3 "August 2025" Calendar Pill Strip) */}
      <div className="xl:hidden bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(17,60,33,0.04)] border border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[#1e6637]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="font-extrabold text-sm text-[#123d22] bg-transparent outline-none cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDateISO(selectedDate, -7))}
              className="w-7 h-7 rounded-full bg-[#f4f6f3] flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDateISO(selectedDate, 7))}
              className="w-7 h-7 rounded-full bg-[#f4f6f3] flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 7-Day Pill Strip */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {weekStrip.map((item) => {
            const active = item.iso === selectedDate;
            const st = item.log?.status;
            return (
              <button
                key={item.iso}
                type="button"
                onClick={() => setSelectedDate(item.iso)}
                className={`py-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active
                    ? 'bg-[#c4f06b] text-[#11381e] font-extrabold shadow-xs'
                    : 'text-slate-600 hover:bg-[#f4f6f3]'
                }`}
              >
                <span className="text-[10px] font-semibold opacity-75">{item.weekdayLabel}</span>
                <span className="text-xs font-extrabold">{String(item.dayNum).padStart(2, '0')}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    st === 'tapped'
                      ? 'bg-[#1e6637]'
                      : st === 'rain'
                      ? 'bg-sky-500'
                      : st === 'no_tapping'
                      ? 'bg-amber-400'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowFullCalendarMobile((v) => !v)}
          className="w-full pt-1 border-t border-slate-100 flex items-center justify-center gap-1 text-[11px] font-extrabold text-[#1e6637] cursor-pointer"
        >
          <span>
            {showFullCalendarMobile
              ? t(lang, 'මාසික දින දර්ශනය හකුළන්න', 'Hide Full Month Calendar')
              : t(lang, 'සම්පූර්ණ මාසික දින දර්ශනය බලන්න', 'Show Full Month Calendar')}
          </span>
          {showFullCalendarMobile ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Clean Modern Entry Card */}
        <form
          onSubmit={handleSave}
          className="xl:col-span-7 bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-6 space-y-5"
        >
          {/* Status Indicator + Desktop Date Nav */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDateISO(selectedDate, -1))}
                className="w-8 h-8 rounded-full bg-[#f4f6f3] hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-extrabold text-[#123d22]">
                {formatDateFriendly(selectedDate, lang)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDateISO(selectedDate, 1))}
                className="w-8 h-8 rounded-full bg-[#f4f6f3] hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                existingLog
                  ? 'bg-[#e8f8ed] text-[#1a7a3a]'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {existingLog
                ? t(lang, '✓ සටහන් කර ඇත', '✓ Saved')
                : t(lang, 'නව සටහනක්', 'New Entry')}
            </span>
          </div>

          {/* Step 1: Compact Single-Row 3-Column Day Status Selector */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-2">
              1. {t(lang, 'දවසේ තත්ත්වය', 'Day Status')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStatus('tapped')}
                className={`py-3 px-2 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 text-center transition cursor-pointer ${
                  status === 'tapped'
                    ? 'border-[#1e6637] bg-[#eef8dc] text-[#11381e]'
                    : 'border-slate-100 bg-[#f9faf8] text-slate-500'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    status === 'tapped' ? 'bg-[#1e6637] text-white' : 'bg-white text-slate-400'
                  }`}
                >
                  <Droplets className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-[11px] sm:text-xs leading-tight">
                  {t(lang, 'කිරි කැපුවා', 'Tapped')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('rain')}
                className={`py-3 px-2 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 text-center transition cursor-pointer ${
                  status === 'rain'
                    ? 'border-sky-500 bg-sky-50 text-sky-950'
                    : 'border-slate-100 bg-[#f9faf8] text-slate-500'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    status === 'rain' ? 'bg-sky-600 text-white' : 'bg-white text-slate-400'
                  }`}
                >
                  <CloudRain className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-[11px] sm:text-xs leading-tight">
                  {t(lang, 'වැසි දිනයක්', 'Rainy Day')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('no_tapping')}
                className={`py-3 px-2 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 text-center transition cursor-pointer ${
                  status === 'no_tapping'
                    ? 'border-amber-500 bg-amber-50 text-amber-950'
                    : 'border-slate-100 bg-[#f9faf8] text-slate-500'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    status === 'no_tapping'
                      ? 'bg-amber-500 text-white'
                      : 'bg-white text-slate-400'
                  }`}
                >
                  <SunMedium className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-[11px] sm:text-xs leading-tight">
                  {t(lang, 'නිවාඩු', 'Holiday')}
                </span>
              </button>
            </div>
          </div>

          {/* Step 2 & 3: Tapping Day Details */}
          {status === 'tapped' && (
            <>
              {/* Total Latex Input first/prominent or right after workers */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-2">
                  2. {t(lang, 'අද මුළු කිරි ලීටර් ගණන (Total Liters)', 'Total Latex Collected (Liters)')}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0"
                    value={totalLiters}
                    onChange={(e) => setTotalLiters(e.target.value)}
                    placeholder={t(lang, 'උදා: 45', 'e.g. 45')}
                    className="w-full text-2xl sm:text-3xl font-extrabold text-[#123d22] px-4 py-3.5 pr-20 rounded-2xl border-2 border-[#b9e866] bg-[#f7fce9] focus:bg-white focus:border-[#1e6637] outline-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-extrabold text-[#1e6637] bg-white px-2.5 py-1 rounded-full shadow-2xs">
                    Liters
                  </span>
                </div>
                {parsedLiters > 0 && (
                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-center bg-[#f6f7f6] p-2.5 rounded-2xl text-xs">
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400">
                        {t(lang, 'වියළි රබර්', 'Est. Dry')}
                      </div>
                      <div className="font-extrabold text-[#141a15]">{estTodayDryKg} kg</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400">
                        {t(lang, 'අද ගණනය කළ ආදායම', 'Calc. Income')}
                      </div>
                      <div className="font-extrabold text-[#5ea81e] truncate">
                        {formatRs(estTodayIncome)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400">
                        {t(lang, 'පඩි පසු ඉතිරිය', 'After Wages')}
                      </div>
                      <div
                        className={`font-extrabold truncate ${
                          estTodayNetAfterWages >= 0 ? 'text-[#141a15]' : 'text-rose-600'
                        }`}
                      >
                        {formatRs(estTodayNetAfterWages)}
                      </div>
                    </div>
                  </div>
                )}
                {avgPerWorker > 0 && (
                  <p className="text-[11px] text-slate-500 font-semibold mt-1.5">
                    💧 {t(lang, 'සේවකයෙකුගේ සාමාන්‍යය:', 'Avg per worker:')} {avgPerWorker} L •{' '}
                    {t(lang, `ගණනය: ×${db.settings.defaultFactor} @ රු.${db.settings.defaultRatePerKg}/kg`, `Formula: ×${db.settings.defaultFactor} @ Rs.${db.settings.defaultRatePerKg}/kg`)}
                  </p>
                )}
              </div>

              {/* Worker Tap Cards (Reference Image 3 List Item Style with Circular Check/Plus) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-extrabold text-slate-700">
                    3. {t(lang, 'අද පැමිණි සේවකයින් තෝරන්න', 'Select Workers Present')}
                  </label>
                  <div className="flex items-center gap-2 text-[11px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setSelectedWorkerIds(activeWorkers.map((w) => w.id))}
                      className="text-[#1e6637] hover:underline cursor-pointer"
                    >
                      {t(lang, 'සියල්ල', 'All')}
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedWorkerIds([])}
                      className="text-slate-500 hover:underline cursor-pointer"
                    >
                      {t(lang, 'ඉවත් කරන්න', 'Clear')}
                    </button>
                  </div>
                </div>

                {activeWorkers.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                    {t(
                      lang,
                      'තවම සේවකයින් එක් කර නැත. යට මෙනුවේ "වැටුප්" වෙත ගොස් පළමුව සේවකයින් එක් කරන්න.',
                      'No workers yet. Open the Payroll tab below to add your workers first.'
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeWorkers.map((worker) => {
                      const checked = selectedWorkerIds.includes(worker.id);
                      return (
                        <button
                          key={worker.id}
                          type="button"
                          onClick={() => toggleWorker(worker.id)}
                          className={`p-3 rounded-[20px] border transition flex items-center justify-between text-left cursor-pointer ${
                            checked
                              ? 'bg-[#eef8dc] border-[#b7e864]'
                              : 'bg-[#f8faf7] border-slate-100 hover:border-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 ${
                                checked
                                  ? 'bg-[#1e6637] text-[#c4f06b]'
                                  : 'bg-white text-slate-600 border border-slate-200'
                              }`}
                            >
                              {worker.name.slice(0, 1)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-xs sm:text-sm text-[#123d22] truncate">
                                {worker.name}
                              </div>
                              <div className="text-[11px] text-slate-500 font-medium">
                                {formatRs(worker.dailyRate)} / {t(lang, 'දිනකට', 'day')}
                              </div>
                            </div>
                          </div>

                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition ${
                              checked
                                ? 'bg-[#1e6637] text-[#c4f06b] shadow-xs'
                                : 'bg-white text-slate-400 border border-slate-200'
                            }`}
                          >
                            {checked ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-2.5 flex items-center justify-between px-3.5 py-2 rounded-2xl bg-[#f4f6f3] text-xs font-bold text-slate-700">
                  <span>
                    {t(lang, 'පැමිණි ගණන:', 'Present:')}{' '}
                    <strong className="text-[#1e6637]">{selectedWorkerIds.length}</strong>
                  </span>
                  <span>
                    {t(lang, 'අද වැටුප්:', 'Wages:')}{' '}
                    <strong className="text-[#123d22]">{formatRs(dailyWageTotal)}</strong>
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Optional Note */}
          <div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                status === 'rain'
                  ? t(lang, 'සටහනක් (උදා: උදෑසන තද වැස්ස)', 'Optional note (e.g. Morning rain)')
                  : t(lang, 'සටහනක් (අත්‍යවශ්‍ය නොවේ)', 'Optional note')
              }
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8] focus:bg-white text-xs sm:text-sm focus:border-[#1e6637] outline-none"
            />
          </div>

          {formError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {formError}
            </div>
          )}

          {savedToast && (
            <div className="p-3 rounded-2xl bg-[#eef8dc] border border-[#b7e864] text-[#11381e] text-xs font-extrabold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1e6637] shrink-0" />
              <span>{savedToast}</span>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3.5 px-5 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? t(lang, 'සුරකිමින්...', 'Saving...')
                  : existingLog
                  ? t(lang, 'දත්ත යාවත්කාලීන කරන්න', 'Update Record')
                  : t(lang, 'දත්ත සටහන් කරන්න', 'Save Daily Record')}
              </span>
            </button>

            {existingLog && (
              <button
                type="button"
                onClick={handleDelete}
                title={t(lang, 'මකන්න', 'Delete')}
                className="w-12 h-12 rounded-full border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

        {/* RIGHT COLUMN: Full Monthly Calendar (Always visible on Desktop, Expandable on Mobile) */}
        <div
          className={`${
            showFullCalendarMobile ? 'block' : 'hidden xl:block'
          } xl:col-span-5 bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-5 space-y-3.5`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-sm sm:text-base text-[#123d22]">
              {formatYearMonthLabel(calendarMonth, lang)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftCalendarMonth(-1)}
                className="w-8 h-8 rounded-full bg-[#f4f6f3] hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftCalendarMonth(1)}
                className="w-8 h-8 rounded-full bg-[#f4f6f3] hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-600 bg-[#f4f6f3] px-3 py-2 rounded-full">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#84cc16]" />
              {t(lang, 'කැපුවා', 'Tapped')}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
              {t(lang, 'වැස්ස', 'Rain')}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              {t(lang, 'නිවාඩු', 'Rest')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Truck className="w-3 h-3 text-purple-600" />
              {t(lang, 'ලොරිය', 'Lorry')}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_SHORT[lang].map((wd) => (
              <div key={wd} className="text-[10px] font-extrabold text-slate-400 py-1">
                {wd}
              </div>
            ))}

            {calendarData.map((cell, idx) => {
              if (!cell.dateISO || !cell.dayNum) {
                return <div key={`empty-${idx}`} className="h-13 rounded-2xl" />;
              }

              const isSelected = cell.dateISO === selectedDate;
              const log = cell.log;

              let bgClass = 'bg-[#f8faf7] text-slate-700 hover:bg-slate-100';
              if (log?.status === 'tapped') {
                bgClass = 'bg-[#eef8dc] text-[#11381e]';
              } else if (log?.status === 'rain') {
                bgClass = 'bg-sky-50 text-sky-900';
              } else if (log?.status === 'no_tapping') {
                bgClass = 'bg-amber-50 text-amber-900';
              }

              return (
                <button
                  key={cell.dateISO}
                  type="button"
                  onClick={() => cell.dateISO && setSelectedDate(cell.dateISO)}
                  className={`relative h-13 rounded-2xl p-1 flex flex-col justify-between items-center transition cursor-pointer ${bgClass} ${
                    isSelected ? 'ring-2 ring-[#1e6637] font-extrabold' : ''
                  }`}
                >
                  <div className="w-full flex items-center justify-between px-1">
                    <span className="text-[10px] font-extrabold">{cell.dayNum}</span>
                    {cell.hasLorry && <Truck className="w-2.5 h-2.5 text-purple-700 shrink-0" />}
                  </div>

                  {log?.status === 'tapped' && (
                    <span className="text-[10px] font-extrabold text-[#1e6637] pb-0.5">
                      {log.totalLiters}L
                    </span>
                  )}
                  {log?.status === 'rain' && (
                    <CloudRain className="w-3.5 h-3.5 text-sky-600 mb-1" />
                  )}
                  {log?.status === 'no_tapping' && (
                    <span className="text-[9px] font-bold text-amber-700 pb-0.5">-</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Month-to-Date Daily Latex & Calculated Income Log */}
      {monthDailySummary.logs.length > 0 && (
        <div className="bg-white rounded-[26px] p-4 sm:p-5 shadow-[0_2px_16px_rgba(0,0,0,0.03)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-sm text-[#141a15]">
                {formatYearMonthLabel(calendarMonth, lang)} —{' '}
                {t(lang, 'දෛනික කිරි සහ ගණනය කළ ආදායම', 'Daily Latex & Calculated Income')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {t(
                  lang,
                  `මුළු කිරි: ${monthDailySummary.totalLitersMonth} L • ගණනය කළ ආදායම: ${formatRs(monthDailySummary.totalCalcIncomeMonth)}`,
                  `Total: ${monthDailySummary.totalLitersMonth} L • Est. Income: ${formatRs(monthDailySummary.totalCalcIncomeMonth)}`
                )}
              </p>
            </div>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
            {monthDailySummary.logs.map((log) => {
              const dayIncome =
                log.status === 'tapped'
                  ? round2(
                      log.totalLiters * db.settings.defaultFactor * db.settings.defaultRatePerKg
                    )
                  : 0;
              const dayWages = log.attendance.reduce(
                (s, a) => s + Number(a.dailyWageSnapshot || 1500),
                0
              );
              return (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => {
                    setSelectedDate(log.logDate);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full text-left flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#f6f7f6] hover:bg-[#eef8dc] transition cursor-pointer text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#141a15]">
                      {formatDateFriendly(log.logDate, lang)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {log.status === 'tapped'
                        ? t(
                            lang,
                            `${log.totalLiters} L • සේවකයින් ${log.attendance.length} (පඩි ${formatRs(dayWages)})`,
                            `${log.totalLiters} L • ${log.attendance.length} workers (Wages ${formatRs(dayWages)})`
                          )
                        : log.status === 'rain'
                        ? t(lang, '🌧️ වැසි දිනයක්', '🌧️ Rainy Day')
                        : t(lang, '☀️ නිවාඩු දිනයක්', '☀️ Rest Day')}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {log.status === 'tapped' ? (
                      <>
                        <div className="font-extrabold text-[#141a15]">{formatRs(dayIncome)}</div>
                        <div className="text-[10px] font-bold text-[#5ea81e]">
                          {t(lang, 'ඉතිරිය:', 'Net:')} {formatRs(round2(dayIncome - dayWages))}
                        </div>
                      </>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
