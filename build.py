from PIL import Image, ImageDraw, ImageFont
import subprocess, shutil, os
os.makedirs('site',exist_ok=True)
# Alan adı değişirse yalnızca bu satır güncellenir.
SITE='https://xizarf.github.io/pdf-atolyesi/'
BASE='/'+SITE.split('/',3)[3]
ABOUT='Ders sayfalarını PDF’e çevir, yanlışlarını tekrar et, haftalık programını ve sınava hazırlığını takip et. Dosyaların cihazında işlenir.'
s=open('foy/index.html').read()
def rep(a,n):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,n)
rep('<title>PDF Atölyesi</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n','')
# Claude dışında kaydetme: dosya hazır olunca kullanıcı dokunuşuyla paylaşılır veya indirilir.
rep("const dl = window.claude ? window.claude.use('downloads') : Promise.resolve(null);","const dl = Promise.resolve({save:saveFile});")
rep('<div id="editor" hidden>','''<div id="saver" hidden role="dialog" aria-modal="true" aria-labelledby="sname"><div class="glass">
<p id="sname"></p><button id="sgo" class="main">Kaydet</button><button id="sno">Kapat</button></div></div>
<div id="editor" hidden>''')
rep('</style>','''#saver{position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.4);padding:16px 12px calc(16px + env(safe-area-inset-bottom,0px))}
#saver>div{width:100%;max-width:480px;border-radius:34px;padding:18px 14px 8px;text-align:center;background:var(--solid)}
#sname{font-weight:600;overflow-wrap:anywhere;margin:0 0 14px}#sno{width:100%;padding:14px}
</style>''')
rep('// Beyaz sayfayı bulur.','''function saveFile({filename,data}){
  return new Promise((ok,no)=>{
    const types={pdf:'application/pdf',zip:'application/zip',json:'application/json',png:'image/png'};
    const file=new File([data],filename,{type:types[filename.split('.').pop()]});
    const share=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const el=id=>document.getElementById(id);
    el('sname').textContent=filename+' hazır'; el('saver').hidden=false;
    const done=()=>{ el('saver').hidden=true; };
    const download=()=>{ const url=URL.createObjectURL(file), a=document.createElement('a'); a.href=url; a.download=filename;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000); done(); ok({status:'saved'}); };
    el('sgo').onclick=async()=>{
      if(share&&navigator.canShare&&navigator.canShare({files:[file]})){
        try{ await navigator.share({files:[file]}); done(); ok({status:'saved'}); }
        catch(e){ if(e.name!=='AbortError') download(); } // paylaşım iptalinde pencere açık kalır
      } else download();
    };
    el('sno').onclick=()=>{ done(); no({code:'declined'}); };
  });
}

// Beyaz sayfayı bulur.''')
head='''<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>PDF Atölyesi</title>
<meta name="description" content="@ABOUT@">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src blob: data:; connect-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="@SITE@">
<meta property="og:type" content="website">
<meta property="og:locale" content="tr_TR">
<meta property="og:site_name" content="PDF Atölyesi">
<meta property="og:title" content="PDF Atölyesi: sayfa tara, yanlışlarını tekrar et">
<meta property="og:description" content="@ABOUT@">
<meta property="og:url" content="@SITE@">
<meta property="og:image" content="@SITE@og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="apple-mobile-web-app-title" content="PDF Atölyesi">
<link rel="apple-touch-icon" href="icon.png">
<link rel="icon" href="icon.png">
<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
</head>
<body>
<noscript><p style="padding:24px;font:17px system-ui">PDF Atölyesi’nin çalışması için tarayıcında JavaScript açık olmalı.</p></noscript>
'''
head=head.replace('@ABOUT@',ABOUT).replace('@SITE@',SITE)
open('site/index.html','w').write(head+s+'\n</body>\n</html>\n')
# simge: siyah zemin, beyaz belge. "maskable" olan kenar kırpılmasına karşı içeriği küçültür.
def icon(size,scale=1.0):
    im=Image.new('RGB',(512,512),'black'); d=ImageDraw.Draw(im)
    P=lambda x,y:(256+(x-256)*scale,256+(y-256)*scale)
    d.polygon([P(*p) for p in ((144,96),(296,96),(368,168),(368,416),(144,416))],fill='white'); d.polygon([P(*p) for p in ((296,96),(296,168),(368,168))],fill=(150,150,150))
    for y,w in ((232,160),(280,160),(328,104)): d.rounded_rectangle((*P(176,y),*P(176+w,y+20)),10*scale,fill='black')
    return im.resize((size,size),Image.LANCZOS)
