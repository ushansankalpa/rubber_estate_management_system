export type Language = 'si' | 'en';

export type UserRole = 'owner' | 'supervisor';

export interface UserProfile {
  id: string;
  fullName: string;
  role: UserRole;
  email?: string;
  phone?: string;
}

export interface EstateSettings {
  estateName: string;
  defaultDailyWage: number;
  tankCapacityLiters: number;
  defaultCompanyName: string;
  defaultBole: number;
  defaultFactor: number;
  defaultRatePerKg: number;
}

export interface Worker {
  id: string;
  name: string;
  phone: string;
  dailyRate: number;
  active: boolean;
  joinedDate: string; // YYYY-MM-DD
  notes: string;
}

export type DayStatus = 'tapped' | 'rain' | 'no_tapping';

export interface DailyAttendanceItem {
  workerId: string;
  dailyWageSnapshot: number;
}

export interface DailyLog {
  id: string;
  logDate: string; // YYYY-MM-DD
  status: DayStatus;
  totalLiters: number;
  attendance: DailyAttendanceItem[];
  notes: string;
  recordedBy: string;
}

export type PaymentStatus = 'paid' | 'pending';

export interface LorryCollection {
  id: string;
  collectionDate: string; // YYYY-MM-DD
  companyName: string;
  lorryNumber: string;
  includeCollectionDayLatex: boolean;
  estateTankLiters: number;
  lorryMeasuredLiters: number;
  varianceLiters: number;
  boleReading: number;
  multiplierFactor: number;
  dryRubberKg: number;
  ratePerKg: number;
  grossAmount: number;
  ammoniaDeduction: number;
  transportDeduction: number;
  otherDeduction: number;
  netAmount: number;
  emptiesTank: boolean;
  paymentStatus: PaymentStatus;
  receiptNo: string;
  notes: string;
}

export type AdjustmentType = 'advance' | 'bonus';

export interface WorkerAdjustment {
  id: string;
  workerId: string;
  adjustmentDate: string; // YYYY-MM-DD
  type: AdjustmentType;
  amount: number;
  reason: string;
  recordedBy: string;
}

export interface SalaryPayment {
  id: string;
  workerId: string;
  yearMonth: string; // YYYY-MM
  daysWorked: number;
  basePay: number;
  totalBonus: number;
  totalAdvances: number;
  netPayable: number;
  paidAmount: number;
  paidDate: string;
  status: 'paid' | 'unpaid';
  notes: string;
}

export type ScrapRecordType = 'collected' | 'sold';

export interface ScrapRecord {
  id: string;
  recordDate: string; // YYYY-MM-DD
  recordType: ScrapRecordType;
  weightKg: number;
  ratePerKg: number;
  totalAmount: number;
  buyerName: string;
  notes: string;
}

export type ExpenseCategory =
  | 'ammonia_acid'
  | 'fertilizer'
  | 'weeding_labor'
  | 'equipment'
  | 'transport'
  | 'other';

export interface EstateExpense {
  id: string;
  expenseDate: string; // YYYY-MM-DD
  category: ExpenseCategory;
  description: string;
  amount: number;
  recordedBy: string;
}

export interface EstateDatabaseState {
  settings: EstateSettings;
  workers: Worker[];
  dailyLogs: DailyLog[];
  lorryCollections: LorryCollection[];
  workerAdjustments: WorkerAdjustment[];
  salaryPayments: SalaryPayment[];
  scrapRecords: ScrapRecord[];
  estateExpenses: EstateExpense[];
}
