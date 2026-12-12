import { describe, expect, it } from 'vitest';
import { formatCurrency, multiplyPrice } from '../src/utils/format';

describe('INR Currency Formatting Utility', () => {
  it('formats standard and lakh INR amounts using Indian grouping and rupee symbol', () => {
    expect(formatCurrency(499)).toBe('₹499');
    expect(formatCurrency('1499.00')).toBe('₹1,499');
    expect(formatCurrency(125000)).toBe('₹1,25,000');
    expect(formatCurrency('2499.50')).toBe('₹2,499.50');
    expect(formatCurrency(0)).toBe('₹0');
    expect(formatCurrency('not-a-number')).toBe('₹0');
  });

  it('never formats with dollar symbol or USD', () => {
    const out = formatCurrency(1499);
    expect(out).not.toContain('$');
    expect(out).not.toContain('USD');
    expect(out.startsWith('₹')).toBe(true);
  });

  it('multiplies decimal INR unit prices cleanly without floating-point drift', () => {
    expect(multiplyPrice('1499.00', 3)).toBe('4497.00');
    expect(multiplyPrice('2499.50', 2)).toBe('4999.00');
  });
});