icon(180).save('site/icon.png'); icon(192).save('site/icon-192.png'); icon(512).save('site/icon-512.png'); icon(512,.82).save('site/icon-maskable.png')
shutil.copyfile('assets/og.png','site/og.png')
# PDF görüntüleyici: yalnızca PDF üzerine yazarken indirilir
for f in os.listdir('vendor'): shutil.copyfile('vendor/'+f,'site/'+f)
# olmayan bir adrese gidilirse
open('site/404.html','w').write("""<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Sayfa bulunamadı · PDF Atölyesi</title><meta name="robots" content="noindex">
<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;box-sizing:border-box;font:18px/1.5 -apple-system,BlinkMacSystemFont,Inter,system-ui,sans-serif;background:#fff;color:#000;text-align:center}h1{font-size:clamp(40px,12vw,76px);line-height:1;letter-spacing:-.04em;margin:0 0 16px}a{display:inline-block;margin-top:12px;padding:15px 28px;border-radius:99px;background:#000;color:#fff;font-weight:600;text-decoration:none}@media (prefers-color-scheme:dark){body{background:#000;color:#fff}a{background:#fff;color:#000}}</style></head>
<body><main><h1>Bu sayfa yok.</h1><p>Adres yanlış yazılmış veya sayfa kaldırılmış olabilir.</p><a href="%s">Ana sayfaya dön</a></main></body></html>
""" % BASE)

# ---- Güvenlik ve giriş kilidi ----
import re, base64, hashlib
def parmak_izi(kod): return "'sha256-"+base64.b64encode(hashlib.sha256(kod.encode()).digest()).decode()+"'"
def betikler(html): return re.findall(r'<script>(.*?)</script>',html,re.S)
# tarayıcı yalnızca parmak izi burada yazılı betikleri çalıştırır; dışarıya bağlantı kuramaz
def kural(kodlar):
    return ("default-src 'none'; script-src 'self' "+' '.join(parmak_izi(k) for k in kodlar)+"; style-src 'unsafe-inline'; img-src 'self' data: blob:; media-src blob: data:; "
            "connect-src 'self' blob: data:; worker-src 'self' blob:; manifest-src 'self'; font-src 'self' data:; frame-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'")
def kural_koy(html,kodlar):
    yeni,n=re.subn(r'(<meta http-equiv="Content-Security-Policy" content=")[^"]*(">)',lambda m:m.group(1)+kural(kodlar)+m.group(2),html)
    assert n==1; return yeni
def kilit_sayfasi(baslik,govde,kod,ek=''):
    stil=open('kilit/stil.css').read()
    return ('<!doctype html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
      '<meta http-equiv="Content-Security-Policy" content="">\n<meta name="referrer" content="no-referrer">\n<meta name="robots" content="noindex,nofollow">\n'
      '<title>'+baslik+'</title>\n<link rel="apple-touch-icon" href="icon.png">\n<link rel="icon" href="icon.png">\n<link rel="manifest" href="manifest.webmanifest">\n'
      '<meta name="apple-mobile-web-app-title" content="PDF Atölyesi">\n<style>'+stil+'</style>\n</head>\n<body>\n'+govde+ek+'<script>'+kod+'</script>\n</body>\n</html>\n')
