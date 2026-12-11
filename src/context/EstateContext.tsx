import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  DailyLog,
  EstateDatabaseState,
  EstateExpense,
  EstateSettings,
  Language,
  LorryCollection,
  SalaryPayment,
  ScrapRecord,
  UserProfile,
  UserRole,
  Worker,
  WorkerAdjustment,
} from '../types/estate';
import { createInitialSeedData } from '../data/seedData';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

const LOCAL_DB_KEY = 'rubber_estate_db_v1';
const LOCAL_LANG_KEY = 'rubber_estate_lang_v1';
const LOCAL_USER_KEY = 'rubber_estate_demo_user_v1';

interface EstateContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  user: UserProfile | null;
  authLoading: boolean;
  dataLoading: boolean;
  syncError: string | null;
  isCloudConnected: boolean;
  db: EstateDatabaseState;

  // Auth methods
  loginDemo: (role: UserRole) => void;
  loginSupabase: (email: string, password: string) => Promise<{ error?: string }>;
  signUpSupabase: (
    email: string,
    password: string,
    fullName: string,
    role: UserRole
  ) => Promise<{ error?: string; message?: string }>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;

  // Mutations
  updateSettings: (settings: EstateSettings) => Promise<void>;
  upsertWorker: (worker: Omit<Worker, 'id'> & { id?: string }) => Promise<void>;
  deleteWorker: (id: string) => Promise<void>;
  upsertDailyLog: (log: Omit<DailyLog, 'id'> & { id?: string }) => Promise<void>;
  deleteDailyLog: (id: string) => Promise<void>;
  upsertLorryCollection: (
    col: Omit<LorryCollection, 'id'> & { id?: string }
  ) => Promise<void>;
  deleteLorryCollection: (id: string) => Promise<void>;
  addWorkerAdjustment: (adj: Omit<WorkerAdjustment, 'id'>) => Promise<void>;
  deleteWorkerAdjustment: (id: string) => Promise<void>;
  markSalaryPaid: (payment: Omit<SalaryPayment, 'id'> & { id?: string }) => Promise<void>;
  addScrapRecord: (rec: Omit<ScrapRecord, 'id'>) => Promise<void>;
  deleteScrapRecord: (id: string) => Promise<void>;
  addEstateExpense: (exp: Omit<EstateExpense, 'id'>) => Promise<void>;
  deleteEstateExpense: (id: string) => Promise<void>;

  // Data management utilities
  resetToDemoData: () => void;
  clearAllDataFreshStart: () => Promise<void>;
}

const EstateContext = createContext<EstateContextValue | undefined>(undefined);

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadLocalDb(): EstateDatabaseState {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (raw) {
      return JSON.parse(raw) as EstateDatabaseState;
    }
  } catch {
    // fallback to seed
  }
  const seed = createInitialSeedData();
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(seed));
  return seed;
}

