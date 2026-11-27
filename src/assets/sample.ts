/**
 * SYNTHETIC SAMPLE — no real personal information.
 * Noisy document demonstrating every supported PII type, repeated identities,
 * invalid card candidates, dates, harmless numbers, and ordinary prose.
 */

export const SAMPLE_LABEL = 'SYNTHETIC SAMPLE — no real personal information.';

export const SAMPLE_TEXT = `${SAMPLE_LABEL}

SUPPORT TICKET #VEIL-2026-0042 (synthetic test data)

From: Asha Rao <asha.rao@example.com>
Cc: asha.rao@example.com, support@veil.example.org
Repeated sender ASHA.RAO@example.com and asha.rao+tickets@example.com appear again.

Contact phone (India): +91 98765 43210
Alternate Indian mobile: +91-9876543210
Local format: 098765 43210
International (US): +1 415 555 0132
International (UK): +44 20 7946 0958
Landline: 020 7946 0958

Network: server 192.168.1.42 reached 10.0.0.1 and gateway 172.16.254.3.
Public resolver 8.8.8.8. Bad address 999.999.1.1 is harmless text.
IPv6 loopback ::1, link-local fe80::a634:d9ff:fec9:1b7f, full 2001:0db8:0000:0000:0000:ff00:0042:8329.
Repeated ::1 again. IPv4-mapped ::ffff:192.0.2.128.

Tax ID (PAN, synthetic): ABCDE1234F and repeated abcde1234f. Another PAN: BNZAA2318Q.
Aadhaar (synthetic, checksum-valid): 2345 6789 0124 and 987654321096, repeated 2345-6789-0124.
Harmless number 234567890123 is not Aadhaar.

Card on file (PUBLIC PAYMENT TEST NUMBER, not real): 4111 1111 1111 1111
Visa test: 4111111111111111  Mastercard test: 5555 5555 5555 4444  Amex test: 3782 822463 10005
Invalid card candidate 4111 1111 1111 1112 (fails Luhn) and 1234 5678 9012 3456 (not a card).

Dates and numbers to keep: 2026-11-27, 11/27/2026, 0042, 3.14159, 1000000, 42, 007.
Order #12345, invoice 20261127, amount 4999.00 USD. Phone-like 12345 is harmless.

This paragraph is ordinary non-sensitive prose. Nothing here should be redacted.
VEIL processes everything locally in your browser. No data leaves your device.
`;
