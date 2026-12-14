export type BaseCurrency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'AUD' | 'CAD' | 'CHF';

export function formatCurrency(
  amount: number,
  currency: BaseCurrency = 'USD',
  options?: { showSign?: boolean; compact?: boolean }
): string {
  const { showSign = false, compact = false } = options ?? {};
  const absFormatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    notation: compact ? 'compact' : 'standard',
    minimumFractionDigits: currency === 'JPY' || compact ? 0 : 2,
    maximumFractionDigits: currency === 'JPY' || compact ? 0 : 2,
  }).format(Math.abs(amount));

  if (amount > 0 && showSign) return `+${absFormatted}`;
  if (amount < 0) return `-${absFormatted}`;
  return absFormatted;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}