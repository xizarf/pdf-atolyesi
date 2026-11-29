(()=>{
const OTURUM='pdf-atolyesi-oturum', HATA='pdf-atolyesi-giris-hata', BEKLE=30*60*1000;
const $=id=>document.getElementById(id);
if(window.top!==window){ document.body.textContent='Bu sayfa başka bir sitenin içinde açılamaz.'; return; }
try{ const m=localStorage.getItem('pdf-atolyesi-tema'); if(m==='light'||m==='dark') document.documentElement.setAttribute('data-theme',m); }catch(e){}
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
const kutu=JSON.parse($('kutu').textContent);
const durum=t=>{ $('durum').textContent=t; };
const oku=a=>{ try{ return JSON.parse((a===HATA?localStorage:sessionStorage).getItem(a)); }catch(e){ return null; } };
const yaz=(a,v)=>{ try{ const d=a===HATA?localStorage:sessionStorage; if(v===null) d.removeItem(a); else d.setItem(a,JSON.stringify(v)); }catch(e){} };
async function icerik(ozel){
  const benim=await crypto.subtle.importKey('pkcs8',ozel,EGRI,false,['deriveBits']);
  const gecici=await crypto.subtle.importKey('raw',unb64(kutu.gecici),EGRI,false,[]);
  const ortak=await crypto.subtle.deriveBits({name:'ECDH',public:gecici},benim,256);
  const ham=await crypto.subtle.importKey('raw',ortak,'HKDF',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:unb64(kutu.gecici),info:metin.encode('pdfatolyesi-icerik-v1')},ham,{name:'AES-GCM',length:256},false,['decrypt']);
  const acik=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(kutu.iv)},k,unb64(kutu.veri));
  if(kutu.z!=='gzip') return new TextDecoder().decode(acik);
  return new Response(new Blob([acik]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
function ac(sayfa,ozel){
  const sakla=()=>yaz(OTURUM,{k:ozel,t:Date.now()});
  sakla();
  window.siteCikis=()=>{ yaz(OTURUM,null); window.siteCikis=null; location.reload(); };
  document.open(); document.write(sayfa); document.close();
  // uzun süre uzak kalınırsa yeniden giriş istenir
  let gitti=0;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){ gitti=Date.now(); if(window.siteCikis) sakla(); }
    else if(gitti&&Date.now()-gitti>BEKLE) window.siteCikis(); else gitti=0; });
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
  try{ ac(await icerik(ozel),b64(ozel)); }catch(err){ durum('Site açılamadı. Sayfayı yenileyip tekrar dene.'); $('gir').disabled=false; }
};
(async()=>{
  if(!window.crypto||!crypto.subtle||!window.DecompressionStream){ durum('Bu tarayıcı güvenli girişi desteklemiyor. iPhone’unu güncelleyip tekrar dene.'); return; }
  const o=oku(OTURUM);
  if(o&&Date.now()-o.t<BEKLE){ try{ ac(await icerik(unb64(o.k)),o.k); return; }catch(e){} }
  yaz(OTURUM,null); $('ana').hidden=false; say();
})();
})();
