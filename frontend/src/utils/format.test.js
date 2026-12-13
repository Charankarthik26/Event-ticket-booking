import { describe, expect, it } from 'vitest';
import { formatPrice, isUpcoming, toPaise } from './format';

describe('Price formatting', () => {
  it('converts paise to displayed rupees', () => {
    expect(formatPrice(50000)).toBe('₹500.00');
  });

  it('formats free tickets', () => {
    expect(formatPrice(0)).toBe('₹0.00');
  });

  it('converts rupees to integer paise', () => {
    expect(toPaise('499.99')).toBe(49999);
  });

  it('preserves decimal currency accuracy', () => {
    expect(toPaise('0.29')).toBe(29);
  });
});

describe('Event date validation', () => {
  it('identifies upcoming events', () => {
    expect(isUpcoming(new Date(Date.now() + 60000).toISOString())).toBe(true);
  });

  it('identifies past events', () => {
    expect(isUpcoming(new Date(Date.now() - 60000).toISOString())).toBe(false);
  });

  it('rejects invalid event dates', () => {
    expect(isUpcoming('invalid')).toBe(false);
  });
});
