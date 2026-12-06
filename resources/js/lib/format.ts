import type { CurrencyConfig } from '@/types';

const DEFAULT_CURRENCY: CurrencyConfig = {
    code: 'IDR',
    symbol: 'Rp',
    minorUnit: 1,
};

/**
 * Format an integer minor-unit amount according to the active currency config.
 * Example: IDR minorUnit=1 -> 50000 => "Rp 50.000", USD minorUnit=100 -> 6000 => "$ 60".
 */
export function formatCurrency(
    amountMinorUnits: number,
    currency: CurrencyConfig = DEFAULT_CURRENCY,
): string {
    const minorUnit = currency.minorUnit > 0 ? currency.minorUnit : 1;
    const majorValue = amountMinorUnits / minorUnit;

    if (currency.code === 'IDR') {
        const formatted = new Intl.NumberFormat('id-ID', {
            maximumFractionDigits: 0,
        }).format(Math.round(majorValue));

        return `${currency.symbol} ${formatted}`;
    }

    const hasFraction = Math.round(majorValue * 100) % 100 !== 0;
    const formatted = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: hasFraction ? 2 : 0,
        maximumFractionDigits: 2,
    }).format(majorValue);

    return `${currency.symbol} ${formatted}`;
}
