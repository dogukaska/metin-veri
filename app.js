import { cleanUrl, formatJson } from "./structured-text.mjs?v=1";
import { cleanLines, extractItems, summarizeTable, summarizeText } from "./text-tools.js?v=1";
const $=id=>document.getElementById(id);
let result = "", revision = 0;
const lines = text => text.replace(/\r\n?/g,"\n").split("\n");
function clear() {
  revision++;
  result = "";
  $("diff").hidden = $("output-label").hidden = true;
  $("copy").disabled = $("download").disabled = true;
  $("status").textContent = "";
}
function selectMode() {
  const mode=$("mode").value;
  $("second-label").hidden=mode!=="diff";
  const tabular = mode === "csv" || mode === "tablo";
  $("csv-label").hidden = $("delimiter-label").hidden = !tabular;
  $("json-options").hidden = mode !== "json";
  $("clean-options").hidden = mode !== "temizle";
  $("extract-options").hidden = mode !== "ayikla";
  $("input-label").textContent = tabular ? "CSV metni (ilk satır başlıktır)" : ({ diff: "İlk metin", json: "JSON metni", baglanti: "Web adresi" }[mode] || "Metin");
  clear();
}
const linkedMode = new URLSearchParams(location.search).get("arac");
if ([...$("mode").options].some(option => option.value === linkedMode)) $("mode").value = linkedMode;
selectMode();
$("mode").addEventListener("change", selectMode);
for (const id of ["trim", "empty", "unique", "sort", "extract-kind", "delimiter", "json-format"]) $(id).addEventListener("change", clear);
for (const id of ["first","second"]) $(id).addEventListener("input",clear);
$("file").addEventListener("change",async () => {
  const file=$("file").files[0];
  if (!file) return;
  $("file").value="";
  clear();
  const request = revision;
  if(file.size>5*1024*1024) { $("status").textContent="5 MiB’tan küçük bir CSV seç.";return; }
  try {
    const text = await file.text();
    if (request === revision) { $("first").value = text; clear(); }
  } catch {
    if (request === revision) $("status").textContent="CSV okunamadı.";
  }
});
function compare(a,b) {
  if(a.length>4000||b.length>4000||a.length*b.length>4_000_000) throw Error("Karşılaştırma için daha kısa metinler seç.");
  const width=b.length+1;
  const d=new Uint16Array((a.length+1)*width);
  for(let i=a.length-1;i>=0;i--) {
    for(let j=b.length-1;j>=0;j--) {
      const next=(i+1)*width+j, at=i*width+j;
      d[at]=a[i]===b[j]?d[next+1]+1:Math.max(d[next],d[at+1]);
    }
  }
  const out=[];
  let i=0,j=0;
  while(i<a.length||j<b.length) {
    if(i<a.length&&j<b.length&&a[i]===b[j]) {
      out.push([" ",a[i++]]);
      j++;
    }
    else if(i<a.length&&(j===b.length||d[(i+1)*width+j]>=d[i*width+j+1])) out.push(["-",a[i++]]);
    else out.push(["+",b[j++]]);
  }
  return out;
}
$("run").addEventListener("click",() => {
  clear();
  const mode=$("mode").value;
  const input=$("first").value;
  if(!input.trim()&&(mode!=="diff"||!$("second").value.trim())) {
    $("status").textContent="İşlemek için metin gir veya bir CSV dosyası seç.";
    return;
  }
  if(input.length>5_000_000||(mode==="diff"&&$("second").value.length>5_000_000)) {
    $("status").textContent="Metin çok uzun.";
    return;
  }
  try {
    if(mode==="diff") {
      const changes=compare(input?lines(input):[],$("second").value?lines($("second").value):[]);
      const fragment=document.createDocumentFragment();
      for(const [op,line] of changes) {
        const row=document.createElement("span");
        row.className=op==="+"?"diff-add":op==="-"?"diff-del":"";
        row.textContent=op+" "+line+"\n";
        fragment.append(row);
      }
      $("diff").replaceChildren(fragment);$("diff").hidden=false;
      result=changes.map(([op,line])=>op+" "+line).join("\n");
      $("status").textContent=changes.filter(([op])=>op!==" ").length+" satır farkı.";
    } else if(mode==="lines") {
      const source=lines(input);
      const unique=[...new Set(source)];
      result=unique.join("\n");
      $("status").textContent=(source.length-unique.length)+" yinelenen satır kaldırıldı.";
    } else if (mode === "json") {
      result = formatJson(input, $("json-format").value === "compact");
      $("status").textContent = "JSON geçerli.";
    } else if (mode === "baglanti") {
      const cleaned = cleanUrl(input);
      result = cleaned.value;
      $("status").textContent = cleaned.removed ? cleaned.removed + " takip etiketi kaldırıldı." : "Bilinen takip etiketi bulunamadı.";
    } else if (mode === "sayac") {
      result = summarizeText(input);
      $("status").textContent = "Metin sayıldı.";
    } else if (mode === "temizle") {
      const options = Object.fromEntries(["trim", "empty", "unique", "sort"].map(key => [key, $(key).checked]));
      result = cleanLines(input, options);
      $("status").textContent = "Metin temizlendi.";
    } else if (mode === "ayikla") {
      const items = extractItems(input, $("extract-kind").value);
      result = items.join("\n");
      $("status").textContent = items.length + " farklı sonuç bulundu.";
      if (!items.length) return;
    } else {
      const separator = $("delimiter").value;
      const csv = window.Papa.parse(input, {
        delimiter: separator === "tab" ? "\t" : separator,
        skipEmptyLines: mode === "tablo" ? true : "greedy"
      });
      const error=csv.errors.find(e=>e.type==="Quotes");
      if(error) throw Error("CSV’de kapanmamış tırnak var.");
      const [header,...records]=csv.data;
      if (!header) throw Error("CSV’de işlenecek kayıt yok.");
      if (mode === "tablo") {
        result = summarizeTable(header, records);
        $("status").textContent = "Başlık satırı ve boş satırlar kayıt sayısına dahil edilmedi.";
      } else {
        const seen=new Set();
        const unique=records.filter(row=>{
          const key=JSON.stringify(row);
          if(seen.has(key)) return false;
          seen.add(key);return true;
        });
        result=window.Papa.unparse([header,...unique],{delimiter:csv.meta.delimiter,escapeFormulae:true});
        $("status").textContent=(records.length-unique.length)+" yinelenen kayıt kaldırıldı.";
      }
    }
    if(mode!=="diff") {
      $("output").value=result;
      $("output-label").hidden=false;
    }
    $("download").disabled=$("copy").disabled=false;
  } catch(e) {$("status").textContent=e.message||"İşlem tamamlanamadı.";}
});
$("copy").addEventListener("click",async ()=>{
  try {await navigator.clipboard.writeText(result);$("status").textContent="Kopyalandı.";}
  catch {$("status").textContent="Kopyalanamadı. Sonucu indirebilirsin.";}
});
$("download").addEventListener("click",()=>{
  const csv=$("mode").value==="csv";
  const json=$("mode").value==="json";
  const url=URL.createObjectURL(new Blob([csv?"\uFEFF":"",result],{type:csv?"text/csv;charset=utf-8":json?"application/json":"text/plain;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=csv?"temiz-veri.csv":json?"sonuc.json":"sonuc.txt";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
});
