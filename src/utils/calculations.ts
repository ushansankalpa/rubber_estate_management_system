import {
  DailyLog,
  EstateExpense,
  LorryCollection,
  SalaryPayment,
  ScrapRecord,
  Worker,
  WorkerAdjustment,
} from '../types/estate';

export interface TankStockSummary {
  currentLiters: number;
  lastEmptyDate: string | null;
  tappingDaysInTank: number;
  estimatedDryKg: number;
  estimatedGrossValue: number;
}

/**
 * Calculates how many liters of latex are currently stored in the estate tank
 * based on daily tapping logs and previous lorry collections.
 */
export function calculateTankStock(
  dailyLogs: DailyLog[],
  lorryCollections: LorryCollection[],
  defaultFactor = 0.4,
  defaultRatePerKg = 680,
  upToDate?: string,
  includeUpToDate = true,
  excludeCollectionId?: string
): TankStockSummary {
  const relevantCollections = lorryCollections
    .filter((c) => c.id !== excludeCollectionId)
    .filter((c) => {
      if (!upToDate) return true;
      return c.collectionDate < upToDate;
    })
    .sort((a, b) => a.collectionDate.localeCompare(b.collectionDate));

  // Find the latest lorry pickup that emptied the tank
  let lastEmptyCollection: LorryCollection | null = null;
  for (const col of relevantCollections) {
    if (col.emptiesTank) {
      lastEmptyCollection = col;
    }
  }

  const filteredLogs = dailyLogs.filter((log) => {
    if (log.status !== 'tapped') return false;

    // Upper bound filter (used when previewing lorry collection on a specific date)
    if (upToDate) {
      if (includeUpToDate && log.logDate > upToDate) return false;
      if (!includeUpToDate && log.logDate >= upToDate) return false;
    }

    // Lower bound filter (after the last time the tank was emptied)
    if (lastEmptyCollection) {
      if (lastEmptyCollection.includeCollectionDayLatex) {
        if (log.logDate <= lastEmptyCollection.collectionDate) return false;
      } else {
        if (log.logDate < lastEmptyCollection.collectionDate) return false;
      }
    }

    return true;
  });

  const grossAddedLiters = filteredLogs.reduce((sum, l) => sum + Number(l.totalLiters || 0), 0);

  // Subtract any partial collections (where emptiesTank === false) after lastEmptyCollection
  const partialCollections = relevantCollections.filter((col) => {
    if (col.emptiesTank) return false;
    if (!lastEmptyCollection) return true;
    return col.collectionDate > lastEmptyCollection.collectionDate;
  });

  const partialRemovedLiters = partialCollections.reduce(
    (sum, c) => sum + Number(c.lorryMeasuredLiters || 0),
    0
  );

  const currentLiters = Math.max(0, round2(grossAddedLiters - partialRemovedLiters));
  const estimatedDryKg = round2(currentLiters * defaultFactor);
  const estimatedGrossValue = round2(estimatedDryKg * defaultRatePerKg);

  return {
    currentLiters,
    lastEmptyDate: lastEmptyCollection ? lastEmptyCollection.collectionDate : null,
    tappingDaysInTank: filteredLogs.length,
    estimatedDryKg,
    estimatedGrossValue,
  };
}

export interface WorkerMonthlyPayrollRow {
  worker: Worker;
  yearMonth: string;
  workedDates: string[];
  daysWorked: number;
  basePay: number;
  bonuses: WorkerAdjustment[];
  totalBonus: number;
  advances: WorkerAdjustment[];
  totalAdvances: number;
  netPayable: number;
  paymentRecord?: SalaryPayment;
  isPaid: boolean;
}

export function calculateMonthlyPayroll(
  yearMonth: string,
  workers: Worker[],
  dailyLogs: DailyLog[],
  workerAdjustments: WorkerAdjustment[],
  salaryPayments: SalaryPayment[]
): WorkerMonthlyPayrollRow[] {
  const monthLogs = dailyLogs
    .filter((l) => l.logDate.startsWith(yearMonth) && l.status === 'tapped')
    .sort((a, b) => a.logDate.localeCompare(b.logDate));

  const monthAdjustments = workerAdjustments
    .filter((a) => a.adjustmentDate.startsWith(yearMonth))
    .sort((a, b) => a.adjustmentDate.localeCompare(b.adjustmentDate));

  return workers.map((worker) => {
    const workedDates: string[] = [];
    let basePay = 0;

    for (const log of monthLogs) {
      const att = log.attendance.find((a) => a.workerId === worker.id);
      if (att) {
        workedDates.push(log.logDate);
        basePay += Number(att.dailyWageSnapshot || worker.dailyRate || 1500);
      }
    }

    const bonuses = monthAdjustments.filter(
      (a) => a.workerId === worker.id && a.type === 'bonus'
    );
    const advances = monthAdjustments.filter(
      (a) => a.workerId === worker.id && a.type === 'advance'
    );

    const totalBonus = round2(bonuses.reduce((s, b) => s + Number(b.amount || 0), 0));
    const totalAdvances = round2(advances.reduce((s, a) => s + Number(a.amount || 0), 0));
    const netPayable = round2(basePay + totalBonus - totalAdvances);

    const paymentRecord = salaryPayments.find(
      (p) => p.workerId === worker.id && p.yearMonth === yearMonth
    );

    return {
      worker,
      yearMonth,
      workedDates,
      daysWorked: workedDates.length,
      basePay: round2(basePay),
      bonuses,
      totalBonus,
      advances,
      totalAdvances,
      netPayable,
      paymentRecord,
      isPaid: paymentRecord?.status === 'paid',
    };
  });
}

