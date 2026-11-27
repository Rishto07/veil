/**
 * Verhoeff checksum validation, used by UIDAI Aadhaar numbers.
 * A 12-digit number is checksum-valid when the full 12-digit value
 * satisfies Verhoeff(0, d1..d12) == true.
 */

// Multiplication table.
const D_TABLE: readonly number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

// Permutation table.
const P_TABLE: readonly number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/** Validate a string of ASCII digits with the Verhoeff algorithm. */
export function verhoeffValid(digits: string): boolean {
  if (digits.length === 0 || !/^[0-9]+$/.test(digits)) {
    return false;
  }
  let checksum = 0;
  // Process digits right-to-left; position i (1-based from right) uses P[i mod 8].
  for (let i = 0; i < digits.length; i += 1) {
    const digit = digits.charCodeAt(digits.length - 1 - i) - 48;
    const permutationRow = P_TABLE[i % 8];
    const dRow = D_TABLE[checksum];
    if (!permutationRow || !dRow) {
      return false;
    }
    checksum = dRow[permutationRow[digit] ?? 0] ?? 0;
  }
  return checksum === 0;
}
