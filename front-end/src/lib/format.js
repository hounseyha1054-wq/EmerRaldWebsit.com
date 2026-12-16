const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Format a number as a US-dollar price, e.g. 1.5 -> "$1.50". */
export const formatPrice = (value) => usd.format(Number(value) || 0);
