/**
 * CallAIcos — Configuración central
 * ─────────────────────────────────────────────────────────────
 * Aquí está TODA la información que la agencia debe sustituir
 * por datos reales. Cada placeholder está marcado entre
 * corchetes, por ejemplo: [EMAIL].
 *
 * No inventes estos valores: reemplaza los placeholders cuando
 * tengas los datos reales de la agencia.
 */

window.CALLAICOS_CONFIG = {
  /* Empresa */
  siteName: "CallAIcos", // Nombre de la agencia
  domain: "[DOMINIO]", // Ejemplo: https://callaicos.com

  /* Canales de contacto */
  whatsapp: "[WHATSAPP]", // Número con código de país (solo dígitos). Ej: 34123456789
  telegram: "[TELEGRAM]", // Usuario de Telegram. Ej: callaicos
  discord: "[DISCORD]", // Invitación o servidor. Ej: callaicos
  email: "[EMAIL]", // Correo de contacto. Ej: hola@callaicos.com
  instagram: "[INSTAGRAM]", // Usuario de Instagram. Ej: callaicos
  linkedin: "[LINKEDIN]", // URL o usuario de LinkedIn

  /* Formulario → Supabase
   * 1) Ejecuta supabase/schema.sql en tu proyecto (SQL Editor).
   * 2) Copia aquí la URL y la "anon key" públicas
   *    (Supabase → Project Settings → API).
   * La anon key es pública por diseño: la seguridad real
   * la garantiza Row Level Security (solo permite INSERT). */
  supabase: {
    url: "[SUPABASE_URL]",          // Ejemplo: https://abcd1234.supabase.co
    anonKey: "[SUPABASE_ANON_KEY]"  // Ejemplo: eyJhbGciOiJIUzI1NiIsInR5cCI6...
  },

  /* Automatización (Make / n8n / Zapier) — opcional
   * Cuando tengas un webhook listo, pega aquí su URL y form.js
   * enviará el lead recién guardado a ese flujo automáticamente. */
  automationWebhook: "[WEBHOOK_MAKE_N8N_ZAPIER]",

  /* Endpoint alternativo (legacy) por si un día migras el envío
   * a tu propio backend. form.js lo usa solo si Supabase no está
   * configurado. No es necesario tocarlo. */
  apiEndpoint: "/api/contact"
};

/**
 * Devuelve la URL completa de WhatsApp a partir del número.
 */
function calaicosWhatsAppUrl() {
  var number = window.CALLAICOS_CONFIG.whatsapp;
  if (!number || number.indexOf("[") === 0) return "#";
  return "https://wa.me/" + number.replace(/\D/g, "");
}

/**
 * Devuelve la URL completa de Telegram.
 */
function calaicosTelegramUrl() {
  var handle = window.CALLAICOS_CONFIG.telegram;
  if (!handle || handle.indexOf("[") === 0) return "#";
  return "https://t.me/" + handle;
}

/**
 * Devuelve la URL completa de Instagram.
 */
function calaicosInstagramUrl() {
  var handle = window.CALLAICOS_CONFIG.instagram;
  if (!handle || handle.indexOf("[") === 0) return "#";
  return "https://instagram.com/" + handle;
}

/**
 * Devuelve la URL de LinkedIn.
 */
function calaicosLinkedInUrl() {
  var url = window.CALLAICOS_CONFIG.linkedin;
  if (!url || url.indexOf("[") === 0) return "#";
  return url.indexOf("http") === 0 ? url : "https://www.linkedin.com/in/" + url;
}