export const EstateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem(LOCAL_LANG_KEY);
    return saved === 'en' ? 'en' : 'si'; // Sinhala First!
  });

  const [user, setUser] = useState<UserProfile | null>(() => {
    if (isSupabaseConfigured()) return null;
    try {
      const saved = localStorage.getItem(LOCAL_USER_KEY);
      if (saved) return JSON.parse(saved) as UserProfile;
    } catch {
      // ignore
    }
    // Default logged in as Owner on initial load for immediate seamless UX, with 1-click role switch/logout
    const defaultOwner: UserProfile = {
      id: 'demo-owner',
      fullName: 'වතු හිමිකරු (Estate Owner)',
      role: 'owner',
    };
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(defaultOwner));
    return defaultOwner;
  });

  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured());
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [db, setDb] = useState<EstateDatabaseState>(() => loadLocalDb());

  const isCloudConnected = isSupabaseConfigured();

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem(LOCAL_LANG_KEY, newLang);
    document.documentElement.lang = newLang;
  };

  const persistLocal = useCallback((updater: (prev: EstateDatabaseState) => EstateDatabaseState) => {
    setDb((prev) => {
      const next = updater(prev);
      localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // Fetch all data from Supabase when connected & authenticated
  const refreshData = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setDb(loadLocalDb());
      return;
    }

    setDataLoading(true);
    setSyncError(null);
    try {
      const [
        settingsRes,
        workersRes,
        logsRes,
        attRes,
        lorryRes,
        adjRes,
        salRes,
        scrapRes,
        expRes,
      ] = await Promise.all([
        supabase.from('estate_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('workers').select('*').order('created_at', { ascending: true }),
        supabase.from('daily_logs').select('*').order('log_date', { ascending: true }),
        supabase.from('daily_attendance').select('*'),
        supabase.from('lorry_collections').select('*').order('collection_date', { ascending: true }),
        supabase.from('worker_adjustments').select('*').order('adjustment_date', { ascending: true }),
        supabase.from('salary_payments').select('*'),
        supabase.from('scrap_records').select('*').order('record_date', { ascending: true }),
        supabase.from('estate_expenses').select('*').order('expense_date', { ascending: true }),
      ]);

      if (workersRes.error) throw workersRes.error;
      if (logsRes.error) throw logsRes.error;

      const attByLogId = new Map<string, Array<{ workerId: string; dailyWageSnapshot: number }>>();
      for (const row of attRes.data ?? []) {
        const list = attByLogId.get(row.daily_log_id) ?? [];
        list.push({
          workerId: row.worker_id,
          dailyWageSnapshot: Number(row.daily_wage_snapshot),
        });
        attByLogId.set(row.daily_log_id, list);
      }

      const mapped: EstateDatabaseState = {
        settings: settingsRes.data
          ? {
              estateName: settingsRes.data.estate_name,
              defaultDailyWage: Number(settingsRes.data.default_daily_wage),
              tankCapacityLiters: Number(settingsRes.data.tank_capacity_liters),
              defaultCompanyName: settingsRes.data.default_company_name,
              defaultBole: Number(settingsRes.data.default_bole),
              defaultFactor: Number(settingsRes.data.default_factor),
              defaultRatePerKg: Number(settingsRes.data.default_rate_per_kg),
            }
          : createInitialSeedData().settings,
        workers: (workersRes.data ?? []).map((w) => ({
          id: w.id,
          name: w.name,
          phone: w.phone ?? '',
          dailyRate: Number(w.daily_rate),
          active: Boolean(w.active),
          joinedDate: w.joined_date,
          notes: w.notes ?? '',
        })),
        dailyLogs: (logsRes.data ?? []).map((l) => ({
          id: l.id,
          logDate: l.log_date,
          status: l.status,
          totalLiters: Number(l.total_liters),
          attendance: attByLogId.get(l.id) ?? [],
          notes: l.notes ?? '',
          recordedBy: l.recorded_by ?? '',
        })),
        lorryCollections: (lorryRes.data ?? []).map((c) => ({
          id: c.id,
          collectionDate: c.collection_date,
          companyName: c.company_name ?? '',
          lorryNumber: c.lorry_number ?? '',
          includeCollectionDayLatex: Boolean(c.include_collection_day_latex),
          estateTankLiters: Number(c.estate_tank_liters),
          lorryMeasuredLiters: Number(c.lorry_measured_liters),
          varianceLiters: Number(c.variance_liters),
          boleReading: Number(c.bole_reading),
          multiplierFactor: Number(c.multiplier_factor),
          dryRubberKg: Number(c.dry_rubber_kg),
          ratePerKg: Number(c.rate_per_kg),
          grossAmount: Number(c.gross_amount),
          ammoniaDeduction: Number(c.ammonia_deduction),
          transportDeduction: Number(c.transport_deduction),
          otherDeduction: Number(c.other_deduction),
          netAmount: Number(c.net_amount),
          emptiesTank: Boolean(c.empties_tank),
          paymentStatus: c.payment_status,
          receiptNo: c.receipt_no ?? '',
          notes: c.notes ?? '',
        })),
        workerAdjustments: (adjRes.data ?? []).map((a) => ({
          id: a.id,
          workerId: a.worker_id,
          adjustmentDate: a.adjustment_date,
          type: a.type,
          amount: Number(a.amount),
          reason: a.reason ?? '',
          recordedBy: a.recorded_by ?? '',
        })),
        salaryPayments: (salRes.data ?? []).map((s) => ({
          id: s.id,
          workerId: s.worker_id,
          yearMonth: s.year_month,
          daysWorked: Number(s.days_worked),
          basePay: Number(s.base_pay),
          totalBonus: Number(s.total_bonus),
          totalAdvances: Number(s.total_advances),
          netPayable: Number(s.net_payable),
          paidAmount: Number(s.paid_amount),
          paidDate: s.paid_date ?? '',
          status: s.status,
          notes: s.notes ?? '',
        })),
        scrapRecords: (scrapRes.data ?? []).map((r) => ({
          id: r.id,
          recordDate: r.record_date,
          recordType: r.record_type,
          weightKg: Number(r.weight_kg),
          ratePerKg: Number(r.rate_per_kg),
          totalAmount: Number(r.total_amount),
          buyerName: r.buyer_name ?? '',
          notes: r.notes ?? '',
        })),
        estateExpenses: (expRes.data ?? []).map((e) => ({
          id: e.id,
          expenseDate: e.expense_date,
          category: e.category,
          description: e.description ?? '',
          amount: Number(e.amount),
          recordedBy: e.recorded_by ?? '',
        })),
      };

      setDb(mapped);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to sync with Supabase';
      setSyncError(msg);
    } finally {
      setDataLoading(false);
    }
  }, []);

  // Initialize Supabase session listener if configured
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      if (data.session?.user) {
        const authUser = data.session.user;
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle();

        setUser({
          id: authUser.id,
          email: authUser.email,
          fullName:
            prof?.full_name ||
            (authUser.user_metadata?.full_name as string) ||
            authUser.email ||
            'User',
          role: (prof?.role as UserRole) || 'supervisor',
        });
        await refreshData();
      } else {
        setUser(null);
      }
      setAuthLoading(false);
    };

    loadSession();

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        const authUser = session.user;
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle();
        setUser({
          id: authUser.id,
          email: authUser.email,
          fullName:
            prof?.full_name ||
            (authUser.user_metadata?.full_name as string) ||
            authUser.email ||
            'User',
          role: (prof?.role as UserRole) || 'supervisor',
        });
        await refreshData();
      } else {
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [refreshData]);

  // Auth actions
  const loginDemo = (role: UserRole) => {
    const demoProfile: UserProfile =
      role === 'owner'
        ? { id: 'demo-owner', fullName: 'වතු හිමිකරු (Estate Owner)', role: 'owner' }
        : { id: 'demo-supervisor', fullName: 'වතු පාලක (Supervisor)', role: 'supervisor' };
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(demoProfile));
    setDb(loadLocalDb());
    setUser(demoProfile);
  };

  const loginSupabase = async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase not configured' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  };

  const signUpSupabase = async (
    email: string,
    password: string,
    fullName: string,
    role: UserRole
  ) => {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase not configured' };
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role },
      },
    });
    if (error) return { error: error.message };
    return { message: 'Account created! You can now sign in (check email if confirmation is enabled).' };
  };

  const logout = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(LOCAL_USER_KEY);
    setUser(null);
  };

  // --- CRUD Operations (Dual Cloud + Local) ---

  const updateSettings = async (settings: EstateSettings) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('estate_settings').upsert({
        id: 1,
        estate_name: settings.estateName,
        default_daily_wage: settings.defaultDailyWage,
        tank_capacity_liters: settings.tankCapacityLiters,
        default_company_name: settings.defaultCompanyName,
        default_bole: settings.defaultBole,
        default_factor: settings.defaultFactor,
        default_rate_per_kg: settings.defaultRatePerKg,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({ ...prev, settings }));
  };

  const upsertWorker = async (worker: Omit<Worker, 'id'> & { id?: string }) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const payload = {
        ...(worker.id ? { id: worker.id } : {}),
        name: worker.name,
        phone: worker.phone,
        daily_rate: worker.dailyRate,
        active: worker.active,
        joined_date: worker.joinedDate,
        notes: worker.notes,
      };
      const { error } = await supabase.from('workers').upsert(payload);
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => {
      if (worker.id) {
        return {
          ...prev,
          workers: prev.workers.map((w) => (w.id === worker.id ? { ...worker, id: worker.id } : w)),
        };
      }
      return {
        ...prev,
        workers: [...prev.workers, { ...worker, id: generateId('w') }],
      };
    });
  };

  const deleteWorker = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('workers').delete().eq('id', id);
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      workers: prev.workers.filter((w) => w.id !== id),
    }));
  };

  const upsertDailyLog = async (log: Omit<DailyLog, 'id'> & { id?: string }) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { data: savedLog, error } = await supabase
        .from('daily_logs')
        .upsert(
          {
            ...(log.id ? { id: log.id } : {}),
            log_date: log.logDate,
            status: log.status,
            total_liters: log.status === 'tapped' ? log.totalLiters : 0,
            notes: log.notes,
            recorded_by: log.recordedBy || user.fullName,
          },
          { onConflict: 'log_date' }
        )
        .select('*')
        .single();

      if (error) throw error;

      await supabase.from('daily_attendance').delete().eq('daily_log_id', savedLog.id);

      if (log.status === 'tapped' && log.attendance.length > 0) {
        const attRows = log.attendance.map((a) => ({
          daily_log_id: savedLog.id,
          log_date: log.logDate,
          worker_id: a.workerId,
          daily_wage_snapshot: a.dailyWageSnapshot,
        }));
        const { error: attErr } = await supabase.from('daily_attendance').insert(attRows);
        if (attErr) throw attErr;
      }

      await refreshData();
      return;
    }

    persistLocal((prev) => {
      const existing = prev.dailyLogs.find((l) => l.logDate === log.logDate || l.id === log.id);
      const cleanLog: DailyLog = {
        id: existing ? existing.id : generateId('log'),
        logDate: log.logDate,
        status: log.status,
        totalLiters: log.status === 'tapped' ? log.totalLiters : 0,
        attendance: log.status === 'tapped' ? log.attendance : [],
        notes: log.notes,
        recordedBy: log.recordedBy || user?.fullName || '',
      };

      const others = prev.dailyLogs.filter((l) => l.logDate !== log.logDate && l.id !== log.id);
      const nextLogs = [...others, cleanLog].sort((a, b) => a.logDate.localeCompare(b.logDate));
      return { ...prev, dailyLogs: nextLogs };
    });
  };

  const deleteDailyLog = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('daily_logs').delete().eq('id', id);
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      dailyLogs: prev.dailyLogs.filter((l) => l.id !== id),
    }));
  };

  const upsertLorryCollection = async (
    col: Omit<LorryCollection, 'id'> & { id?: string }
  ) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const payload = {
        ...(col.id ? { id: col.id } : {}),
        collection_date: col.collectionDate,
        company_name: col.companyName,
        lorry_number: col.lorryNumber,
        include_collection_day_latex: col.includeCollectionDayLatex,
        estate_tank_liters: col.estateTankLiters,
        lorry_measured_liters: col.lorryMeasuredLiters,
        variance_liters: col.varianceLiters,
        bole_reading: col.boleReading,
        multiplier_factor: col.multiplierFactor,
        dry_rubber_kg: col.dryRubberKg,
        rate_per_kg: col.ratePerKg,
        gross_amount: col.grossAmount,
        ammonia_deduction: col.ammoniaDeduction,
        transport_deduction: col.transportDeduction,
        other_deduction: col.otherDeduction,
        net_amount: col.netAmount,
        empties_tank: col.emptiesTank,
        payment_status: col.paymentStatus,
        receipt_no: col.receiptNo,
        notes: col.notes,
      };
      const { error } = await supabase.from('lorry_collections').upsert(payload);
      if (error) throw error;
      await refreshData();
      return;
    }

    persistLocal((prev) => {
      const nextItem: LorryCollection = {
        ...col,
        id: col.id ?? generateId('lorry'),
      };
      const others = prev.lorryCollections.filter((c) => c.id !== col.id);
      return {
        ...prev,
        lorryCollections: [...others, nextItem].sort((a, b) =>
          a.collectionDate.localeCompare(b.collectionDate)
        ),
      };
    });
  };

  const deleteLorryCollection = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('lorry_collections').delete().eq('id', id);
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      lorryCollections: prev.lorryCollections.filter((c) => c.id !== id),
    }));
  };

  const addWorkerAdjustment = async (adj: Omit<WorkerAdjustment, 'id'>) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('worker_adjustments').insert({
        worker_id: adj.workerId,
        adjustment_date: adj.adjustmentDate,
        type: adj.type,
        amount: adj.amount,
        reason: adj.reason,
        recorded_by: adj.recordedBy || user.fullName,
      });
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      workerAdjustments: [
        ...prev.workerAdjustments,
        { ...adj, id: generateId('adj'), recordedBy: adj.recordedBy || user?.fullName || '' },
      ],
    }));
  };

  const deleteWorkerAdjustment = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('worker_adjustments').delete().eq('id', id);
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      workerAdjustments: prev.workerAdjustments.filter((a) => a.id !== id),
    }));
  };

  const markSalaryPaid = async (payment: Omit<SalaryPayment, 'id'> & { id?: string }) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('salary_payments').upsert(
        {
          ...(payment.id ? { id: payment.id } : {}),
          worker_id: payment.workerId,
          year_month: payment.yearMonth,
          days_worked: payment.daysWorked,
          base_pay: payment.basePay,
          total_bonus: payment.totalBonus,
          total_advances: payment.totalAdvances,
          net_payable: payment.netPayable,
          paid_amount: payment.paidAmount,
          paid_date: payment.paidDate,
          status: payment.status,
          notes: payment.notes,
        },
        { onConflict: 'worker_id,year_month' }
      );
      if (error) throw error;
      await refreshData();
      return;
    }

    persistLocal((prev) => {
      const existing = prev.salaryPayments.find(
        (s) => s.workerId === payment.workerId && s.yearMonth === payment.yearMonth
      );
      const item: SalaryPayment = {
        ...payment,
        id: existing?.id ?? payment.id ?? generateId('sal'),
      };
      const others = prev.salaryPayments.filter(
        (s) => !(s.workerId === payment.workerId && s.yearMonth === payment.yearMonth)
      );
      return { ...prev, salaryPayments: [...others, item] };
    });
  };

  const addScrapRecord = async (rec: Omit<ScrapRecord, 'id'>) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('scrap_records').insert({
        record_date: rec.recordDate,
        record_type: rec.recordType,
        weight_kg: rec.weightKg,
        rate_per_kg: rec.ratePerKg,
        total_amount: rec.totalAmount,
        buyer_name: rec.buyerName,
        notes: rec.notes,
      });
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      scrapRecords: [...prev.scrapRecords, { ...rec, id: generateId('scr') }],
    }));
  };

  const deleteScrapRecord = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('scrap_records').delete().eq('id', id);
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      scrapRecords: prev.scrapRecords.filter((r) => r.id !== id),
    }));
  };

  const addEstateExpense = async (exp: Omit<EstateExpense, 'id'>) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('estate_expenses').insert({
        expense_date: exp.expenseDate,
        category: exp.category,
        description: exp.description,
        amount: exp.amount,
        recorded_by: exp.recordedBy || user.fullName,
      });
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      estateExpenses: [
        ...prev.estateExpenses,
        { ...exp, id: generateId('exp'), recordedBy: exp.recordedBy || user?.fullName || '' },
      ],
    }));
  };

  const deleteEstateExpense = async (id: string) => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const { error } = await supabase.from('estate_expenses').delete().eq('id', id);
      if (error) throw error;
      await refreshData();
      return;
    }
    persistLocal((prev) => ({
      ...prev,
      estateExpenses: prev.estateExpenses.filter((e) => e.id !== id),
    }));
  };

  const resetToDemoData = () => {
    const seed = createInitialSeedData();
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(seed));
    setDb(seed);
  };

  const clearAllDataFreshStart = async () => {
    const supabase = getSupabaseClient();
    if (supabase && user && !user.id.startsWith('demo-')) {
      const dummyZeroUuid = '00000000-0000-0000-0000-000000000000';
      await Promise.all([
        supabase.from('daily_logs').delete().neq('id', dummyZeroUuid),
        supabase.from('lorry_collections').delete().neq('id', dummyZeroUuid),
        supabase.from('worker_adjustments').delete().neq('id', dummyZeroUuid),
        supabase.from('salary_payments').delete().neq('id', dummyZeroUuid),
        supabase.from('scrap_records').delete().neq('id', dummyZeroUuid),
        supabase.from('estate_expenses').delete().neq('id', dummyZeroUuid),
      ]);
      await supabase.from('workers').delete().neq('id', dummyZeroUuid);
      await refreshData();
      return;
    }

    const empty: EstateDatabaseState = {
      settings: db.settings,
      workers: [],
      dailyLogs: [],
      lorryCollections: [],
      workerAdjustments: [],
      salaryPayments: [],
      scrapRecords: [],
      estateExpenses: [],
    };
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(empty));
    setDb(empty);
  };

  return (
    <EstateContext.Provider
      value={{
        lang,
        setLang,
        user,
        authLoading,
        dataLoading,
        syncError,
        isCloudConnected,
        db,
        loginDemo,
        loginSupabase,
        signUpSupabase,
        logout,
        refreshData,
        updateSettings,
        upsertWorker,
        deleteWorker,
        upsertDailyLog,
        deleteDailyLog,
        upsertLorryCollection,
        deleteLorryCollection,
        addWorkerAdjustment,
        deleteWorkerAdjustment,
        markSalaryPaid,
        addScrapRecord,
        deleteScrapRecord,
        addEstateExpense,
        deleteEstateExpense,
        resetToDemoData,
        clearAllDataFreshStart,
      }}
    >
      {children}
    </EstateContext.Provider>
  );
};

export function useEstate() {
  const ctx = useContext(EstateContext);
  if (!ctx) throw new Error('useEstate must be used inside EstateProvider');
  return ctx;
}
