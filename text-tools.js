const alphabet = new Intl.Collator("tr", { numeric: true });
const number = value => value.toLocaleString("tr-TR");

export function cleanLines(input, options) {
  let rows = input.split(/\r\n?|\n/);
  if (options.trim) rows = rows.map(row => row.trim());
  if (options.empty) rows = rows.filter(row => row.trim().length);
  if (options.unique) rows = [...new Set(rows)];
  if (options.sort) rows.sort(alphabet.compare);
  return rows.join("\n");
}

export function summarizeText(input) {
  if (input.length > 250_000) throw Error("Sayaç en fazla 250.000 karakterlik metni işleyebilir.");
  const words = (input.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’][\p{L}\p{N}\p{M}]+)*/gu) || []).length;
  let characters = 0, visible = 0;
  const graphemes = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("tr", {granularity: "grapheme"}).segment(input)
    : Array.from(input);
  for (const entry of graphemes) {
    characters++;
    if (/\S/u.test(entry.segment ?? entry)) visible++;
  }
  return [
    `Kelime: ${number(words)}`,
    `Karakter: ${number(characters)}`,
    `Boşluksuz karakter: ${number(visible)}`,
    `Paragraf: ${number(input.trim().split(/\r?\n\s*\r?\n/).filter(Boolean).length)}`,
    `Tahmini okuma süresi (200 kelime/dk): ${number(Math.ceil(words / 200))} dk`
  ].join("\n");
}

function trimLink(value) {
  let link = value.replace(/[.,;:!?…]+$/u, "");
  let balance = 0;
  for (const c of link) {
    if (c === "(") balance++;
    if (c === ")") balance--;
  }
  while (balance < 0 && link.endsWith(")")) {
    link = link.slice(0, -1);
    balance++;
  }
  return link;
}

export function extractItems(input, kind) {
  if (kind === "emails") {
    const email = /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
    return [...new Set(input.match(email) || [])];
  }
  const found = new Set();
  for (const [raw] of input.matchAll(/https?:\/\/[^\s<>"'“”‘’]+/giu)) {
    const link = trimLink(raw);
    try {
      if (new URL(link).hostname) found.add(link);
    } catch { /* Eksik bir adresi atla. */ }
  }
  return [...found];
}

export function summarizeTable(header, records) {
  if (header.length > 2000 || header.length * records.length > 2_000_000) throw Error("Tablo çok büyük. Daha az satır veya sütun seç.");
  const empty = header.map(() => 0);
  const seen = new Set();
  let duplicate = 0, irregular = 0;
  for (const row of records) {
    const key = JSON.stringify(row);
    if (seen.has(key)) duplicate++;
    else seen.add(key);
    if (row.length !== header.length) irregular++;
    header.forEach((_, i) => {
      if (!row[i]?.trim()) empty[i]++;
    });
  }
  const report = [
    `Kayıt: ${number(records.length)}`, `Başlık sütunu: ${number(header.length)}`,
    `Yinelenen kayıt: ${number(duplicate)}`, `Sütun sayısı başlıktan farklı kayıt: ${number(irregular)}`,
    "", "Sütunlara göre boş hücre sayısı"
  ];
  header.forEach((title, i) => report.push(`${i + 1}. ${title || "(başlıksız)"}: ${number(empty[i])}`));
  return report.join("\n");
}
