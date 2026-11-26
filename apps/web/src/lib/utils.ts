import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
  formatCurrencyDisplay,
  MAX_AVATAR_IMAGE_BYTES,
  type JewelAdminDto,
  type JewelDto,
  type OperationalSettingsDto,
  type StockHealthStatus,
  type UserRole,
} from '@alex-joyeria/shared-schemas';

export function getDefaultHomePath(role?: UserRole | string | null): string {
  return role === 'SELLER' ? '/pos' : '/inventory';
}

export function formatBobCurrency(amount: number): string {
  return formatCurrencyDisplay(amount, 'Bs ', 2);
}

export function formatUsdSmart(
  amount: number,
  settings: Pick<OperationalSettingsDto, 'currencySymbol' | 'displayDecimals'>,
): string {
  const decimals = Number.isInteger(amount) ? settings.displayDecimals : 2;
  return formatCurrencyDisplay(amount, settings.currencySymbol, decimals);
}

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function isAdminJewel(jewel: JewelDto): jewel is JewelAdminDto {
  return (
    'arrivalPrice' in jewel &&
    'profit' in jewel &&
    'marginPercent' in jewel
  );
}

export function formatMarginPercent(marginPercent: number): string {
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(marginPercent);
  return `${formatted}%`;
}

export function formatSignedProfit(
  profit: number,
  settings: Pick<OperationalSettingsDto, 'currencySymbol' | 'displayDecimals'>,
): string {
  const prefix = profit < 0 ? '-' : '+';
  return `${prefix}${formatCurrencyDisplay(
    Math.abs(profit),
    settings.currencySymbol,
    settings.displayDecimals,
  )}`;
}

export const ALLOWED_IMAGE_MIME = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export function validateUploadImageFile(
  file: File,
  maxSizeBytes = MAX_AVATAR_IMAGE_BYTES,
): string | null {
  if (!(ALLOWED_IMAGE_MIME as readonly string[]).includes(file.type)) {
    return 'Formato no válido. Usa una imagen JPG, PNG o WebP.';
  }
  if (file.size > maxSizeBytes) {
    const limitMb = Math.round((maxSizeBytes / (1024 * 1024)) * 10) / 10;
    return `La fotografía supera el límite de ${limitMb} MB.`;
  }
  return null;
}

export function getMediaUrl(relativePath: string | null | undefined): string | null {
  if (!relativePath) {
    return null;
  }
  return `/api/v1/media/${relativePath}`;
}

export function formatWeightGrams(weightGrams: number): string {
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 3,
  }).format(weightGrams);
  return `${formatted} g`;
}

export function getStockBadgeInfo(status: StockHealthStatus): {
  label: string;
  tone: 'success' | 'warning' | 'destructive';
} {
  switch (status) {
    case 'OUT_OF_STOCK':
      return { label: 'Agotado', tone: 'destructive' };
    case 'LOW_STOCK':
      return { label: 'Stock bajo', tone: 'warning' };
    case 'IN_STOCK':
      return { label: 'En stock', tone: 'success' };
  }
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0]?.slice(0, 2).toUpperCase() ?? 'AJ';
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}
