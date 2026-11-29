(()=>{
const OTURUM='pdf-atolyesi-oturum', HATA='pdf-atolyesi-giris-hata', BEKLE=30*60*1000, HATIRLA=30*24*60*60*1000;
// "Beni hatırla": anahtar bu cihazın tarayıcısında, dışarı okunamayan biçimde saklanır (şifre saklanmaz)
const depo=is=>new Promise((ok,no)=>{ const r=indexedDB.open('pdf-atolyesi-giris',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('k');
  r.onerror=()=>no(r.error);
  r.onsuccess=()=>{ const db=r.result, t=db.transaction('k',is?'readwrite':'readonly'), q=is?is(t.objectStore('k')):t.objectStore('k').get('hatirla');
    t.oncomplete=()=>{ db.close(); ok(q&&q.result); }; t.onerror=t.onabort=()=>{ db.close(); no(t.error); }; }; });
const hatirlaOku=()=>depo(null).catch(()=>null);
const hatirlaYaz=v=>depo(s=>v?s.put(v,'hatirla'):s.delete('hatirla')).catch(()=>{});
const $=id=>document.getElementById(id);
if(window.top!==window){ document.body.textContent='Bu sayfa başka bir sitenin içinde açılamaz.'; return; }
try{ const m=localStorage.getItem('pdf-atolyesi-tema'); if(m==='light'||m==='dark') document.documentElement.setAttribute('data-theme',m); }catch(e){}
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
const kutu=JSON.parse($('kutu').textContent);
const durum=t=>{ $('durum').textContent=t; };
const oku=a=>{ try{ return JSON.parse((a===HATA?localStorage:sessionStorage).getItem(a)); }catch(e){ return null; } };
const yaz=(a,v)=>{ try{ const d=a===HATA?localStorage:sessionStorage; if(v===null) d.removeItem(a); else d.setItem(a,JSON.stringify(v)); }catch(e){} };
const anahtar=ozel=>crypto.subtle.importKey('pkcs8',ozel,EGRI,false,['deriveBits']);
async function icerik(benim){
  const gecici=await crypto.subtle.importKey('raw',unb64(kutu.gecici),EGRI,false,[]);
  const ortak=await crypto.subtle.deriveBits({name:'ECDH',public:gecici},benim,256);
  const ham=await crypto.subtle.importKey('raw',ortak,'HKDF',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:unb64(kutu.gecici),info:metin.encode('pdfatolyesi-icerik-v1')},ham,{name:'AES-GCM',length:256},false,['decrypt']);
  const acik=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(kutu.iv)},k,unb64(kutu.veri));
  if(kutu.z!=='gzip') return new TextDecoder().decode(acik);
  return new Response(new Blob([acik]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
function ac(sayfa,ozel,hatirli){
  const sakla=()=>{ if(ozel) yaz(OTURUM,{k:ozel,t:Date.now()}); };
  sakla();
  window.siteCikis=async()=>{ yaz(OTURUM,null); window.siteCikis=null; await hatirlaYaz(null); location.reload(); };
  window.siteHatirli=!!hatirli;
  document.open(); document.write(sayfa); document.close();
  // uzun süre uzak kalınırsa yeniden giriş istenir
  let gitti=0;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){ gitti=Date.now(); if(window.siteCikis) sakla(); }
    else if(!hatirli&&gitti&&Date.now()-gitti>BEKLE) window.siteCikis(); else gitti=0; });
  addEventListener('pagehide',()=>{ if(window.siteCikis) sakla(); });
}
$('goster').onchange=()=>{ $('sifre').type=$('goster').checked?'text':'password'; };
let bekleme=0;
function say(){
  const h=oku(HATA), kalan=h?Math.ceil((h.t-Date.now())/1000):0;
  clearTimeout(bekleme);
  $('gir').disabled=kalan>0;
  if(kalan>0){ durum('Çok fazla yanlış deneme. '+kalan+' saniye bekle.'); bekleme=setTimeout(say,1000); } else if($('durum').textContent.startsWith('Çok')) durum('');
}
$('form').onsubmit=async e=>{
  e.preventDefault(); if($('gir').disabled) return;
  $('gir').disabled=true; durum('Kontrol ediliyor…');
  let ozel=null;
  try{ ozel=await ozelAnahtar(kutu.kilit,$('ad').value,$('sifre').value); }catch(err){}
  if(!ozel){
    const n=((oku(HATA)||{}).n||0)+1; yaz(HATA,{n,t:Date.now()+(n<3?0:Math.min(300,2**(n-2))*1000)});
    $('sifre').value=''; $('gir').disabled=false; durum('Kullanıcı adı veya şifre yanlış.'); say(); return;
  }
  yaz(HATA,null);
  try{
    const k=await anahtar(ozel), sayfa=await icerik(k), hatirla=$('hatirla').checked;
    if(hatirla) await hatirlaYaz({k,t:Date.now(),acik:kutu.kilit.acik}); else await hatirlaYaz(null);
    ac(sayfa,hatirla?null:b64(ozel),hatirla);
  }catch(err){ durum('Site açılamadı. Sayfayı yenileyip tekrar dene.'); $('gir').disabled=false; }
};
(async()=>{
  if(!window.crypto||!crypto.subtle||!window.DecompressionStream){ durum('Bu tarayıcı güvenli girişi desteklemiyor. iPhone’unu güncelleyip tekrar dene.'); return; }
  const o=oku(OTURUM);
  if(o&&Date.now()-o.t<BEKLE){ try{ ac(await icerik(await anahtar(unb64(o.k))),o.k); return; }catch(e){} }
  const h=await hatirlaOku();
  if(h&&h.k&&h.acik===kutu.kilit.acik&&Date.now()-h.t<HATIRLA){
    try{ const sayfa=await icerik(h.k); h.t=Date.now(); await hatirlaYaz(h); ac(sayfa,null,true); return; }catch(e){}
  }
  if(h) await hatirlaYaz(null); // süresi dolmuş veya şifre değişmiş
  yaz(OTURUM,null); $('ana').hidden=false; say();
})();
})();
