import {API_BASE_URL} from './config.js';
import {parseApiError} from './services/apiClient.js';
import {getStoredToken,getStoredUser,clearSession,fetchMe,register,login,logout} from './services/authService.js';
import {fetchMedia,fetchUserMedia,attachUserMedia,detachUserMedia,updateCollectionStatus,createCreatorMedia,updateCreatorMedia,deleteCreatorMedia} from './services/mediaService.js';

const statuses = {PLANNED:'Direncanakan',IN_PROGRESS:'Sedang berlangsung',COMPLETED:'Selesai'};
const types = ['Movie','Series','Anime','Documentary','Music','Short'];
const app = document.getElementById('app');
// A missing upload falls back to local demo artwork, or the readable title card.
app.addEventListener('error', event => {
    const img=event.target;
    if (!(img instanceof HTMLImageElement) || !img.matches('.cover img')) return;
    const fallback=img.dataset.fallback;
    if (fallback && img.src!==fallback) { img.src=fallback; return; }
    img.remove();
}, true);
const state = {user:getStoredUser(),token:getStoredToken(),view:'home',media:[],collection:[],filtered:[],filter:'',busy:false,notice:null,errors:{},editing:null,preview:null,form:{title:'',type:'Movie',genre:'',thumbnailFile:null},auth:{name:'',email:'',password:'',password_confirmation:''}};
const e = x => String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = x => {try {const u=new URL(x,location.origin);return ['http:','https:','blob:'].includes(u.protocol)?e(u.href):'';}catch{return ''}};
const route = () => {const v=location.hash.replace(/^#\/?/,'');return ['home','login','register','collection','studio'].includes(v)?v:'home'};
function message(type,text){state.notice={type,text};}
function resetSession(){clearSession();state.user=null;state.token=null;state.collection=[];state.filtered=[];state.filter='';resetStudio();}
function resetStudio(){if(state.preview)URL.revokeObjectURL(state.preview);state.preview=null;state.editing=null;state.form={title:'',type:'Movie',genre:'',thumbnailFile:null};}
function guard(view){
    if(view==='studio'&&state.user?.role!=='creator'){message('error','Creator Studio hanya untuk akun creator.');return 'login';}
    if(view==='collection'&&!state.user){message('error','Silakan login untuk membuka koleksi pribadi.');return 'login';}
    return view;
}
function navigate(view){state.view=guard(view);state.errors={};const hash='#/'+(state.view==='home'?'':state.view);if(location.hash!==hash)history.replaceState(null,'',hash);render();}
function unauthorized(){resetSession();message('error','HTTP 401 — Sesi berakhir. Silakan login kembali.');navigate('login');}
async function run(work){if(state.busy)return;state.busy=true;state.errors={};render();try{await work();}catch(err){const parsed=parseApiError(err);if(parsed.status===401&&state.user)unauthorized();else{state.errors=parsed.errors;message('error',parsed.message);}}finally{state.busy=false;render();}}
async function refreshMedia(){state.media=await fetchMedia();}
async function refreshCollection(){
    if(!state.user){state.collection=[];state.filtered=[];return;}
    // Koleksi lengkap terpisah untuk tombol simpan katalog; tampilan filter selalu berasal dari API.
    state.collection=await fetchUserMedia(state.user.id);
    state.filtered=state.filter?await fetchUserMedia(state.user.id,state.filter):state.collection;
}
function member(id){return state.collection.some(x=>Number(x.id)===Number(id));}
const disabled=()=>state.busy?'disabled':'';
const err=key=>(state.errors[key]||[]).map(x=>'<small class="field-error">'+e(x)+'</small>').join('');
function nav(label,view){return '<button data-nav="'+view+'" class="nav-item '+(state.view===view?'active':'')+'">'+label+'</button>'}
function logo(){return '<a class="brand" href="#/" data-nav="home"><span class="brand-mark">▶</span><span>flip<span class="accent">play</span></span></a>'}
// Local artwork only decorates the six seeded demo titles. Uploaded API images take priority.
const demoArtwork = Object.freeze({
    'Horizon Senja':'horizon-senja.webp',
    'Orbit Terakhir':'orbit-terakhir.webp',
    'Catatan Hujan':'catatan-hujan.webp',
    'Peta Bintang':'peta-bintang.webp',
    'Jejak Samudra':'jejak-samudra.webp',
    'Ruang Tengah Malam':'ruang-tengah-malam.webp'
});
const artworkUrl = item => Object.hasOwn(demoArtwork,item.title) ? new URL('./art/'+demoArtwork[item.title],import.meta.url).href : '';
function cover(item){
    const fallback=artworkUrl(item);
    const src=item.thumbnail_url?safeUrl(item.thumbnail_url):e(fallback);
    const colors=['poster-a','poster-b','poster-c','poster-d'];
    return '<div class="cover '+colors[Math.abs(Number(item.id)||0)%4]+'"><div class="poster-title"><span>'+e(item.genre)+'</span><strong>'+e(item.title)+'</strong></div>'+(src?'<img src="'+src+'" data-fallback="'+e(fallback)+'" alt="'+e(item.title)+'" loading="lazy">':'')+'<span class="type-tag">'+e(item.type)+'</span></div>';
}
function card(item,collection=false){
    const saved=member(item.id);
    return '<article class="media-card">'+cover(item)+'<div class="card-body"><div class="card-title"><h3>'+e(item.title)+'</h3><span>'+e(item.genre)+'</span></div>'+
        (collection?'<span class="status-badge '+e(item.status)+'"><i></i>'+e(statuses[item.status]||item.status)+'</span><label class="status-label">Ubah status<select data-status="'+Number(item.id)+'" '+disabled()+'>'+Object.entries(statuses).map(([k,v])=>'<option value="'+k+'" '+(item.status===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>':'')+
        '<div class="card-actions">'+(state.user?'<button class="button '+(saved?'secondary':'primary')+'" data-collection="'+Number(item.id)+'" '+disabled()+'>'+(saved?'− Hapus dari koleksi':'+ Simpan ke koleksi')+'</button>':'<button class="button secondary" data-nav="login">Login untuk menyimpan</button>')+(item.thumbnail_url?'<a class="icon-link" href="'+safeUrl(item.thumbnail_url)+'" target="_blank" rel="noopener noreferrer" aria-label="Buka file gambar">↗</a>':'')+'</div></div></article>';
}
function empty(text,action=''){return '<div class="empty"><div class="empty-icon">▤</div><h3>'+e(text)+'</h3>'+action+'</div>';}
function home(){
 return '<section class="intro"><div class="intro-content"><div class="section-kicker">Ruang ceritamu</div><h1>Setiap cerita,<br>punya waktunya<span class="accent">.</span></h1><p>Temukan media yang menarik, simpan hal yang ingin kamu nikmati, dan kembali kapan pun kamu siap.</p><button class="button primary" data-nav="'+(state.user?'collection':'register')+'">'+(state.user?'Buka koleksi saya':'Mulai koleksi saya')+' <span aria-hidden="true">→</span></button></div></section><div class="section-head"><div><h2>Jelajahi katalog</h2><p>Film, serial, anime, dan cerita pilihanmu.</p></div><button class="button secondary" data-action="refresh-media" '+disabled()+'>↻ Muat ulang</button></div>'+(state.media.length?'<div class="media-grid">'+state.media.map(x=>card(x)).join('')+'</div>':empty('Belum ada media di katalog',state.user?.role==='creator'?'<button class="button primary" data-nav="studio">Tambah konten</button>':''));
}
function collection(){
 const filters=[['','Semua'],...Object.entries(statuses)];
 return '<div class="page-heading"><div><div class="section-kicker">Personal Collection</div><h1>Koleksi saya<span class="accent">.</span></h1><p>Atur progres setiap media yang kamu simpan.</p></div><button class="button secondary" data-action="refresh-collection" '+disabled()+'>↻ Muat ulang</button></div><div class="filter-bar" role="group" aria-label="Filter status">'+filters.map(([k,v])=>'<button class="filter '+(state.filter===k?'selected':'')+'" data-filter="'+k+'" aria-pressed="'+(state.filter===k)+'" '+disabled()+'>'+(k?'<i class="dot '+k+'"></i>':'')+v+'</button>').join('')+'</div>'+(state.filtered.length?'<div class="media-grid">'+state.filtered.map(x=>card(x,true)).join('')+'</div>':empty(state.filter?'Tidak ada media dengan status ini':'Koleksi kamu masih kosong','<button class="button primary" '+(state.filter?'data-filter=""':'data-nav="home"')+' '+disabled()+'>'+(state.filter?'Lihat semua':'Jelajahi katalog')+'</button>'));
}
function authView(){
 const reg=state.view==='register';
 return '<section class="auth-layout"><div class="auth-aside"><div class="section-kicker">FlipPlay</div><h1>Semua cerita,<br>satu koleksi<span class="accent">.</span></h1><p>Masuk dan simpan progres tontonanmu.</p></div><form id="auth-form" class="panel auth-form"><h2>'+(reg?'Buat akun':'Selamat datang kembali')+'</h2><p>'+(reg?'Mulai koleksi pribadi kamu.':'Masuk menggunakan akun FlipPlay.')+'</p>'+(reg?'<label>Nama<input name="name" required value="'+e(state.auth.name)+'">'+err('name')+'</label>':'')+'<label>Email<input type="email" name="email" required value="'+e(state.auth.email)+'">'+err('email')+'</label><label>Password<input type="password" name="password" required value="'+e(state.auth.password)+'">'+err('password')+'</label>'+(reg?'<label>Konfirmasi password<input type="password" name="password_confirmation" required value="'+e(state.auth.password_confirmation)+'">'+err('password_confirmation')+'</label>':'')+'<button class="button primary" '+disabled()+'>'+(state.busy?'Memproses…':reg?'Daftar sekarang':'Masuk')+'</button><button type="button" class="text-button" data-nav="'+(reg?'login':'register')+'">'+(reg?'Sudah punya akun? Masuk':'Belum punya akun? Daftar')+'</button></form></section>';
}
function studio(){
 const f=state.form, preview=state.preview||state.editing?.thumbnail_url;
 return '<div class="page-heading"><div><div class="section-kicker">Creator Studio</div><h1>Ruang kreator<span class="accent">.</span></h1><p>Publikasikan dan kelola media di katalog.</p></div><button class="button secondary" data-action="refresh-media" '+disabled()+'>↻ Muat ulang</button></div><div class="studio-layout"><form id="studio-form" class="panel"><div class="section-head"><h2>'+(state.editing?'Edit konten':'Tambah konten')+'</h2>'+(state.editing?'<button type="button" data-action="cancel-edit" class="text-button">Batal</button>':'')+'</div><label>Judul<input name="title" required value="'+e(f.title)+'">'+err('title')+'</label><label>Tipe<select name="type">'+types.map(x=>'<option '+(x===f.type?'selected':'')+'>'+x+'</option>').join('')+'</select>'+err('type')+'</label><label>Genre<input name="genre" required value="'+e(f.genre)+'">'+err('genre')+'</label><label>Thumbnail <small>JPG, PNG, WEBP • maks. 2 MB</small><input type="file" name="thumbnail" accept="image/jpeg,image/png,image/webp">'+err('thumbnail')+'</label>'+(preview?'<img class="preview" src="'+safeUrl(preview)+'" alt="Preview thumbnail">':'')+(f.thumbnailFile?'<small>'+e(f.thumbnailFile.name)+'</small>':'')+'<button class="button primary" '+disabled()+'>'+(state.busy?'Menyimpan…':state.editing?'Simpan perubahan':'Publikasikan konten')+'</button></form><section class="panel studio-list"><h2>Konten katalog</h2>'+(state.media.length?state.media.map(x=>'<div class="studio-row">'+cover(x)+'<div><strong>'+e(x.title)+'</strong><small>'+e(x.type)+' · '+e(x.genre)+'</small></div><div class="studio-actions"><button class="button secondary" data-edit="'+Number(x.id)+'" '+disabled()+'>Edit</button><button class="button danger" data-delete="'+Number(x.id)+'" '+disabled()+'>Hapus</button></div></div>').join(''):empty('Belum ada konten'))+'</section></div>';
}
function render(){
 const v=state.view;
 app.innerHTML='<div class="shell"><aside class="sidebar">'+logo()+'<nav aria-label="Navigasi utama">'+nav('◈  Katalog','home')+(state.user?nav('▤  Koleksi saya','collection'):'')+(state.user?.role==='creator'?nav('✦ Creator Studio','studio'):'')+'</nav><div class="sidebar-bottom">'+(state.user?'<div class="profile"><div class="avatar">'+e(state.user.name?.charAt(0).toUpperCase())+'</div><div><strong>'+e(state.user.name)+'</strong><small>'+e(state.user.role)+'</small></div></div><button class="button secondary" data-action="logout" '+disabled()+'>Keluar</button>':'<button class="button secondary" data-nav="login">Masuk</button><button class="button primary" data-nav="register">Daftar</button>')+'</div></aside><div class="workspace"><header class="topbar"><span>'+({home:'Katalog',collection:'Koleksi saya',studio:'Creator Studio',login:'Masuk',register:'Daftar'}[v])+'</span><div class="top-right">'+(state.busy?'<span class="loading" role="status">◌ Memproses…</span>':'')+'<button data-action="protected" class="text-button" '+disabled()+'>Uji sesi</button></div></header><main>'+ (state.notice?'<div class="notice '+state.notice.type+'" role="status"><span>'+e(state.notice.text)+'</span><button class="text-button" data-action="dismiss" aria-label="Tutup pesan">×</button></div>':'')+(v==='collection'?collection():v==='studio'?studio():v==='login'||v==='register'?authView():home())+'</main><footer>FlipPlay <span>·</span> Personal Library</footer></div></div>';
}
app.addEventListener('click',async event=>{
 const b=event.target.closest('button,a[data-nav]');if(!b)return;
 if(state.busy && b.dataset.action!=='dismiss') {event.preventDefault();return;}
 if(b.dataset.nav!==undefined){event.preventDefault();if(state.busy)return;state.notice=null;navigate(b.dataset.nav);if(state.view==='collection')await run(refreshCollection);return;}
 if(b.dataset.filter!==undefined){if(state.busy)return;const next=b.dataset.filter;await run(async()=>{const rows=await fetchUserMedia(state.user.id,next);state.filter=next;state.filtered=rows;});return;}
 if(b.dataset.collection!==undefined){const id=Number(b.dataset.collection);await run(async()=>{if(member(id)){await detachUserMedia(state.user.id,id);message('success','Media dihapus dari koleksi.');}else{await attachUserMedia(state.user.id,id);message('success','Media disimpan dengan status awal PLANNED.');}await refreshCollection();});return;}
 if(b.dataset.edit!==undefined){const x=state.media.find(i=>Number(i.id)===Number(b.dataset.edit));if(x){resetStudio();state.editing=x;state.form={title:x.title,type:x.type,genre:x.genre,thumbnailFile:null};render();}return;}
 if(b.dataset.delete!==undefined){if(!confirm('Hapus konten ini dari katalog?'))return;await run(async()=>{await deleteCreatorMedia(Number(b.dataset.delete));resetStudio();await refreshMedia();await refreshCollection();message('success','Konten dihapus.');});return;}
 const action=b.dataset.action;
 if(action==='dismiss'){state.notice=null;render();}
 else if(action==='refresh-media')await run(refreshMedia);
 else if(action==='refresh-collection')await run(refreshCollection);
 else if(action==='cancel-edit'){resetStudio();render();}
 else if(action==='logout')await run(async()=>{try{await logout();}finally{resetSession();navigate('home');}message('success','Anda telah keluar.');});
 else if(action==='protected')await run(async()=>{const user=await fetchMe();message('success','HTTP 200 — Sesi valid untuk '+user.name);});
});
app.addEventListener('input',event=>{
 const target=event.target;if(target.form?.id==='auth-form')state.auth[target.name]=target.value;
 if(target.form?.id==='studio-form'&&target.name!=='thumbnail')state.form[target.name]=target.value;
});
app.addEventListener('change',async event=>{
 const t=event.target;
 if(t.dataset.status!==undefined){const id=Number(t.dataset.status),status=t.value;await run(async()=>{await updateCollectionStatus(state.user.id,id,status);await refreshCollection();message('success','Status koleksi diperbarui.');});}
 else if(t.form?.id==='studio-form'&&t.name==='thumbnail'){if(state.preview)URL.revokeObjectURL(state.preview);state.form.thumbnailFile=t.files[0]||null;state.preview=state.form.thumbnailFile?URL.createObjectURL(state.form.thumbnailFile):null;render();}
 else if(t.form?.id==='studio-form')state.form[t.name]=t.value;
});
app.addEventListener('submit',async event=>{
 event.preventDefault();const id=event.target.id, payload=Object.fromEntries(new FormData(event.target));
 if(id==='auth-form'){const reg=state.view==='register';await run(async()=>{const result=await (reg?register(payload):login(payload));state.user=result.user;state.token=result.token.access_token;state.auth={name:'',email:'',password:'',password_confirmation:''};state.filter='';await refreshCollection();await refreshMedia();message('success','Selamat datang, '+state.user.name);navigate(state.user.role==='creator'?'studio':'home');});}
 if(id==='studio-form'){const data={title:payload.title,type:payload.type,genre:payload.genre,thumbnailFile:state.form.thumbnailFile};await run(async()=>{if(state.editing)await updateCreatorMedia(state.editing.id,data);else await createCreatorMedia(data);resetStudio();await refreshMedia();await refreshCollection();message('success','Konten berhasil disimpan.');});}
});
window.addEventListener('hashchange',()=>{navigate(route());if(state.view==='collection'&&!state.busy)run(refreshCollection);});
async function init(){if(!state.token)resetSession();state.view=guard(route());render();await run(async()=>{if(state.token){try{state.user=await fetchMe();}catch(err){if(parseApiError(err).status===401)unauthorized();else throw err;}}state.view=guard(route());navigate(state.view);await refreshMedia();await refreshCollection();});}
init();
