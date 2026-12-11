import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Droplets,
  Save,
  SunMedium,
  Trash2,
  Truck,
  Users,
  CheckCircle2,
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

  const existingLog = useMemo(
    () => db.dailyLogs.find((l) => l.logDate === selectedDate),
    [db.dailyLogs, selectedDate]
  );

  const activeWorkers = useMemo(
    () => db.workers.filter((w) => w.active || existingLog?.attendance.some((a) => a.workerId === w.id)),
    [db.workers, existingLog]
  );

  const [status, setStatus] = useState<DayStatus>('tapped');
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [totalLiters, setTotalLiters] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Sync form whenever selectedDate or existingLog changes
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

  const selectAllWorkers = () => {
    setSelectedWorkerIds(activeWorkers.map((w) => w.id));
  };

  const clearWorkers = () => {
    setSelectedWorkerIds([]);
  };

  // Compute daily wage preview
  const dailyWageTotal = useMemo(() => {
    if (status !== 'tapped') return 0;
    return selectedWorkerIds.reduce((sum, wid) => {
      const existingSnap = existingLog?.attendance.find((a) => a.workerId === wid)?.dailyWageSnapshot;
      const workerRate = db.workers.find((w) => w.id === wid)?.dailyRate ?? db.settings.defaultDailyWage;
      return sum + (existingSnap ?? workerRate);
    }, 0);
  }, [status, selectedWorkerIds, existingLog, db.workers, db.settings.defaultDailyWage]);

  const parsedLiters = Number(totalLiters) || 0;
  const avgPerWorker =
    status === 'tapped' && selectedWorkerIds.length > 0 && parsedLiters > 0
      ? round2(parsedLiters / selectedWorkerIds.length)
      : 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (status === 'tapped') {
      if (selectedWorkerIds.length === 0) {
        setFormError(
          t(
            lang,
            'කරුණාකර අද කිරි කැපීමට පැමිණි අවම වශයෙන් එක් සේවකයෙකු හෝ තෝරන්න.',
            'Please select at least one worker who tapped latex today.'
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
          `${formatDateFriendly(selectedDate, 'si')} දින දත්ත සාර්ථකව සුරකින ලදී!`,
          `Saved daily record for ${formatDateFriendly(selectedDate, 'en')}!`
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
    const ok = window.confirm(
      t(
        lang,
        'මෙම දිනයේ සටහන ඉවත් කිරීමට ඔබට විශ්වාසද?',
        'Are you sure you want to delete this day’s record?'
      )
    );
    if (!ok) return;
    await deleteDailyLog(existingLog.id);
  };

  // Calendar grid generation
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
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {t(lang, 'දෛනික කිරි කැපීම් සහ පැමිණීම', 'Daily Latex & Worker Attendance')}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              lang,
              'අද කිරි කැපීමට පැමිණි අය සහ මුළු කිරි ලීටර් ගණන හෝ වැසි දිනයක් නම් එය සටහන් කරන්න',
              'Select who tapped today and enter total latex liters, or mark rainy days'
            )}
          </p>
        </div>
        {selectedDate !== todayISO && (
          <button
            type="button"
            onClick={() => setSelectedDate(todayISO)}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-extrabold transition cursor-pointer"
          >
            {t(lang, 'අද දිනයට යන්න (Today)', 'Jump to Today')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Easy Daily Entry Form */}
        <form
          onSubmit={handleSave}
          className="xl:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6"
        >
          {/* Date Selector Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 p-3 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDateISO(selectedDate, -1))}
              className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
              title={t(lang, 'පෙර දිනය', 'Previous Day')}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-emerald-700" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="font-extrabold text-base sm:text-lg text-slate-900 bg-transparent outline-none cursor-pointer"
                />
              </div>
              <div className="text-xs font-semibold mt-0.5">
                {existingLog ? (
                  <span className="text-emerald-700">
                    ✓ {t(lang, 'මෙම දිනයේ දත්ත ඇතුළත් කර ඇත', 'Record saved for this date')}
                  </span>
                ) : (
                  <span className="text-amber-700">
                    • {t(lang, 'තවම සටහන් කර නැත (නව සටහනක්)', 'No record yet — New Entry')}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedDate(shiftDateISO(selectedDate, 1))}
              className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
              title={t(lang, 'ඊළඟ දිනය', 'Next Day')}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Step 1: Day Status */}
          <div>
            <label className="block text-sm font-extrabold text-slate-800 mb-2.5">
              1. {t(lang, 'දවසේ තත්ත්වය තෝරන්න', 'Select Day Status')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setStatus('tapped')}
                className={`p-4 rounded-2xl border-2 flex sm:flex-col items-center gap-3 sm:gap-1.5 text-left sm:text-center transition cursor-pointer ${
                  status === 'tapped'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    status === 'tapped' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-extrabold text-sm">
                    {t(lang, 'කිරි කැපූ දිනයක්', 'Tapping Day')}
                  </div>
                  <div className="text-[11px] opacity-80">
                    {t(lang, 'සේවකයන් සහ කිරි ලීටර්', 'Record workers & liters')}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStatus('rain')}
                className={`p-4 rounded-2xl border-2 flex sm:flex-col items-center gap-3 sm:gap-1.5 text-left sm:text-center transition cursor-pointer ${
                  status === 'rain'
                    ? 'border-sky-600 bg-sky-50 text-sky-950 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    status === 'rain' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <CloudRain className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-extrabold text-sm">
                    {t(lang, 'වැසි දිනයක්', 'Rainy Day')}
                  </div>
                  <div className="text-[11px] opacity-80">
                    {t(lang, 'වැස්ස නිසා කිරි කැපුවේ නැත', 'No tapping due to rain')}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStatus('no_tapping')}
                className={`p-4 rounded-2xl border-2 flex sm:flex-col items-center gap-3 sm:gap-1.5 text-left sm:text-center transition cursor-pointer ${
                  status === 'no_tapping'
                    ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    status === 'no_tapping'
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <SunMedium className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-extrabold text-sm">
                    {t(lang, 'නිවාඩු / වෙනත්', 'Holiday / Rest')}
                  </div>
                  <div className="text-[11px] opacity-80">
                    {t(lang, 'පෝය හෝ නිවාඩු දිනයක්', 'No tapping today')}
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Step 2 & 3: Only shown on Tapping Day */}
          {status === 'tapped' && (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <label className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-700" />
                    2. {t(lang, 'අද කිරි කැපූ සේවකයින් තෝරන්න', 'Tap Workers Who Came Today')}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllWorkers}
                      className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      {t(lang, 'සියල්ල තෝරන්න', 'Select All')}
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={clearWorkers}
                      className="text-xs font-bold text-slate-500 hover:underline cursor-pointer"
                    >
                      {t(lang, 'ඉවත් කරන්න', 'Clear')}
                    </button>
                  </div>
                </div>

                {activeWorkers.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
                    {t(
                      lang,
                      'තවම සේවකයින් ඇතුළත් කර නැත. "සේවකයින් සහ වැටුප්" පිටුවෙන් සේවකයින් එක් කරන්න.',
                      'No workers found. Add workers in the Workers & Pay tab first.'
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeWorkers.map((worker) => {
                      const checked = selectedWorkerIds.includes(worker.id);
                      return (
                        <button
                          key={worker.id}
                          type="button"
                          onClick={() => toggleWorker(worker.id)}
                          className={`p-3.5 rounded-2xl border-2 flex items-center justify-between text-left transition cursor-pointer ${
                            checked
                              ? 'border-emerald-600 bg-emerald-50/80 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${
                                checked
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-stone-100 text-slate-600'
                              }`}
                            >
                              {checked ? <Check className="w-5 h-5" /> : worker.name.slice(0, 1)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-slate-900 truncate">
                                {worker.name}
                              </div>
                              <div className="text-xs text-slate-500">
                                {t(lang, 'දිනකට', 'Daily')}: {formatRs(worker.dailyRate)}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`text-xs font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                              checked
                                ? 'bg-emerald-700 text-white'
                                : 'bg-stone-100 text-slate-500'
                            }`}
                          >
                            {checked ? t(lang, 'පැමිණියා', 'Present') : t(lang, 'නැත', 'Absent')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Selected Attendance Live Summary */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-stone-100 text-xs font-semibold text-slate-700">
                  <span>
                    {t(lang, 'අද පැමිණි ගණන:', 'Workers Present:')}{' '}
                    <strong className="text-emerald-800 text-sm">
                      {selectedWorkerIds.length} {t(lang, 'දෙනයි', '')}
                    </strong>
                  </span>
                  <span>
                    {t(lang, 'අද දවසේ වැටුප් එකතුව:', 'Today’s Wage Cost:')}{' '}
                    <strong className="text-slate-900 text-sm">{formatRs(dailyWageTotal)}</strong>
                  </span>
                </div>
              </div>

              {/* Step 3: Total Latex Liters */}
              <div>
                <label className="block text-sm font-extrabold text-slate-800 mb-2">
                  3. {t(lang, 'අද දවසේ මුළු කිරි ප්‍රමාණය (ලීටර් / Liters)', 'Today’s Total Latex Collected (Liters)')}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={totalLiters}
                    onChange={(e) => setTotalLiters(e.target.value)}
                    placeholder={t(lang, 'උදා: 78.5', 'e.g. 78.5')}
                    className="w-full text-2xl sm:text-3xl font-extrabold text-emerald-950 px-4 py-3.5 pr-24 rounded-2xl border-2 border-emerald-300 bg-emerald-50/30 focus:bg-white focus:border-emerald-600 outline-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-base font-extrabold text-emerald-800">
                    {t(lang, 'ලීටර් (L)', 'Liters')}
                  </span>
                </div>
                {avgPerWorker > 0 && (
                  <p className="text-xs text-emerald-700 font-semibold mt-1.5">
                    💡 {t(lang, 'එක් සේවකයෙකුට සාමාන්‍යය:', 'Average per tapper:')} {avgPerWorker} L •{' '}
                    {t(lang, 'අනුමාන වියළි රබර්:', 'Est. Dry Rubber:')}{' '}
                    {round2(parsedLiters * db.settings.defaultFactor)} kg
                  </p>
                )}
              </div>
            </>
          )}

          {/* Optional Note */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              {t(lang, 'විශේෂ සටහන් (අත්‍යවශ්‍ය නොවේ)', 'Optional Notes')}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                status === 'rain'
                  ? t(lang, 'උදා: උදෑසන තද වැස්ස නිසා කිරි කැපුවේ නැත', 'e.g. Heavy morning rain')
                  : t(lang, 'උදා: ඇමෝනියා දැමුවා / C කොටසේ කිරි හොඳයි', 'e.g. Added ammonia to tank')
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-600 outline-none"
            />
          </div>

          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold">
              {formError}
            </div>
          )}

          {savedToast && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{savedToast}</span>
            </div>
          )}

          {/* Submit & Delete Buttons */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3.5 px-5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {saving
                ? t(lang, 'සුරකිමින්...', 'Saving...')
                : existingLog
                ? t(lang, 'දත්ත යාවත්කාලීන කරන්න (Update)', 'Update Daily Record')
                : t(lang, 'දත්ත සටහන් කරන්න (Save)', 'Save Daily Record')}
            </button>

            {existingLog && (
              <button
                type="button"
                onClick={handleDelete}
                title={t(lang, 'මකන්න', 'Delete')}
                className="p-3.5 rounded-2xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>
        </form>

        {/* RIGHT COLUMN: Visual Monthly Calendar */}
        <div className="xl:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-extrabold text-base text-slate-900">
                {t(lang, 'මාසික දින දර්ශනය', 'Monthly Visual Calendar')}
              </h2>
              <p className="text-xs text-slate-500">
                {t(lang, 'දිනයක් මත ක්ලික් කර දත්ත බලන්න හෝ වෙනස් කරන්න', 'Tap any day to view or edit')}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftCalendarMonth(-1)}
                className="p-2 rounded-xl border border-slate-200 hover:bg-stone-100 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs sm:text-sm font-extrabold text-slate-800 min-w-[115px] text-center">
                {formatYearMonthLabel(calendarMonth, lang)}
              </span>
              <button
                type="button"
                onClick={() => shiftCalendarMonth(1)}
                className="p-2 rounded-xl border border-slate-200 hover:bg-stone-100 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600 bg-stone-50 p-2.5 rounded-xl">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
              {t(lang, 'කිරි කැපූ දින', 'Tapped')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-sky-500 inline-block" />
              {t(lang, 'වැසි දින', 'Rainy')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-400 inline-block" />
              {t(lang, 'නිවාඩු', 'Holiday')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-purple-600" />
              {t(lang, 'ලොරිය පැමිණි දින', 'Lorry Pickup')}
            </span>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS_SHORT[lang].map((wd) => (
              <div key={wd} className="text-[11px] font-bold text-slate-500 py-1">
                {wd}
              </div>
            ))}

            {calendarData.map((cell, idx) => {
              if (!cell.dateISO || !cell.dayNum) {
                return <div key={`empty-${idx}`} className="h-16 rounded-xl bg-transparent" />;
              }

              const isSelected = cell.dateISO === selectedDate;
              const isToday = cell.dateISO === todayISO;
              const log = cell.log;

              let bgClass = 'bg-stone-50 border-slate-200 text-slate-700 hover:border-slate-400';
              if (log?.status === 'tapped') {
                bgClass = 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:bg-emerald-100';
              } else if (log?.status === 'rain') {
                bgClass = 'bg-sky-50 border-sky-300 text-sky-950 hover:bg-sky-100';
              } else if (log?.status === 'no_tapping') {
                bgClass = 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100';
              }

              return (
                <button
                  key={cell.dateISO}
                  type="button"
                  onClick={() => cell.dateISO && setSelectedDate(cell.dateISO)}
                  className={`relative h-16 rounded-xl border p-1 flex flex-col justify-between items-center transition cursor-pointer ${bgClass} ${
                    isSelected ? 'ring-2 ring-emerald-700 ring-offset-1 font-extrabold' : ''
                  }`}
                >
                  <div className="w-full flex items-center justify-between px-0.5">
                    <span
                      className={`text-[11px] font-bold ${
                        isToday ? 'bg-slate-900 text-white px-1.5 rounded-md' : ''
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {cell.hasLorry && <Truck className="w-3 h-3 text-purple-700 shrink-0" />}
                  </div>

                  {log?.status === 'tapped' && (
                    <div className="text-center leading-tight pb-0.5">
                      <div className="text-[11px] font-extrabold text-emerald-800">
                        {log.totalLiters}L
                      </div>
                      <div className="text-[9px] font-semibold text-emerald-700">
                        {log.attendance.length} {t(lang, 'දෙනෙක්', 'wrk')}
                      </div>
                    </div>
                  )}

                  {log?.status === 'rain' && (
                    <div className="pb-1 flex flex-col items-center">
                      <CloudRain className="w-4 h-4 text-sky-600" />
                      <span className="text-[9px] font-bold text-sky-800">
                        {t(lang, 'වැස්ස', 'Rain')}
                      </span>
                    </div>
                  )}

                  {log?.status === 'no_tapping' && (
                    <div className="pb-1">
                      <span className="text-[9px] font-bold text-amber-800">
                        {t(lang, 'නිවාඩු', 'Rest')}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
