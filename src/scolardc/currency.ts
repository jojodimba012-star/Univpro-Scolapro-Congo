import type {
  RDCCurrency,
  RDCQuarterFee,
  RDCQuarterStatus,
  RDCTrimester,
} from './types';

export const DEFAULT_USD_TO_CDF = 2267;

export const RDC_TRIMESTERS: RDCTrimester[] = [
  '1er Trimestre',
  '2ème Trimestre',
  '3ème Trimestre',
];

export const RDC_PAYMENT_METHODS = [
  'Cash',
  'M-Pesa',
  'Airtel Money',
  'Orange Money',
  'Banque',
] as const;

export function isMobileMoneyMethod(method: string): boolean {
  return (
    method === 'M-Pesa' ||
    method === 'Airtel Money' ||
    method === 'Orange Money'
  );
}

export function roundUSD(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function roundCDF(value: number): number {
  return Math.round(Number(value) || 0);
}

export function usdToCdf(amountUSD: number, exchangeRate: number): number {
  const rate = exchangeRate > 0 ? exchangeRate : DEFAULT_USD_TO_CDF;
  return roundCDF((Number(amountUSD) || 0) * rate);
}

export function cdfToUsd(amountCDF: number, exchangeRate: number): number {
  const rate = exchangeRate > 0 ? exchangeRate : DEFAULT_USD_TO_CDF;
  return roundUSD((Number(amountCDF) || 0) / rate);
}

export function normalizePaymentAmounts(
  amountInput: number,
  currency: RDCCurrency,
  exchangeRate: number
): {amountUSD: number; amountCDF: number} {
  const clean = Math.max(0, Number(amountInput) || 0);
  if (currency === 'USD') {
    return {
      amountUSD: roundUSD(clean),
      amountCDF: usdToCdf(clean, exchangeRate),
    };
  }
  return {
    amountUSD: cdfToUsd(clean, exchangeRate),
    amountCDF: roundCDF(clean),
  };
}

export function formatUSD(amountUSD: number): string {
  const val = Number(amountUSD) || 0;
  const hasDecimals = Math.abs(val - Math.round(val)) > 0.005;
  const formatted = val.toLocaleString('fr-FR', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  });
  return `${formatted} $`;
}

export function formatCDF(amountCDF: number): string {
  const formatted = Math.round(Number(amountCDF) || 0).toLocaleString('fr-FR');
  return `${formatted} CDF`;
}

export function formatDual(amountUSD: number, exchangeRate: number): string {
  return `${formatUSD(amountUSD)} / ${formatCDF(usdToCdf(amountUSD, exchangeRate))}`;
}

export function formatDateFR(isoDate?: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function getQuarterRemainingUSD(fee: RDCQuarterFee): number {
  return Math.max(0, roundUSD(fee.dueUSD - fee.paidUSD));
}

export function getQuarterStatus(fee: RDCQuarterFee): RDCQuarterStatus {
  const remaining = getQuarterRemainingUSD(fee);
  if (remaining <= 0.01) return 'Payé';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${fee.dueDate}T00:00:00`);
  const pastDue = !Number.isNaN(due.getTime()) && due < today;

  if (fee.markedLate || pastDue) {
    return 'Retard';
  }
  if (fee.paidUSD > 0) {
    return 'Partiel';
  }
  return 'Non payé';
}

export function buildWhatsAppTrimesterReminderUrl(params: {
  parentPhone: string;
  parentName: string;
  schoolName: string;
  studentName: string;
  className: string;
  trimester: RDCTrimester;
  paidUSD: number;
  dueUSD: number;
  remainingUSD: number;
  exchangeRate: number;
}): string {
  let digits = params.parentPhone.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 9 && (digits.startsWith('8') || digits.startsWith('9'))) {
    digits = `243${digits}`;
  }
  if (digits.length === 10 && digits.startsWith('0')) {
    digits = `243${digits.slice(1)}`;
  }

  const cleanParent = params.parentName.trim();
  const hasHonorific = /^(mme|m\.|mr\.?|madame|monsieur|m\/mme|papa|maman)\b/i.test(cleanParent);
  const greeting = cleanParent
    ? hasHonorific
      ? `Bonjour ${cleanParent}`
      : `Bonjour Mme / M. ${cleanParent}`
    : 'Bonjour Mme / M.';

  const paidStr = formatDual(params.paidUSD, params.exchangeRate);
  const totalStr = formatDual(params.dueUSD, params.exchangeRate);
  const restStr = formatDual(params.remainingUSD, params.exchangeRate);

  const message = `${greeting}, c'est ${params.schoolName}. Nous vous rappelons que le paiement des frais de scolarité du ${params.trimester} de ${params.studentName}, en classe de ${params.className}, est en retard. Montant déjà payé : ${paidStr} sur ${totalStr}. Reste à payer : ${restStr}. Merci de bien vouloir régulariser via Cash, M-Pesa, Airtel Money, Orange Money ou Banque. Merci.`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
