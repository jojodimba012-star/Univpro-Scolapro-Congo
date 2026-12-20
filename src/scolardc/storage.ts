import {DEFAULT_USD_TO_CDF} from './currency';
import {createSeedDatabaseRDC} from './seedData';
import type {
  RDCAppDatabase,
  RDCFontSize,
  RDCSubscription,
  RDCSubscriptionStatus,
} from './types';

export const SCOLARDC_DB_KEY = 'scolardc_db_v1';
export const SCOLARDC_SESSION_KEY = 'scolardc_session_v1';
export const SCOLARDC_FONT_SIZES_KEY = 'scolardc_font_sizes_v1';
export const SCOLARDC_THEME_KEY = 'scolardc_theme_v1';

export function loadRDCDatabase(): RDCAppDatabase {
  try {
    const raw = localStorage.getItem(SCOLARDC_DB_KEY);
    if (!raw) {
      const seeded = createSeedDatabaseRDC();
      localStorage.setItem(SCOLARDC_DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as RDCAppDatabase;
    if (!parsed || !Array.isArray(parsed.schools) || parsed.schools.length === 0) {
      const seeded = createSeedDatabaseRDC();
      localStorage.setItem(SCOLARDC_DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return {
      ...parsed,
      exchangeRate:
        typeof parsed.exchangeRate === 'number' && parsed.exchangeRate > 0
          ? parsed.exchangeRate
          : DEFAULT_USD_TO_CDF,
    };
  } catch {
    return createSeedDatabaseRDC();
  }
}

export function saveRDCDatabase(db: RDCAppDatabase): void {
  try {
    localStorage.setItem(SCOLARDC_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

export function loadRDCSessionUserId(): string | null {
  try {
    return localStorage.getItem(SCOLARDC_SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveRDCSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SCOLARDC_SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SCOLARDC_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadRDCUserFontSize(userId: string | null): RDCFontSize {
  try {
    const raw = localStorage.getItem(SCOLARDC_FONT_SIZES_KEY);
    if (!raw) return 'normal';
    const map = JSON.parse(raw) as Record<string, RDCFontSize>;
    const key = userId || '__default__';
    const val = map[key];
    if (val === 'petit' || val === 'normal' || val === 'grand' || val === 'tres_grand') {
      return val;
    }
    return 'normal';
  } catch {
    return 'normal';
  }
}

export function saveRDCUserFontSize(userId: string | null, size: RDCFontSize): void {
  try {
    const raw = localStorage.getItem(SCOLARDC_FONT_SIZES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, RDCFontSize>) : {};
    map[userId || '__default__'] = size;
    localStorage.setItem(SCOLARDC_FONT_SIZES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function computeDaysRemaining(endDateISO?: string): number {
  if (!endDateISO) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(`${endDateISO}T00:00:00`);
  if (Number.isNaN(end.getTime())) return 0;
  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function addDaysISO(baseDate: string, days: number): string {
  const parsed = new Date(`${baseDate}T00:00:00`);
  const anchor = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  anchor.setHours(0, 0, 0, 0);
  const next = new Date(anchor);
  next.setDate(next.getDate() + days);
  return next.toISOString().slice(0, 10);
}

export function addMonthsISO(baseDate: string, months: number): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const parsed = new Date(`${baseDate}T00:00:00`);
  const anchor = Number.isNaN(parsed.getTime()) || parsed < today ? today : parsed;
  const next = new Date(anchor);
  next.setMonth(next.getMonth() + months);
  return next.toISOString().slice(0, 10);
}

export function getRDCSubscriptionAccess(sub: RDCSubscription | undefined): {
  effectiveStatus: RDCSubscriptionStatus;
  daysRemaining: number;
  activeEndDate: string;
  isTrial: boolean;
  isTrialEndingSoon: boolean;
  isBlocked: boolean;
} {
  if (!sub) {
    return {
      effectiveStatus: 'Actif',
      daysRemaining: 30,
      activeEndDate: '',
      isTrial: false,
      isTrialEndingSoon: false,
      isBlocked: false,
    };
  }
  if (sub.status === 'Bloqué') {
    return {
      effectiveStatus: 'Bloqué',
      daysRemaining: 0,
      activeEndDate: sub.paidEndDate || sub.trialEndDate,
      isTrial: false,
      isTrialEndingSoon: false,
      isBlocked: true,
    };
  }
  if (sub.status === 'En Essai') {
    const days = computeDaysRemaining(sub.trialEndDate);
    if (days <= 0) {
      return {
        effectiveStatus: 'Bloqué',
        daysRemaining: 0,
        activeEndDate: sub.trialEndDate,
        isTrial: false,
        isTrialEndingSoon: false,
        isBlocked: true,
      };
    }
    return {
      effectiveStatus: 'En Essai',
      daysRemaining: days,
      activeEndDate: sub.trialEndDate,
      isTrial: true,
      isTrialEndingSoon: days <= 3,
      isBlocked: false,
    };
  }
  const end = sub.paidEndDate || sub.trialEndDate;
  const days = computeDaysRemaining(end);
  if (sub.status === 'Expiré' || days <= 0) {
    return {
      effectiveStatus: 'Bloqué',
      daysRemaining: 0,
      activeEndDate: end,
      isTrial: false,
      isTrialEndingSoon: false,
      isBlocked: true,
    };
  }
  return {
    effectiveStatus: 'Actif',
    daysRemaining: days,
    activeEndDate: end,
    isTrial: false,
    isTrialEndingSoon: false,
    isBlocked: false,
  };
}
