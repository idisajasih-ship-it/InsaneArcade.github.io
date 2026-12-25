// InsaneArcade: pemain aktif, suka/tidak suka, dan layar penuh.
// Data bersama disimpan di Supabase (jalankan supabase.sql satu kali).
(()=>{
const SB='https://qiarrjkvdpkdjvdeoyyc.supabase.co/rest/v1/rpc/',KEY='sb_publishable_Kb4liuBfyYcKoY4MILYCOw_Os22uFmw';
const game=document.currentScript.dataset.game||'beranda';
const baca=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const tulis=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let id=baca('ia-id');
if(!id){id=Date.now().toString(36)+Math.random().toString(36).slice(2,12);tulis('ia-id',id)}
let suara=+baca('ia-suara-'+game)||0,data=null;
async function rpc(f,d){
  const r=await fetch(SB+f,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(d)});
  if(!r.ok)throw r.status+' '+(await r.text()).slice(0,200);return r.json();
}
async function sync(){
  if(document.hidden)return;
  try{data=await rpc('ia_sync',{p_id:id,p_game:game})}catch(e){data=null}
  gambar();
}
const info=g=>(data&&data.game&&data.game[g])||{aktif:0,suka:0,tidak:0};
let gambar;

if(game==='beranda'){
  const css=document.createElement('style');
  css.textContent='#ia-total{position:relative;margin:0 auto 22px;color:var(--cyan);font-weight:600}.ia-stat{font-size:.9rem;font-weight:600}';
  document.head.appendChild(css);
  const total=document.createElement('p');total.id='ia-total';
  document.getElementById('acak').before(total);
  const grid=document.getElementById('grid');
  gambar=()=>{
    total.textContent=data?'🟢 '+data.total+' pemain aktif':'Pemain aktif belum tersedia';
    grid.querySelectorAll('article').forEach(a=>{
      const g=a.querySelector('.play').getAttribute('href').split('/')[0];
      let s=a.querySelector('.ia-stat');
      if(!s){s=document.createElement('span');s.className='ia-stat';a.querySelector('.genre').after(s)}
      const i=info(g);
      s.textContent=data?'🟢 '+i.aktif+' aktif   👍 '+i.suka+'   👎 '+i.tidak:'';
    });
  };
  new MutationObserver(gambar).observe(grid,{childList:true});
}else{
  const host=document.createElement('div');
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  .box{position:fixed;left:env(safe-area-inset-left,0px);top:50%;transform:translateY(-50%);z-index:2147483000;display:flex;align-items:center;gap:6px;font:600 14px/1.2 system-ui,sans-serif;color:#fff}
  button{font:inherit;color:#fff;background:#14092ee6;border:2px solid #38e8ff;border-radius:10px;min-height:40px;min-width:40px;padding:6px 10px;cursor:pointer}
  #buka{border-radius:0 10px 10px 0;border-left:0;min-width:30px;padding:6px 6px;opacity:.75}
  #panel{display:flex;flex-direction:column;gap:6px;background:#14092ef2;border:2px solid #4a2d85;border-radius:14px;padding:8px}
  [hidden]{display:none!important}
  button[aria-pressed=true]{background:#38e8ff;color:#14092e}
  button:focus-visible{outline:3px solid #ffd23f}
  #aktif,#pesan{text-align:center;max-width:170px}
  </style>
  <div class="box"><button id="buka" aria-label="Menu InsaneArcade" aria-expanded="false">▶</button>
  <div id="panel" hidden><div id="aktif"></div><button id="penuh">⛶ Layar penuh</button><button id="suka"></button><button id="tidak"></button><div id="pesan" role="status" hidden></div></div></div>`;
  document.body.appendChild(host);
  // supaya klik di menu ini tidak ikut menggerakkan game
  ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','keydown','keyup'].forEach(t=>host.addEventListener(t,e=>e.stopPropagation()));
  const $=i=>root.getElementById(i);
  const pesan=t=>{$('pesan').textContent=t;$('pesan').hidden=!t};
  gambar=()=>{
    const i=info(game);
    $('aktif').textContent=data?'🟢 '+i.aktif+' sedang main':'Pemain aktif belum tersedia';
    $('suka').textContent='👍 Suka'+(data?' '+i.suka:'');
    $('tidak').textContent='👎 Tidak suka'+(data?' '+i.tidak:'');
    $('suka').setAttribute('aria-pressed',suara===1);
    $('tidak').setAttribute('aria-pressed',suara===-1);
  };
  $('buka').onclick=()=>{
    const tutup=$('panel').hidden;
    $('panel').hidden=!tutup;$('buka').textContent=tutup?'◀':'▶';$('buka').setAttribute('aria-expanded',tutup);
    pesan('');$('buka').blur();
  };
  async function pilih(v){
    suara=suara===v?0:v;tulis('ia-suara-'+game,suara);gambar();
    try{data=await rpc('ia_vote',{p_id:id,p_game:game,p_v:suara});pesan('')}
    catch(e){pesan('Pilihan baru tersimpan di perangkat ini.')}
    gambar();
  }
  $('suka').onclick=()=>{pilih(1);$('suka').blur()};
  $('tidak').onclick=()=>{pilih(-1);$('tidak').blur()};
  const d=document,el=d.documentElement;
  const penuh=()=>d.fullscreenElement||d.webkitFullscreenElement;
  $('penuh').onclick=()=>{
    $('penuh').blur();
    const f=penuh()?(d.exitFullscreen||d.webkitExitFullscreen):(el.requestFullscreen||el.webkitRequestFullscreen);
    if(!f){pesan('Browser ini tidak mendukung layar penuh.');return}
    Promise.resolve(f.call(penuh()?d:el)).catch(()=>pesan('Layar penuh ditolak browser.'));
  };
  ['fullscreenchange','webkitfullscreenchange'].forEach(t=>d.addEventListener(t,()=>$('penuh').textContent=penuh()?'⛶ Keluar layar penuh':'⛶ Layar penuh'));
  if(game==='varchess'){
    const form=document.createElement('div');
    form.innerHTML=`<button id="adm">🛡️ Admin</button><div id="af" hidden><input id="an" placeholder="Nama admin" autocomplete="username"><input id="as" type="password" placeholder="Kata sandi" autocomplete="current-password"><input id="ap" placeholder="Nama pemain"><button id="ban">Ban</button><button id="unban">Buka ban</button></div>`;
    $('panel').appendChild(form);
    const gaya=document.createElement('style');
    gaya.textContent='#panel{max-height:92vh;overflow:auto}#panel div>button{width:100%}#af{display:flex;flex-direction:column;gap:6px;margin-top:6px}input{font:inherit;width:170px;padding:8px;border-radius:8px;border:1px solid #4a2d85;background:#fff;color:#14092e}';
    root.appendChild(gaya);
    $('adm').onclick=()=>$('af').hidden=!$('af').hidden;
    const blok=document.createElement('div');
    blok.style.cssText='position:fixed;inset:0;z-index:2147482000;background:#14092e;color:#fff;display:none;align-items:center;justify-content:center;text-align:center;padding:24px;font:600 20px system-ui';
    blok.textContent='Akun kamu diban dari VARCHESS. Hubungi admin.';
    document.body.appendChild(blok);
    const cek=async()=>{
      try{
        const daftar=await rpc('ia_ban_daftar',{}),kena=n=>daftar.includes(String(n||'').trim().toLowerCase());
        blok.style.display=kena(JSON.parse(baca('vc')||'{}').user)?'flex':'none';
        // sembunyikan pemain yang diban dari papan peringkat
        if(Array.isArray(ON)){ON=ON.filter(x=>!kena(x[0]));ranks()}
      }catch(e){}
    };
    const atur=async ban=>{
      pesan('Memproses…');
      try{pesan(await rpc('ia_ban_atur',{p_admin:$('an').value,p_sandi:$('as').value,p_nama:$('ap').value,p_ban:ban}));cek()}
      catch(e){pesan('Gagal: '+e)}
    };
    $('ban').onclick=()=>atur(true);$('unban').onclick=()=>atur(false);
    cek();setInterval(cek,15000);
  }
}
gambar();sync();setInterval(sync,30000);
document.addEventListener('visibilitychange',sync);
})();