ortak=open('kilit/ortak.js').read()
# kilit kurma sayfası
kur_kod=ortak+open('kilit/kur.js').read()
kur_govde=open('kilit/kur.body').read()
if os.path.exists(os.environ.get('KILIT','kilit.txt')):
    # kilit kuruluyken bu sayfaya gelen çoğunlukla giriş arıyordur: form kapalı durur
    bas,son=kur_govde.index('<h1>'),kur_govde.index('<form ')
    kur_govde=(kur_govde[:bas]+open('kilit/kurulu.body').read()+kur_govde[son:]).replace('<p id="durum" role="status"></p>','<p id="durum" role="status"></p>\n</details>')
open('site/kur.html','w').write(kural_koy(kilit_sayfasi('Kilit kurma · PDF Atölyesi',kur_govde,kur_kod),[kur_kod]))

# Çevrimdışı kullanım (yalnızca bağımsız sitede)
import json, hashlib
page=open('site/index.html').read()
page=page.replace('<link rel="icon" href="icon.png">','<link rel="icon" href="icon.png">\n<link rel="manifest" href="manifest.webmanifest">')
reg="""<script>if('serviceWorker' in navigator) addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));</script>"""
KILIT=os.environ.get('KILIT','kilit.txt')
if not os.path.exists(KILIT):
    page=page.replace('\n</body>\n</html>\n',reg+'\n</body>\n</html>\n')
    page=kural_koy(page,betikler(page))
else:
    # kilitli yayın: uygulamanın tamamı şifrelenir, yalnızca giriş kapısı açık kalır
    import json
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives import hashes, serialization
    ham=open(KILIT).read().strip(); assert ham.startswith('PDFA-KILIT:'),'kilit kodu tanınmadı'
    kilit=json.loads(base64.b64decode(ham.split(':',1)[1]))
    assert kilit['v']==1 and kilit['tur']>=600000,'kilit kodu zayıf veya eski'
    uygulama_kodlari=betikler(page)
    # kural giriş kapısında kalır; açılan sayfada ikinci kez yazılmaz
    ic,adet=re.subn(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?','',page); assert adet==1
    acik=ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),base64.b64decode(kilit['acik']))
    gecici=ec.generate_private_key(ec.SECP256R1())
    gecici_acik=gecici.public_key().public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint)
    anahtar=HKDF(algorithm=hashes.SHA256(),length=32,salt=gecici_acik,info=b'pdfatolyesi-icerik-v1').derive(gecici.exchange(ec.ECDH(),acik))
    iv=os.urandom(12); b=lambda x:base64.b64encode(x).decode()
    import gzip
    # şifreli veri sıkışmaz: önce sıkıştırılır, sonra şifrelenir (indirme yaklaşık 3 kat küçülür)
    kutu={'kilit':kilit,'gecici':b(gecici_acik),'iv':b(iv),'z':'gzip','veri':b(AESGCM(anahtar).encrypt(iv,gzip.compress(ic.encode(),9,mtime=0),None))}
    kapi_kod='(()=>{\n'+ortak+open('kilit/kapi.js').read()+'\n})();' # kapının adları uygulamayla çakışmasın
    page=kilit_sayfasi('PDF Atölyesi',open('kilit/kapi.body').read(),kapi_kod,'<script type="application/json" id="kutu">'+json.dumps(kutu)+'</script>\n')
    page=kural_koy(page,[kapi_kod]+uygulama_kodlari)
open('site/index.html','w').write(page)
json.dump({"name":"PDF Atölyesi","short_name":"PDF Atölyesi","description":ABOUT,"lang":"tr","categories":["education","productivity"],"start_url":"./","scope":"./","display":"standalone","background_color":"#000000","theme_color":"#000000","icons":[{"src":"icon.png","sizes":"180x180","type":"image/png"},{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open('site/manifest.webmanifest','w'),ensure_ascii=False)
ver=hashlib.sha256(page.encode()).hexdigest()[:10]
open('site/sw.js','w').write("""// Önce internetten dener, bağlantı yoksa saklanan kopyayı verir.
const CACHE='pdf-atolyesi-%s', FILES=['./','index.html','icon.png','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('pdf-atolyesi-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin) return;
  e.respondWith(fetch(u.href,{cache:'no-cache'}).then(r=>{ if(r.ok){ const copy=r.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy)); } return r; })
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error())))); });
""" % ver)
