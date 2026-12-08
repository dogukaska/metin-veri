const $ = (id) => document.getElementById(id);
let last = "";

function randomInt(n) {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}

/** Listeyi ayrıştırır: satır ya da virgül, baştaki numaralar ve boşluklar temizlenir */
export function parseNames(text, unique) {
  const parts = text.split(/\r?\n|[,;]/).map((s) => s.replace(/^\s*\d+[.)-]\s+/, "").trim()).filter(Boolean);
  if (!unique) return parts;
  const seen = new Set(), out = [];
  for (const p of parts) {
    const key = p.replace(/^@/, "").toLocaleLowerCase("tr");
    if (!seen.has(key)) { seen.add(key); out.push(p); }
  }
  return out;
}

function count() {
  const all = parseNames($("names").value, false).length;
  const uniq = parseNames($("names").value, true).length;
  $("count").textContent = !all ? "" : $("unique").checked && uniq !== all
    ? `${uniq} katılımcı (${all - uniq} tekrar çıkarıldı)` : `${all} katılımcı`;
}

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function draw() {
  const names = parseNames($("names").value, $("unique").checked);
  const w = Number($("winners").value), b = Number($("backups").value);
  $("status").textContent = "";
  if (names.length < 2) { $("status").textContent = "En az iki katılımcı yaz."; return; }
  if (!Number.isInteger(w) || w < 1 || !Number.isInteger(b) || b < 0) { $("status").textContent = "Kazanan ve yedek sayısını tam sayı olarak gir."; return; }
  if (w + b > names.length) { $("status").textContent = `Kazanan ve yedek toplamı katılımcı sayısını (${names.length}) geçemez.`; return; }
  $("draw").disabled = $("again").disabled = $("copy").disabled = true;
  $("result-panel").hidden = false;
  $("result").replaceChildren();
  // kısa bir heyecan: isimler hızla döner
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) for (let i = 0; i < 18; i++) { $("spinner").textContent = names[randomInt(names.length)]; await wait(40 + i * 6); }
  $("spinner").textContent = "";
  const order = shuffle(names);
  const winners = order.slice(0, w), backups = order.slice(w, w + b);
  const time = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeStyle: "short" }).format(new Date());
  const section = (title, list, cls) => {
    const h = document.createElement("h2"); h.textContent = title;
    const ol = document.createElement("ol"); ol.className = cls;
    ol.append(...list.map((n) => { const li = document.createElement("li"); li.textContent = n; return li; }));
    return [h, ol];
  };
  const meta = document.createElement("p");
  meta.className = "meta";
  meta.textContent = `${names.length} katılımcı arasından · ${time}`;
  $("result").append(...section(w > 1 ? "Kazananlar" : "Kazanan", winners, "winners"), ...(b ? section("Yedekler", backups, "backups") : []), meta);
  last = [`Kazanan${w > 1 ? "lar" : ""}:`, ...winners.map((n, i) => `${i + 1}. ${n}`),
    ...(b ? ["", "Yedekler:", ...backups.map((n, i) => `${i + 1}. ${n}`)] : []), "", meta.textContent].join("\n");
  $("draw").disabled = $("again").disabled = $("copy").disabled = false;
  $("result").focus?.();
}

$("names").addEventListener("input", count);
$("unique").addEventListener("change", count);
$("draw").addEventListener("click", draw);
$("again").addEventListener("click", draw);
$("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(last); $("copy").textContent = "Kopyalandı"; }
  catch { $("copy").textContent = "Kopyalanamadı"; }
  setTimeout(() => { $("copy").textContent = "Sonucu kopyala"; }, 1500);
});
