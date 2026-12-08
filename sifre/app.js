import { WORDS } from "./words.js?v=1";

const $ = (id) => document.getElementById(id);
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ", UPPER_SIM = "IO";
const LOWER = "abcdefghijkmnopqrstuvwxyz", LOWER_SIM = "l";
const DIGIT = "23456789", DIGIT_SIM = "01";
const SYMBOL = "!?#$%&*+-=@^_";
const LIMITS = { words: [3, 8, 5, "Kelime sayısı"], chars: [8, 64, 16, "Uzunluk"], pin: [4, 12, 6, "Rakam sayısı"] };
let kind = "words";
const lengths = { words: 5, chars: 16, pin: 6 };

/** 0 ≤ sonuç < n, eşit olasılıklı (kripto rastgelelik) */
export function randomInt(n) {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}
const pick = (s) => s[randomInt(s.length)];

function charset() {
  const similar = $("c-similar").checked;
  const sets = [];
  if ($("c-upper").checked) sets.push(UPPER + (similar ? "" : UPPER_SIM));
  if ($("c-lower").checked) sets.push(LOWER + (similar ? "" : LOWER_SIM));
  if ($("c-digit").checked) sets.push(DIGIT + (similar ? "" : DIGIT_SIM));
  if ($("c-symbol").checked) sets.push(SYMBOL);
  return sets;
}

function make() {
  const n = lengths[kind];
  if (kind === "pin") {
    let pin;
    // 1111, 1234 gibi tahmin edilebilir PIN'leri verme
    do pin = Array.from({ length: n }, () => pick("0123456789")).join("");
    while (/^(\d)\1+$/.test(pin) || "01234567890123456789".includes(pin) || "98765432109876543210".includes(pin));
    return { text: pin, bits: n * Math.log2(10) };
  }
  if (kind === "chars") {
    const sets = charset();
    const all = sets.join("");
    // her seçili gruptan en az bir karakter olsun
    let chars;
    do chars = Array.from({ length: n }, () => pick(all));
    while (!sets.every((set) => chars.some((c) => set.includes(c))));
    return { text: chars.join(""), bits: n * Math.log2(all.length) };
  }
  const caps = $("w-caps").checked;
  const parts = Array.from({ length: n }, () => {
    const w = pick(WORDS);
    return caps ? w[0].toUpperCase() + w.slice(1) : w;
  });
  let bits = n * Math.log2(WORDS.length);
  if ($("w-number").checked) { parts.push(String(10 + randomInt(90))); bits += Math.log2(90); }
  return { text: parts.join($("separator").value), bits };
}

function label(bits) {
  if (bits < 30) return "Zayıf";
  if (bits < 45) return "Orta";
  if (bits < 65) return "Güçlü";
  return "Çok güçlü";
}

function render() {
  if (kind === "chars" && !charset().length) {
    $("strength").textContent = "En az bir karakter türü seç.";
    $("list").replaceChildren();
    return;
  }
  const items = Array.from({ length: 5 }, make);
  const bits = items[0].bits;
  $("strength").textContent = `Güç: ${label(bits)}` + (kind === "pin" ? " · PIN'ler yalnızca deneme sınırı olan yerlerde (kart, telefon) kullanılmalı." : "");
  $("list").replaceChildren(...items.map(({ text }) => {
    const li = document.createElement("li");
    const code = document.createElement("code");
    code.textContent = text;
    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Kopyala";
    copy.setAttribute("aria-label", "Şifreyi kopyala");
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(text); copy.textContent = "Kopyalandı"; }
      catch { getSelection().selectAllChildren(code); copy.textContent = "Seçildi"; }
      setTimeout(() => { copy.textContent = "Kopyala"; }, 1500);
    });
    li.append(code, copy);
    return li;
  }));
}

function setKind(k) {
  kind = k;
  document.querySelectorAll("[data-kind]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === k)));
  const [min, max, , text] = LIMITS[k];
  $("length").min = min; $("length").max = max; $("length").value = lengths[k];
  $("length-label").textContent = text;
  $("length-value").textContent = lengths[k];
  $("word-options").hidden = k !== "words";
  $("char-options").hidden = k !== "chars";
  render();
}

document.querySelectorAll("[data-kind]").forEach((b) => b.addEventListener("click", () => setKind(b.dataset.kind)));
$("length").addEventListener("input", () => {
  lengths[kind] = Number($("length").value);
  $("length-value").textContent = lengths[kind];
  render();
});
for (const id of ["w-number", "w-caps", "separator", "c-upper", "c-lower", "c-digit", "c-symbol", "c-similar"]) $(id).addEventListener("change", render);
$("generate").addEventListener("click", render);
for (const [k, [, , def]] of Object.entries(LIMITS)) lengths[k] = def;
setKind("words");
