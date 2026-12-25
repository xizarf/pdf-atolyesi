(()=>{
const $=id=>document.getElementById(id), TUR=1000000;
const durum=t=>{ $('durum').textContent=t; };
if(window.top!==window){ document.body.textContent='Bu sayfa başka bir sitenin içinde açılamaz.'; return; }
function kural(ad,s){
  if(adDuzelt(ad).length<3) return 'Kullanıcı adı en az 3 karakter olmalı.';
  if(s.length<14) return 'Şifre en az 14 karakter olmalı.';
  if(new Set(s.toLocaleLowerCase('tr-TR')).size<8) return 'Şifrede aynı karakterler çok tekrar ediyor.';
  if(adDuzelt(s).includes(adDuzelt(ad))) return 'Şifre kullanıcı adını içermemeli.';
  if(/123456|234567|abcdef|qwerty|asdfgh|password|parola|sifre|şifre/i.test(s)) return 'Şifrede kolay tahmin edilen bir dizi var.';
  return '';
}
// 32 harf ve rakam (karışanlar çıkarıldı): 20 karakter yaklaşık 100 bit
function oner(){
  const harf='abcdefghjkmnpqrstuvwxyz23456789', sinir=256-256%harf.length; let s='';
  while(s.length<20){ const b=crypto.getRandomValues(new Uint8Array(1))[0]; if(b<sinir) s+=harf[b%harf.length]; }
  return s.match(/.{5}/g).join('-');
}
// giriş ekranındaki "Şifremi unuttum" ve "Yeni hesap oluştur" doğrudan formu açar
const yeni=$('yeni'), ac=()=>{ if(yeni&&location.hash==='#yeni'){ yeni.open=true; $('secim').hidden=true; } };
ac(); addEventListener('hashchange',ac);
$('goster').onchange=()=>{ for(const i of ['s1','s2']) $(i).type=$('goster').checked?'text':'password'; };
$('oner').onclick=()=>{ const s=oner(); $('s1').value=$('s2').value=s; $('kaydettim').checked=false; $('goster').checked=true; $('goster').onchange(); durum('Şifre hazır. Şimdi Parolalar uygulamasına veya kâğıda kaydet.'); };
$('form').onsubmit=async e=>{
  e.preventDefault();
  const ad=$('ad').value, s=$('s1').value, sorun=kural(ad,s)||(s!==$('s2').value?'İki şifre aynı değil.':'')||(!$('kaydettim').checked?'Önce şifreni Parolalar uygulamasına veya kâğıda kaydet, sonra “Şifremi kaydettim”i işaretle.':'');
  if(sorun){ durum(sorun); return; }
  $('yap').disabled=true; durum('Hesap hazırlanıyor, birkaç saniye sürebilir…');
  try{
    const cift=await crypto.subtle.generateKey(EGRI,true,['deriveBits']);
    const ozel=await crypto.subtle.exportKey('pkcs8',cift.privateKey), acik=new Uint8Array(await crypto.subtle.exportKey('raw',cift.publicKey));
    const tuz=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
    const k=await sifreAnahtari(ad,s,tuz,TUR,'encrypt');
    const sakli=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:acik},k,ozel);
    const kilit={v:1,tur:TUR,tuz:b64(tuz),iv:b64(iv),ozel:b64(sakli),acik:b64(acik)};
    await ozelAnahtar(kilit,ad,s); // kendi kendini dener
    $('kod').value='PDFA-KILIT:'+btoa(JSON.stringify(kilit));
    $('sonuc').hidden=false; durum('Hesap kodu hazır. Kopyalayıp sohbete yapıştır.'); $('sonuc').scrollIntoView({behavior:'smooth'});
  }catch(err){ durum('Hesap oluşturulamadı. Tarayıcını güncelleyip tekrar dene.'); }
  $('yap').disabled=false;
};
$('kopya').onclick=async()=>{ try{ await navigator.clipboard.writeText($('kod').value); durum('Kod kopyalandı.'); }catch(e){ $('kod').select(); durum('Kodu seçtim, elle kopyala.'); } };
})();