export interface MonthlyFinancialSummary {
  yearMonth: string;
  tappedDays: number;
  rainDays: number;
  noTappingDays: number;
  totalTappedLiters: number;
  avgLitersPerTappedDay: number;
  lorryMeasuredLiters: number;
  lorryDryKg: number;
  latexNetIncome: number;
  lorryDeductionsTotal: number;
  scrapIncome: number;
  scrapCollectedKg: number;
  scrapSoldKg: number;
  totalIncome: number;
  workerBaseWages: number;
  workerBonuses: number;
  workerAdvancesGiven: number;
  totalLaborCost: number;
  otherExpensesTotal: number;
  totalExpenses: number;
  netProfit: number;
}

export function calculateMonthlyFinancials(
  yearMonth: string,
  dailyLogs: DailyLog[],
  lorryCollections: LorryCollection[],
  workerAdjustments: WorkerAdjustment[],
  estateExpenses: EstateExpense[],
  scrapRecords: ScrapRecord[]
): MonthlyFinancialSummary {
  const monthLogs = dailyLogs.filter((l) => l.logDate.startsWith(yearMonth));
  const tappedLogs = monthLogs.filter((l) => l.status === 'tapped');
  const rainDays = monthLogs.filter((l) => l.status === 'rain').length;
  const noTappingDays = monthLogs.filter((l) => l.status === 'no_tapping').length;

  const totalTappedLiters = round2(
    tappedLogs.reduce((s, l) => s + Number(l.totalLiters || 0), 0)
  );
  const avgLitersPerTappedDay =
    tappedLogs.length > 0 ? round2(totalTappedLiters / tappedLogs.length) : 0;

  // Worker wages accrued from daily attendance
  let workerBaseWages = 0;
  for (const log of tappedLogs) {
    for (const att of log.attendance) {
      workerBaseWages += Number(att.dailyWageSnapshot || 1500);
    }
  }
  workerBaseWages = round2(workerBaseWages);

  const monthAdjustments = workerAdjustments.filter((a) =>
    a.adjustmentDate.startsWith(yearMonth)
  );
  const workerBonuses = round2(
    monthAdjustments
      .filter((a) => a.type === 'bonus')
      .reduce((s, b) => s + Number(b.amount || 0), 0)
  );
  const workerAdvancesGiven = round2(
    monthAdjustments
      .filter((a) => a.type === 'advance')
      .reduce((s, a) => s + Number(a.amount || 0), 0)
  );
  const totalLaborCost = round2(workerBaseWages + workerBonuses);

  // Lorry collections in month
  const monthLorry = lorryCollections.filter((c) => c.collectionDate.startsWith(yearMonth));
  const lorryMeasuredLiters = round2(
    monthLorry.reduce((s, c) => s + Number(c.lorryMeasuredLiters || 0), 0)
  );
  const lorryDryKg = round2(monthLorry.reduce((s, c) => s + Number(c.dryRubberKg || 0), 0));
  const latexNetIncome = round2(monthLorry.reduce((s, c) => s + Number(c.netAmount || 0), 0));
  const lorryDeductionsTotal = round2(
    monthLorry.reduce(
      (s, c) =>
        s +
        Number(c.ammoniaDeduction || 0) +
        Number(c.transportDeduction || 0) +
        Number(c.otherDeduction || 0),
      0
    )
  );

  // Scrap rubber in month
  const monthScrap = scrapRecords.filter((r) => r.recordDate.startsWith(yearMonth));
  const scrapCollectedKg = round2(
    monthScrap
      .filter((r) => r.recordType === 'collected')
      .reduce((s, r) => s + Number(r.weightKg || 0), 0)
  );
  const scrapSoldKg = round2(
    monthScrap
      .filter((r) => r.recordType === 'sold')
      .reduce((s, r) => s + Number(r.weightKg || 0), 0)
  );
  const scrapIncome = round2(
    monthScrap
      .filter((r) => r.recordType === 'sold')
      .reduce((s, r) => s + Number(r.totalAmount || 0), 0)
  );

  // Other estate expenses
  const monthExpenses = estateExpenses.filter((e) => e.expenseDate.startsWith(yearMonth));
  const otherExpensesTotal = round2(
    monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0)
  );

  const totalIncome = round2(latexNetIncome + scrapIncome);
  const totalExpenses = round2(totalLaborCost + otherExpensesTotal);
  const netProfit = round2(totalIncome - totalExpenses);

  return {
    yearMonth,
    tappedDays: tappedLogs.length,
    rainDays,
    noTappingDays,
    totalTappedLiters,
    avgLitersPerTappedDay,
    lorryMeasuredLiters,
    lorryDryKg,
    latexNetIncome,
    lorryDeductionsTotal,
    scrapIncome,
    scrapCollectedKg,
    scrapSoldKg,
    totalIncome,
    workerBaseWages,
    workerBonuses,
    workerAdvancesGiven,
    totalLaborCost,
    otherExpensesTotal,
    totalExpenses,
    netProfit,
  };
}

export function calculateScrapStockKg(scrapRecords: ScrapRecord[]): number {
  const collected = scrapRecords
    .filter((r) => r.recordType === 'collected')
    .reduce((s, r) => s + Number(r.weightKg || 0), 0);
  const sold = scrapRecords
    .filter((r) => r.recordType === 'sold')
    .reduce((s, r) => s + Number(r.weightKg || 0), 0);
  return Math.max(0, round2(collected - sold));
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function formatRs(amount: number): string {
  const formatted = Math.abs(amount).toLocaleString('en-LK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-රු. ${formatted}` : `රු. ${formatted}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentYearMonth(): string {
  return getTodayISO().slice(0, 7);
}
