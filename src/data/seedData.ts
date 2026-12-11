import { EstateDatabaseState } from '../types/estate';

export function createInitialSeedData(): EstateDatabaseState {
  const workers = [
    {
      id: 'w-sunil',
      name: 'සුනිල් රත්නායක (Sunil)',
      phone: '0771234567',
      dailyRate: 1500,
      active: true,
      joinedDate: '2025-03-10',
      notes: 'පළපුරුදු කිරි කපන්නා - A කොටස',
    },
    {
      id: 'w-kamal',
      name: 'කමල් ජයසිංහ (Kamal)',
      phone: '0712345678',
      dailyRate: 1500,
      active: true,
      joinedDate: '2025-05-01',
      notes: 'B කොටස',
    },
    {
      id: 'w-nimal',
      name: 'නිමල් බණ්ඩාර (Nimal)',
      phone: '0763456789',
      dailyRate: 1500,
      active: true,
      joinedDate: '2025-06-15',
      notes: 'C කොටස',
    },
    {
      id: 'w-soma',
      name: 'සෝමාවතී මැණිකේ (Somawathi)',
      phone: '0754567890',
      dailyRate: 1500,
      active: true,
      joinedDate: '2025-04-20',
      notes: 'A සහ B කොටස්',
    },
    {
      id: 'w-ruwan',
      name: 'රුවන් කුමාර (Ruwan)',
      phone: '0785678901',
      dailyRate: 1500,
      active: true,
      joinedDate: '2026-01-10',
      notes: 'අමතර කපන්නා',
    },
    {
      id: 'w-chaminda',
      name: 'චමින්ද පෙරේරා (Chaminda)',
      phone: '0706789012',
      dailyRate: 1600,
      active: true,
      joinedDate: '2024-11-05',
      notes: 'ජ්‍යෙෂ්ඨ කිරි කපන්නා / ටැංකි භාර',
    },
  ];

  // November 2026 realistic schedule (varying workers per day, rainy days, Poya holiday)
  const novSchedule: Array<{
    day: number;
    status: 'tapped' | 'rain' | 'no_tapping';
    liters: number;
    workerIds: string[];
    notes?: string;
  }> = [
    { day: 1, status: 'tapped', liters: 72, workerIds: ['w-sunil', 'w-kamal', 'w-soma', 'w-chaminda'] },
    { day: 2, status: 'tapped', liters: 86, workerIds: ['w-sunil', 'w-kamal', 'w-nimal', 'w-soma', 'w-chaminda'] },
    { day: 3, status: 'rain', liters: 0, workerIds: [], notes: 'උදෑසන තද වැසි නිසා කිරි කැපුවේ නැත' },
    { day: 4, status: 'tapped', liters: 64, workerIds: ['w-sunil', 'w-nimal', 'w-ruwan'] },
    { day: 5, status: 'tapped', liters: 78, workerIds: ['w-kamal', 'w-soma', 'w-ruwan', 'w-chaminda'] },
    { day: 6, status: 'tapped', liters: 91, workerIds: ['w-sunil', 'w-kamal', 'w-nimal', 'w-soma', 'w-chaminda'] },
    { day: 7, status: 'rain', liters: 0, workerIds: [], notes: 'අධික වර්ෂාව' },
    { day: 8, status: 'rain', liters: 0, workerIds: [], notes: 'ගස් තෙමී තිබුණි' },
    { day: 9, status: 'tapped', liters: 68, workerIds: ['w-sunil', 'w-soma', 'w-ruwan', 'w-chaminda'] },
    { day: 10, status: 'tapped', liters: 82, workerIds: ['w-sunil', 'w-kamal', 'w-nimal', 'w-chaminda'] },
    { day: 11, status: 'tapped', liters: 75, workerIds: ['w-kamal', 'w-nimal', 'w-soma', 'w-ruwan'] },
    { day: 12, status: 'tapped', liters: 88, workerIds: ['w-sunil', 'w-kamal', 'w-soma', 'w-ruwan', 'w-chaminda'] },
    { day: 13, status: 'tapped', liters: 63, workerIds: ['w-sunil', 'w-nimal', 'w-soma'] },
    { day: 14, status: 'rain', liters: 0, workerIds: [], notes: 'උදේ වැස්ස' },
    { day: 15, status: 'tapped', liters: 79, workerIds: ['w-sunil', 'w-kamal', 'w-soma', 'w-chaminda'] },
    { day: 16, status: 'tapped', liters: 84, workerIds: ['w-sunil', 'w-nimal', 'w-soma', 'w-ruwan', 'w-chaminda'] },
    { day: 17, status: 'tapped', liters: 71, workerIds: ['w-kamal', 'w-nimal', 'w-ruwan', 'w-chaminda'] },
    { day: 18, status: 'rain', liters: 0, workerIds: [], notes: 'වැසි සහිත කාලගුණය' },
    { day: 19, status: 'tapped', liters: 77, workerIds: ['w-sunil', 'w-kamal', 'w-soma', 'w-chaminda'] },
    { day: 20, status: 'tapped', liters: 92, workerIds: ['w-sunil', 'w-kamal', 'w-nimal', 'w-soma', 'w-ruwan'] },
    { day: 21, status: 'tapped', liters: 69, workerIds: ['w-sunil', 'w-soma', 'w-chaminda'] },
    { day: 22, status: 'tapped', liters: 83, workerIds: ['w-kamal', 'w-nimal', 'w-soma', 'w-chaminda'] },
    { day: 23, status: 'no_tapping', liters: 0, workerIds: [], notes: 'පෝය නිවාඩු දිනය' },
    { day: 24, status: 'tapped', liters: 94, workerIds: ['w-sunil', 'w-kamal', 'w-nimal', 'w-soma', 'w-ruwan', 'w-chaminda'] },
    { day: 25, status: 'rain', liters: 0, workerIds: [], notes: 'වැසි දිනයක්' },
    { day: 26, status: 'tapped', liters: 74, workerIds: ['w-sunil', 'w-nimal', 'w-ruwan', 'w-chaminda'] },
    { day: 27, status: 'tapped', liters: 81, workerIds: ['w-sunil', 'w-kamal', 'w-soma', 'w-chaminda'] },
    { day: 28, status: 'tapped', liters: 85, workerIds: ['w-sunil', 'w-kamal', 'w-nimal', 'w-soma', 'w-chaminda'] },
    { day: 29, status: 'tapped', liters: 67, workerIds: ['w-kamal', 'w-soma', 'w-ruwan'] },
    { day: 30, status: 'tapped', liters: 78, workerIds: ['w-sunil', 'w-kamal', 'w-soma', 'w-chaminda'], notes: 'මාස අවසාන ලොරියට කිරි ලබා දෙන ලදී' },
  ];

  // December 1-4, 2026 (Current month in tank, leaving Dec 5 ready to enter or inspect!)
  const decSchedule: Array<{
    day: number;
    status: 'tapped' | 'rain' | 'no_tapping';
    liters: number;
    workerIds: string[];
    notes?: string;
  }> = [
    { day: 1, status: 'tapped', liters: 76, workerIds: ['w-sunil', 'w-kamal', 'w-soma', 'w-chaminda'] },
    { day: 2, status: 'tapped', liters: 89, workerIds: ['w-sunil', 'w-kamal', 'w-nimal', 'w-soma', 'w-chaminda'] },
    { day: 3, status: 'rain', liters: 0, workerIds: [], notes: 'අලුයම වැසි නිසා කිරි කැපීම නතර විය' },
    { day: 4, status: 'tapped', liters: 68, workerIds: ['w-sunil', 'w-nimal', 'w-ruwan', 'w-chaminda'] },
  ];

  const rateMap = new Map(workers.map((w) => [w.id, w.dailyRate]));

  const dailyLogs = [
    ...novSchedule.map((item) => {
      const dateStr = `2026-11-${String(item.day).padStart(2, '0')}`;
      return {
        id: `log-${dateStr}`,
        logDate: dateStr,
        status: item.status,
        totalLiters: item.liters,
        attendance: item.workerIds.map((wid) => ({
          workerId: wid,
          dailyWageSnapshot: rateMap.get(wid) ?? 1500,
        })),
        notes: item.notes ?? '',
        recordedBy: 'වතු පාලක (Supervisor)',
      };
    }),
    ...decSchedule.map((item) => {
      const dateStr = `2026-12-${String(item.day).padStart(2, '0')}`;
      return {
        id: `log-${dateStr}`,
        logDate: dateStr,
        status: item.status,
        totalLiters: item.liters,
        attendance: item.workerIds.map((wid) => ({
          workerId: wid,
          dailyWageSnapshot: rateMap.get(wid) ?? 1500,
        })),
        notes: item.notes ?? '',
        recordedBy: 'වතු පාලක (Supervisor)',
      };
    }),
  ];

  // Sum of Nov 1..15 tapped liters = 72+86+64+78+91+68+82+75+88+63+79 = 846 L
  // Sum of Nov 16..30 tapped liters = 84+71+77+92+69+83+94+74+81+85+67+78 = 955 L
  const lorryCollections = [
    {
      id: 'lorry-2026-11-15',
      collectionDate: '2026-11-15',
      companyName: 'ලංකා ලේටෙක්ස් සමාගම (Lanka Latex Co.)',
      lorryNumber: 'WP LB-4582',
      includeCollectionDayLatex: true,
      estateTankLiters: 846,
      lorryMeasuredLiters: 840,
      varianceLiters: -6,
      boleReading: 150,
      multiplierFactor: 0.4,
      dryRubberKg: 336,
      ratePerKg: 680,
      grossAmount: 228480,
      ammoniaDeduction: 4500,
      transportDeduction: 2500,
      otherDeduction: 0,
      netAmount: 221480,
      emptiesTank: true,
      paymentStatus: 'paid' as const,
      receiptNo: 'LL-2026-1108',
      notes: 'මාස මැද ටැංකි එකතුව - බෝලේ 150',
    },
    {
      id: 'lorry-2026-11-30',
      collectionDate: '2026-11-30',
      companyName: 'ලංකා ලේටෙක්ස් සමාගම (Lanka Latex Co.)',
      lorryNumber: 'WP LB-4582',
      includeCollectionDayLatex: true,
      estateTankLiters: 955,
      lorryMeasuredLiters: 950,
      varianceLiters: -5,
      boleReading: 150,
      multiplierFactor: 0.4,
      dryRubberKg: 380,
      ratePerKg: 690,
      grossAmount: 262200,
      ammoniaDeduction: 5200,
      transportDeduction: 2500,
      otherDeduction: 0,
      netAmount: 254500,
      emptiesTank: true,
      paymentStatus: 'paid' as const,
      receiptNo: 'LL-2026-1194',
      notes: 'මාස අවසාන ලොරි එකතුව - බෝලේ 150 (0.4)',
    },
  ];

  const workerAdjustments = [
    {
      id: 'adj-1',
      workerId: 'w-sunil',
      adjustmentDate: '2026-11-10',
      type: 'advance' as const,
      amount: 5000,
      reason: 'පවුලේ අවශ්‍යතාවයක් සඳහා අත්තිකාරම්',
      recordedBy: 'වතු හිමිකරු',
    },
    {
      id: 'adj-2',
      workerId: 'w-kamal',
      adjustmentDate: '2026-11-16',
      type: 'advance' as const,
      amount: 4000,
      reason: 'මැද මාසයේ අත්තිකාරම්',
      recordedBy: 'වතු පාලක',
    },
    {
      id: 'adj-3',
      workerId: 'w-ruwan',
      adjustmentDate: '2026-11-21',
      type: 'advance' as const,
      amount: 3000,
      reason: 'අත්තිකාරම් මුදල්',
      recordedBy: 'වතු පාලක',
    },
    {
      id: 'adj-4',
      workerId: 'w-chaminda',
      adjustmentDate: '2026-11-28',
      type: 'bonus' as const,
      amount: 2000,
      reason: 'කිරි ටැංකිය පිරිසිදු කිරීම සහ නඩත්තුව',
      recordedBy: 'වතු හිමිකරු',
    },
    {
      id: 'adj-5',
      workerId: 'w-soma',
      adjustmentDate: '2026-11-29',
      type: 'bonus' as const,
      amount: 1500,
      reason: 'ඉහළ පැමිණීමේ දිරි දීමනාව',
      recordedBy: 'වතු හිමිකරු',
    },
    {
      id: 'adj-6',
      workerId: 'w-sunil',
      adjustmentDate: '2026-12-03',
      type: 'advance' as const,
      amount: 2500,
      reason: 'දෙසැම්බර් මුල් සතියේ අත්තිකාරම්',
      recordedBy: 'වතු පාලක',
    },
  ];

  const salaryPayments = [
    {
      id: 'sal-2026-11-sunil',
      workerId: 'w-sunil',
      yearMonth: '2026-11',
      daysWorked: 19,
      basePay: 28500,
      totalBonus: 0,
      totalAdvances: 5000,
      netPayable: 23500,
      paidAmount: 23500,
      paidDate: '2026-11-30',
      status: 'paid' as const,
      notes: 'මුදලින් ගෙවන ලදී',
    },
    {
      id: 'sal-2026-11-soma',
      workerId: 'w-soma',
      yearMonth: '2026-11',
      daysWorked: 20,
      basePay: 30000,
      totalBonus: 1500,
      totalAdvances: 0,
      netPayable: 31500,
      paidAmount: 31500,
      paidDate: '2026-11-30',
      status: 'paid' as const,
      notes: 'මුදලින් ගෙවන ලදී',
    },
  ];

  const scrapRecords = [
    {
      id: 'scr-1',
      recordDate: '2026-11-14',
      recordType: 'collected' as const,
      weightKg: 48,
      ratePerKg: 0,
      totalAmount: 0,
      buyerName: '',
      notes: 'මුල් සති දෙකේ ඔට්ටපාලු එකතුව',
    },
    {
      id: 'scr-2',
      recordDate: '2026-11-28',
      recordType: 'collected' as const,
      weightKg: 54,
      ratePerKg: 0,
      totalAmount: 0,
      buyerName: '',
      notes: 'අග සති දෙකේ ඔට්ටපාලු එකතුව',
    },
    {
      id: 'scr-3',
      recordDate: '2026-11-29',
      recordType: 'sold' as const,
      weightKg: 95,
      ratePerKg: 350,
      totalAmount: 33250,
      buyerName: 'රත්න රබර් වෙළඳසැල',
      notes: 'නොවැම්බර් ඔට්ටපාලු අලෙවිය',
    },
    {
      id: 'scr-4',
      recordDate: '2026-12-04',
      recordType: 'collected' as const,
      weightKg: 18,
      ratePerKg: 0,
      totalAmount: 0,
      buyerName: '',
      notes: 'දෙසැම්බර් මුල් දිනවල ඔට්ටපාලු',
    },
  ];

  const estateExpenses = [
    {
      id: 'exp-1',
      expenseDate: '2026-11-05',
      category: 'fertilizer' as const,
      description: 'රබර් පොහොර මිටි 4ක් යෙදීම',
      amount: 26000,
      recordedBy: 'වතු හිමිකරු',
    },
    {
      id: 'exp-2',
      expenseDate: '2026-11-12',
      category: 'weeding_labor' as const,
      description: 'වත්ත එළිපෙහෙළි කිරීම සහ තණකොළ කැපීම (පෙට්‍රල් සමඟ)',
      amount: 14500,
      recordedBy: 'වතු පාලක',
    },
    {
      id: 'exp-3',
      expenseDate: '2026-11-20',
      category: 'equipment' as const,
      description: 'අලුත් කිරි පිහි 3ක් සහ පොල්කටු/කෝප්ප 100ක්',
      amount: 6800,
      recordedBy: 'වතු පාලක',
    },
    {
      id: 'exp-4',
      expenseDate: '2026-12-02',
      category: 'ammonia_acid' as const,
      description: 'ටැංකිය සඳහා අමතර ඇමෝනියා බෝතල්',
      amount: 3200,
      recordedBy: 'වතු පාලක',
    },
  ];

  return {
    settings: {
      estateName: 'සශ්‍රීක රබර් වත්ත',
      defaultDailyWage: 1500,
      tankCapacityLiters: 1200,
      defaultCompanyName: 'ලංකා ලේටෙක්ස් සමාගම (Lanka Latex Co.)',
      defaultBole: 150,
      defaultFactor: 0.4,
      defaultRatePerKg: 690,
    },
    workers,
    dailyLogs,
    lorryCollections,
    workerAdjustments,
    salaryPayments,
    scrapRecords,
    estateExpenses,
  };
}
