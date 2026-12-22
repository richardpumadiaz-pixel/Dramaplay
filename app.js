(function () {
  const $ = (id) => document.getElementById(id);
  let client = null;
  let session = null;

  const url = window.DRAMAPLAY_SUPABASE_URL;
  const key = window.DRAMAPLAY_SUPABASE_ANON_KEY;

  function msg(id, text) {
    const el = $(id);
    if (el) el.textContent = text || "";
  }

  function connected() {
    return !!url && url.startsWith("https://") && !!key && key.length > 20;
  }

  function esc(value) {
    return String(value || "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function setSession(nextSession) {
    session = nextSession || null;
    const signed = !!session;
    const authButtons = $("authButtons");

    if (authButtons) {
      authButtons.innerHTML = signed
        ? '<span class="pill">Conectado</span>'
        : '<button class="secondary" id="openAuth">Ingresar</button>';
      if (!signed) {
        $("openAuth")?.addEventListener("click", () => $("authModal")?.classList.remove("hidden"));
      }
    }

    if ($("logout")) $("logout").disabled = !signed;
    if ($("creatorApply")) $("creatorApply").disabled = !signed;
    msg("userRole", signed ? "Usuario registrado" : "Sin iniciar sesión");
    msg("accountInfo", signed
      ? (session.user?.email || "Sesión iniciada")
      : "Ingresá o creá una cuenta gratuita para proponer contenido.");
  }

  async function loadSeries() {
    if (!connected() || !client) {
      msg("catalogState", "Sin conectar");
      if ($("seriesGrid")) $("seriesGrid").innerHTML = '<div class="panel muted">Falta configurar Supabase.</div>';
      return;
    }

    const { data, error } = await client
      .from("series")
      .select("id,title,synopsis,genre,language,created_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false });

    if (error) {
      msg("catalogState", "Error de lectura");
      if ($("seriesGrid")) $("seriesGrid").innerHTML = '<div class="panel muted">No se pudo cargar el catálogo. Revisá las políticas de la base de datos.</div>';
      console.error("DramaPlay loadSeries:", error);
      return;
    }

    const rows = data || [];
    msg("catalogState", rows.length + " series aprobadas");
    if ($("seriesGrid")) {
      $("seriesGrid").innerHTML = rows.length
        ? rows.map((item) => `<article class="card"><div class="poster">${esc(item.title)}</div><div class="cardbody"><b>${esc(item.genre)}</b><div class="tag">${esc((item.language || "").toUpperCase())}</div><p class="muted">${esc(item.synopsis || "Sinopsis próximamente.")}</p></div></article>`).join("")
        : '<div class="panel muted">Todavía no hay series aprobadas. ¡Pronto habrá historias nuevas!</div>';
    }
  }

  async function refresh() {
    if (!client) return;
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      setSession(data?.session || null);
      await loadSeries();
    } catch (error) {
      console.error("DramaPlay refresh:", error);
      msg("globalMsg", "No se pudo comprobar la sesión. Revisá la conexión.");
    }
  }

  function init() {
    $("openAuth")?.addEventListener("click", () => $("authModal")?.classList.remove("hidden"));
    $("closeAuth")?.addEventListener("click", () => $("authModal")?.classList.add("hidden"));

    if (!connected()) {
      msg("globalMsg", "Falta configurar config.js con Project URL y publishable key. No uses service_role.");
      loadSeries();
      return;
    }

    if (!window.supabase?.createClient) {
      msg("globalMsg", "No se pudo cargar la biblioteca de Supabase. Revisá tu conexión a internet.");
      return;
    }

    client = window.supabase.createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    msg("globalMsg", "Conectado a Supabase. Comprobando catálogo y autenticación…");

    client.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    refresh();

    $("authForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      msg("authMsg", "Ingresando…");
      const { error } = await client.auth.signInWithPassword({
        email: $("email").value.trim(),
        password: $("password").value
      });
      msg("authMsg", error ? error.message : "Sesión iniciada.");
      if (!error) $("authModal")?.classList.add("hidden");
    });

    $("signupBtn")?.addEventListener("click", async () => {
      msg("authMsg", "Creando cuenta…");
      const { data, error } = await client.auth.signUp({
        email: $("email").value.trim(),
        password: $("password").value,
        options: {
          data: { display_name: $("displayName").value.trim() },
          emailRedirectTo: window.location.href.split("#")[0]
        }
      });
      msg("authMsg", error
        ? error.message
        : (data?.session ? "Cuenta creada y sesión iniciada." : "Cuenta creada. Revisá tu correo para confirmar el registro."));
      if (data?.session) $("authModal")?.classList.add("hidden");
    });

    $("logout")?.addEventListener("click", async () => {
      const { error } = await client.auth.signOut();
      msg("accountMsg", error ? error.message : "Sesión cerrada.");
    });

    $("seriesForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!session) {
        msg("seriesMsg", "Primero iniciá sesión.");
        $("authModal")?.classList.remove("hidden");
        return;
      }
      if (!$("rights").checked) {
        msg("seriesMsg", "Debés confirmar que tenés los derechos.");
        return;
      }
      msg("seriesMsg", "Enviando propuesta…");
      const row = {
        creator_id: session.user.id,
        title: $("seriesTitle").value.trim(),
        genre: $("genre").value,
        language: $("seriesLang").value,
        synopsis: $("synopsis").value.trim(),
        rights_confirmed: true,
        status: "pending"
      };
      const { error } = await client.from("series").insert(row);
      msg("seriesMsg", error
        ? "No se pudo enviar: " + error.message
        : "Propuesta enviada. Quedará pendiente de revisión antes de aparecer en el catálogo.");
      if (!error) event.target.reset();
    });

    $("creatorApply")?.addEventListener("click", async () => {
      const channel = window.prompt("Nombre de tu canal o perfil de creador:");
      if (!channel) return;
      const { error } = await client.from("creator_applications").insert({
        user_id: session.user.id,
        channel_name: channel.trim()
      });
      msg("accountMsg", error ? "No se pudo enviar: " + error.message : "Solicitud de creador enviada para revisión.");
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
