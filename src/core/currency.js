/**
 * Format dan penguraian nominal Rupiah.
 * Semua nominal di aplikasi ini adalah integer (tanpa desimal) untuk
 * menghindari galat pembulatan.
 */

const GROUPER = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

/** Satu-satunya tanda minus yang dipakai di seluruh tampilan nominal. */
const MINUS = '−';

/** Batas atas wajar: seribu triliun rupiah. */
export const MAX_AMOUNT = 1_000_000_000_000_000;

export function isIntegerRupiah(value) {
  return Number.isInteger(value) && value > 0 && value <= MAX_AMOUNT;
}

/** "1500000" -> "1.500.000" */
export function groupDigits(value) {
  const n = Number.isFinite(value) ? Math.trunc(Math.abs(value)) : 0;
  return GROUPER.format(n);
}

/** 1500000 -> "Rp1.500.000", -20000 -> "−Rp20.000" */
export function formatRupiah(value) {
  const safe = Number.isFinite(value) ? Math.trunc(value) : 0;
  const sign = safe < 0 ? MINUS : '';
  return `${sign}Rp${groupDigits(safe)}`;
}

/** 1500000 -> "+Rp1.500.000", -20000 -> "−Rp20.000" */
export function formatRupiahSigned(value) {
  const safe = Number.isFinite(value) ? Math.trunc(value) : 0;
  if (safe === 0) return formatRupiah(0);
  return safe > 0 ? `+${formatRupiah(safe)}` : formatRupiah(safe);
}

/** Bentuk ringkas untuk kartu sempit: 1250000 -> "1,3 jt" */
export function formatRupiahCompact(value) {
  const safe = Number.isFinite(value) ? Math.trunc(value) : 0;
  const sign = safe < 0 ? MINUS : '';
  const abs = Math.abs(safe);
  if (abs < 1_000) return `${sign}${formatRupiah(abs)}`;
  const units = [
    { limit: 1_000_000_000_000, suffix: ' T' },
    { limit: 1_000_000_000, suffix: ' M' },
    { limit: 1_000_000, suffix: ' jt' },
    { limit: 1_000, suffix: ' rb' },
  ];
  for (let index = 0; index < units.length; index += 1) {
    const { limit, suffix } = units[index];
    if (abs < limit) continue;
    const scaled = compactValue(abs / limit);
    // Pembulatan bisa mencapai 1000 satuan; promosikan ke satuan di atasnya
    // supaya tidak muncul "Rp1000 rb" atau "Rp1000 jt".
    if (scaled.value >= 1_000 && index > 0) {
      const next = units[index - 1];
      return `${sign}Rp${compactValue(abs / next.limit).text}${next.suffix}`;
    }
    return `${sign}Rp${scaled.text}${suffix}`;
  }
  return `${sign}${formatRupiah(abs)}`;
}

/** Angka skala satuan: 1 desimal di bawah 100, bulat mulai 100. */
function compactValue(scaled) {
  if (scaled >= 100) {
    const rounded = Math.round(scaled);
    return { text: groupDigits(rounded), value: rounded };
  }
  const text = scaled.toFixed(1).replace('.', ',');
  return { text: text.replace(/,0$/, ''), value: Number(text.replace(',', '.')) };
}

/**
 * Mengubah ketikan pengguna menjadi integer rupiah.
 * Titik dan koma diperlakukan sebagai pemisah ribuan sehingga
 * "1.500.000", "1500000", dan "1,500,000" menghasilkan angka yang sama.
 * Mengembalikan null jika tidak ada digit sama sekali.
 */
export function parseRupiah(input) {
  if (typeof input === 'number') {
    return Number.isFinite(input) ? Math.trunc(Math.abs(input)) : null;
  }
  if (typeof input !== 'string') return null;

  const minus = input.trim().startsWith('-');
  const digits = input.replace(/[^\d]/g, '');
  if (!digits) return null;

  const value = Number.parseInt(digits, 10);
  if (!Number.isSafeInteger(value)) return null;
  return minus ? -value : value;
}

/** Menormalkan ketikan menjadi teks bergrup: "0015000" -> "15.000" */
export function formatAmountInput(digits) {
  const clean = String(digits ?? '').replace(/[^\d]/g, '');
  if (!clean) return '';
  const normalized = clean.replace(/^0+(?=\d)/, '');
  const value = Number.parseInt(normalized, 10);
  // Di atas Number.MAX_SAFE_INTEGER pengelompokan akan mengubah angka;
  // tampilkan apa adanya supaya pengguna melihat nilai yang benar-benar diketik.
  if (!Number.isSafeInteger(value)) return normalized;
  return groupDigits(value);
}
