// Keep the original escapes, number literals and duplicate keys after validation.
export function formatJson(source, compact) {
  try {
    JSON.parse(source);
  } catch (error) {
    throw Error("Geçersiz JSON. " + error.message);
  }
  const pieces = [];
  let previous = "", depth = 0, length = 0;
  for (const [token] of source.matchAll(/"(?:\\[\s\S]|[^"\\])*"|[{}[\],:]|[^\s{}[\],:"]+/gu)) {
    const closing = token === "]" || token === "}";
    const opening = token === "[" || token === "{";
    const afterOpen = previous === "[" || previous === "{";
    if (closing) depth--;
    let space = "";
    if (!compact) {
      if ((afterOpen && !closing) || (closing && !afterOpen) || previous === ",") {
        if (depth > 256) throw Error("Girinti için iç içe alan sayısı çok yüksek.");
        space = "\n" + "  ".repeat(depth);
      } else if (previous === ":") space = " ";
    }
    length += space.length + token.length;
    if (length > 8_000_000) throw Error("Biçimlendirilmiş sonuç çok büyük. Daha küçük bir bölüm seç.");
    pieces.push(space, token);
    if (opening) depth++;
    previous = token;
  }
  return pieces.join("");
}

export function cleanUrl(input) {
  const raw = input.trim();
  let url;
  try { url = new URL(raw); } catch { /* handled below */ }
  if (!/^https?:\/\//i.test(raw) || !url || /\s/.test(raw)) throw Error("http veya https ile başlayan tek bir web adresi gir.");
  const known = /^(?:utm_.+|fbclid|gclid|dclid|msclkid|igshid|mc_cid|mc_eid)$/i;
  const signed = /^(?:x-amz-signature|x-goog-signature|signature|sig|hmac)$/i;
  const hash = raw.indexOf("#");
  const base = hash < 0 ? raw : raw.slice(0, hash);
  const start = base.indexOf("?");
  if (start < 0) return { value: raw, removed: 0 };
  const parts = base.slice(start + 1).split("&");
  const key = part => new URLSearchParams(part).keys().next().value || "";
  if (parts.some(part => signed.test(key(part)))) throw Error("Bu adres imzalı görünüyor. Temizleme bağlantıyı geçersiz kılabilir.");
  const keep = parts.filter(part => !known.test(key(part)));
  const removed = parts.length - keep.length;
  if (!removed) return { value: raw, removed };
  return { value: base.slice(0, start) + (keep.length ? "?" + keep.join("&") : "") + (hash < 0 ? "" : raw.slice(hash)), removed };
}
