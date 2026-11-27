/**
 * Luhn checksum validation (ISO/IEC 7812) used to prevent false positives
 * on random numeric strings for credit card detection.
 */
export function luhnValid(digits: string): boolean {
  // digits must be a non-empty string of ASCII digits only.
  if (digits.length === 0 || !/^[0-9]+$/.test(digits)) {
    return false;
  }
  let sum = 0;
  // Iterate from rightmost digit; every second digit from the right is doubled.
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    const n = digits.charCodeAt(i) - 48;
    const positionFromRight = digits.length - 1 - i;
    let value = n;
    if (positionFromRight % 2 === 1) {
      value *= 2;
      if (value > 9) {
        value -= 9;
      }
    }
    sum += value;
  }
  return sum % 10 === 0;
}
