# DramaPlay Web v1 — guía de instalación

Esta versión incorpora:
- Diseño web adaptable a celulares.
- Conexión con Supabase usando la clave pública (publishable/anon).
- Registro, inicio y cierre de sesión.
- Lectura del catálogo de series aprobadas.
- Envío de propuestas de series y solicitudes de perfil de creador.
- Idiomas listados (el contenido inicial de esta versión está en español).

## 1. Configurar Supabase
1. Abrí el proyecto DramaPlay en Supabase.
2. Entrá en **Project Settings → API** (o **Connect**, según la interfaz).
3. Copiá **Project URL**.
4. Copiá la **Publishable key** (si tu proyecto muestra la clave legacy, `anon` también es pública).
5. Abrí `config.js` y reemplazá:
   - `PEGAR_PROJECT_URL`
   - `PEGAR_PUBLISHABLE_KEY`
6. No uses ni publiques la clave `service_role` o `secret`.

## 2. Autenticación
En Supabase: **Authentication → URL Configuration**.
- Para pruebas locales, agregá la URL del sitio donde alojes el archivo.
- Configurá el Site URL cuando ya tengas el dominio de DramaPlay.
- Podés desactivar la confirmación de correo solo temporalmente para pruebas; para producción, mantenela activada.

## 3. Probar
Abrí `index.html` desde un hosting estático (no basta con dejarlo en tu teléfono para que otros lo visiten). Registrá una cuenta, iniciá sesión y enviá una propuesta. Debe quedar con estado `pending`; no se publica hasta aprobarla.

## Importante: alcance de esta entrega
Esta versión no sube videos ni episodios. Tampoco incorpora un panel administrativo seguro, moderación automatizada, medición antifraude, anuncios, billeteras ni pagos. No habilites retiros ni recompensas hasta implementar y auditar funciones de servidor, conciliación y controles de identidad/edad.
Para producción también hay que revisar las políticas RLS, configurar Storage con políticas de acceso, crear las funciones administrativas del servidor y probarlas.

## Archivos
- `index.html`: interfaz.
- `config.js`: URL y clave pública de Supabase.
- `app.js`: autenticación, catálogo y envíos.
