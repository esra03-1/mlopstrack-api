/** Mühendis adını Türkçedeki I/ı ve İ/i eşleşmelerine göre karşılaştırmaya hazırlar. */
function normalizeAssigneeName(name) {
  return String(name ?? '').trim().normalize('NFC').toLocaleLowerCase('tr');
}

module.exports = normalizeAssigneeName;
