(function(){
const $=id=>document.getElementById(id);
let client=null, session=null;
const url=window.DRAMAPLAY_SUPABASE_URL, key=window.DRAMAPLAY_SUPABASE_ANON_KEY;
function msg(id,text){$(id).textContent=text}
function connected(){return !!url && url.startsWith("https://") && !!key && key.length>20}
function esc(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setSession(s){session=s;const signed=!!s;
$("authButtons").innerHTML=signed?'<span class="pill">Conectado</span>':'<button class="secondary" id="openAuth">Ingresar</button>';
if(!signed){$("openAuth")?.addEventListener("click",()=> $("authModal").classList.remove("hidden"))}
$("logout").disabled=!signed;$("creatorApply").disabled=!signed;
$("userRole").textContent=signed?"Usuario registrado":"Sin iniciar sesión";
$("accountInfo").textContent=signed?(s.user.email||"Sesión iniciada"):"Ingresá o creá una cuenta gratuita para proponer contenido.";
}
async function loadSeries(){
if(!connected()){ $("catalogState").textContent="Sin conectar";$("seriesGrid").innerHTML='<div class="panel muted">Falta configurar Supabase.</div>';return}
const {data,error}=await client.from("series").select("id,title,synopsis,genre,language,created_at").eq("status","approved").order("created_at",{ascending:false});
if(error){$("catalogState").textContent="Error de lectura";$("seriesGrid").innerHTML='<div class="panel muted">No se pudo cargar el catálogo. Revisá la conexión y las políticas de la base de datos.</div>';return}
$("catalogState").textContent=data.length+" series aprobadas";
$("seriesGrid").innerHTML=data.length?data.map(x=>`<article class="card"><div class="poster">${esc(x.title)}</div><div class="cardbody"><b>${esc(x.genre)}</b><div class="tag">${esc(x.language.toUpperCase())}</div><p class="muted">${esc(x.synopsis||"Sinopsis próximamente.")}</p></div></article>`).join(""):'<div class="panel muted">Todavía no hay series aprobadas. ¡Pronto habrá historias nuevas!</div>';
}
async function refresh(){if(!connected())return;const {data}=await client.auth.getSession();setSession(data.session);await loadSeries()}
function init(){
$("openAuth").addEventListener("click",()=>$("authModal").classList.remove("hidden"));
$("closeAuth").addEventListener("click",()=>$("authModal").classList.add("hidden"));
if(!connected()){msg("globalMsg","Falta configurar config.js con Project URL y publishable key. No uses service_role.");loadSeries();return}
client=window.supabase.createClient(url,key);msg("globalMsg","Conectado a Supabase. Catálogo y autenticación disponibles.");
client.auth.onAuthStateChange((_event,s)=>{setSession(s)});
refresh();
$("loginBtn").addEventListener("click",async e=>{e.preventDefault();msg("authMsg","Ingresando…");const {error}=await client.auth.signInWithPassword({email:$("email").value,password:$("password").value});msg("authMsg",error?error.message:"Sesión iniciada.");if(!error)$("authModal").classList.add("hidden")});
$("signupBtn").addEventListener("click",async()=>{msg("authMsg","Creando cuenta…");const {data,error}=await client.auth.signUp({email:$("email").value,password:$("password").value,options:{data:{display_name:$("displayName").value.trim()}}});msg("authMsg",error?error.message:(data.session?"Cuenta creada y sesión iniciada.":"Cuenta creada. Revisá tu correo para confirmar el registro."));if(data.session)$("authModal").classList.add("hidden")});
$("logout").addEventListener("click",async()=>{const {error}=await client.auth.signOut();msg("accountMsg",error?error.message:"Sesión cerrada.")});
$("seriesForm").addEventListener("submit",async e=>{e.preventDefault();if(!session){msg("seriesMsg","Primero iniciá sesión.");$("authModal").classList.remove("hidden");return}
if(!$("rights").checked){msg("seriesMsg","Debés confirmar que tenés los derechos.");return}
msg("seriesMsg","Enviando propuesta…");
const row={creator_id:session.user.id,title:$("seriesTitle").value.trim(),genre:$("genre").value,language:$("seriesLang").value,synopsis:$("synopsis").value.trim(),rights_confirmed:true,status:"pending"};
const {error}=await client.from("series").insert(row);
msg("seriesMsg",error?("No se pudo enviar: "+error.message):"Propuesta enviada. Quedará pendiente de revisión antes de aparecer en el catálogo.");
if(!error)e.target.reset();
});
$("creatorApply").addEventListener("click",async()=>{const channel=prompt("Nombre de tu canal o perfil de creador:");if(!channel)return;const {error}=await client.from("creator_applications").insert({user_id:session.user.id,channel_name:channel.trim()});msg("accountMsg",error?("No se pudo enviar: "+error.message):"Solicitud de creador enviada para revisión.")});
}
document.addEventListener("DOMContentLoaded",init);
})();
