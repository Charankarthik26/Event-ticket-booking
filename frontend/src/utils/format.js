export function formatPrice(paise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(paise / 100);
}

export function toPaise(rupees) {
  const value = String(rupees).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error('Enter a valid price with up to two decimals.');
  }

  const [whole, decimal = ''] = value.split('.');

  const result = Number(whole) * 100 + Number(decimal.padEnd(2, '0'));

  if (!Number.isSafeInteger(result)) {
    throw new Error('Price exceeds the supported limit.');
  }

  return result;
}

export function formatDate(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function isUpcoming(value) {
  return Date.parse(value) > Date.now();
}

export function toLocalDateTime(value) {
  const date = new Date(value);

  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return local.toISOString().slice(0, 16);
}
