// Kur sayfası ve giriş kapısının ortak şifreleme işlevleri
const metin=new TextEncoder();
const b64=u=>{ u=new Uint8Array(u); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode(...u.subarray(i,i+32768)); return btoa(s); };
const unb64=t=>{ const s=atob(t), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; };
const adDuzelt=a=>a.normalize('NFKC').trim().toLocaleLowerCase('tr-TR');
const EGRI={name:'ECDH',namedCurve:'P-256'};
// kullanıcı adı ve şifreden anahtar: PBKDF2-SHA256, çok turlu (deneme yanılmayı yavaşlatır)
async function sifreAnahtari(ad,sifre,tuz,tur,is){
  const ham=await crypto.subtle.importKey('raw',metin.encode(adDuzelt(ad)+'\u0000'+sifre.normalize('NFKC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:tuz,iterations:tur},ham,{name:'AES-GCM',length:256},false,[is]);
}
// özel anahtarı ad ve şifreyle açar; yanlışsa hata verir
async function ozelAnahtar(kilit,ad,sifre){
  const k=await sifreAnahtari(ad,sifre,unb64(kilit.tuz),kilit.tur,'decrypt');
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(kilit.iv),additionalData:unb64(kilit.acik)},k,unb64(kilit.ozel)));
}
