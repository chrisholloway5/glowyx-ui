/**
 * How many digits a currency has after the point by ISO 4217: 2 for EUR, 0 for JPY, 3 for KWD. Not
 * from Intl, which has none for HUF and IDR because shops there leave them out: a payment provider's
 * amount in the smallest unit would be read a hundred times too large.
 */
export function currencyDigits(code: string): number {
  if (/^(?:BIF|CLP|DJF|GNF|ISK|JPY|KMF|KRW|PYG|RWF|UGX|UYI|VND|VUV|XAF|XOF|XPF)$/i.test(code)) {
    return 0;
  }
  if (/^(?:BHD|IQD|JOD|KWD|LYD|OMR|TND)$/i.test(code)) return 3;
  return /^(?:CLF|UYW)$/i.test(code) ? 4 : 2;
}
