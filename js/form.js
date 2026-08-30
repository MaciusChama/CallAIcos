/**
 * CallAIcos — Sistema de captación de leads
 * ─────────────────────────────────────────────────────────────
 * 1) Supabase  → guarda cada lead en la tabla `leads`
 *    (ejecuta antes supabase/schema.sql). RLS permite solo INSERT.
 * 2) Webhook   → si configuras automationWebhook en config.js
 *    (Make / n8n / Zapier), envía el lead recién guardado al flujo.
 *    Se dispara siempre que exista un webhook real.
 *
 * El usuario nunca ve errores técnicos: solo mensajes claros y
 * accionables. Si faltan datos en config.js, se avisa por consola
 * (información técnica) y el mensaje se guarda en localStorage
 * para no perder contactos mientras se completa la configuración.
 */
(function () {
  "use strict";

  var form = document.getElementById("contact-form");
  if (!form) return;

  var successBox = document.getElementById("form-success");
  var errorBox = document.getElementById("form-error");
  var submitBtn = form.querySelector('button[type="submit"]');
  var btnLabel = submitBtn ? submitBtn.querySelector("[data-label]") : null;

  var CONFIG = window.CALLAICOS_CONFIG || {};
  var supabaseCfg = CONFIG.supabase || {};

  /* ---------- Utilidades ---------- */

  function isReal(value) {
    return value && String(value).indexOf("[") !== 0 && String(value).trim() !== "";
  }

  var isSupabaseReady =
    isReal(supabaseCfg.url) && isReal(supabaseCfg.anonKey);

  function saveLocally(payload) {
    try {
      var key = "callaicos_contact_" + Date.now();
      var store = JSON.parse(localStorage.getItem("callaicos_contact") || "[]");
      store.push({ at: new Date().toISOString(), data: payload });
      localStorage.setItem("callaicos_contact", JSON.stringify(store));
    } catch (err) {
      /* localStorage no disponible; se ignora */
    }
  }

  /* ---------- Validación de campos (mensajes en español) ---------- */

  var RULES = {
    name: {
      test: function (v) { return v.trim().length >= 2; },
      message: "Escribe tu nombre"
    },
    email: {
      test: function (v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
      },
      message: "Introduce un correo válido"
    },
    company: {
      test: function (v) { return true; },
      optional: true
    },
    phone: {
      test: function (v) {
        var digits = v.replace(/\D/g, "");
        return digits.length === 0 || (digits.length >= 6 && digits.length <= 15);
      },
      optional: true,
      message: "Revisa el número de teléfono"
    },
    service: {
      test: function (v) { return v.trim() !== ""; },
      message: "Selecciona un servicio"
    },
    budget: {
      test: function (v) { return true; },
      optional: true
    },
    message: {
      test: function (v) { return v.trim().length >= 10; },
      message: "Cuéntanos un poco más (mín. 10 caracteres)"
    }
  };

  function setFieldError(name, message) {
    var wrapper = form.querySelector('[data-field="' + name + '"]');
    if (!wrapper) return;
    wrapper.classList.add("field--error");

    var msg = wrapper.querySelector(".field-msg");
    if (!msg) {
      msg = document.createElement("p");
      msg.className = "field-msg";
      wrapper.appendChild(msg);
    }
    msg.textContent = message;
    var field = wrapper.querySelector("input, textarea, select");
    if (field) field.setAttribute("aria-invalid", "true");
  }

  function clearFieldErrors() {
    form.querySelectorAll(".field--error").forEach(function (wrapper) {
      wrapper.classList.remove("field--error");
      var msg = wrapper.querySelector(".field-msg");
      if (msg) msg.remove();
    });
    form.querySelectorAll("[aria-invalid]").forEach(function (el) {
      el.removeAttribute("aria-invalid");
    });
  }

  function validate() {
    var fd = new FormData(form);
    var invalid = false;
    clearFieldErrors();

    Object.keys(RULES).forEach(function (name) {
      var rule = RULES[name];
      var value = (fd.get(name) || "").trim();
      if (rule.optional && value === "") return;
      if (!rule.test(value)) {
        setFieldError(name, rule.message || "Comprueba este campo");
        invalid = true;
      }
    });

    return !invalid;
  }

  /* ---------- Estado de carga ---------- */

  function setLoading(loading) {
    if (!submitBtn) return;
    submitBtn.disabled = loading;
    submitBtn.classList.toggle("is-loading", loading);
    submitBtn.setAttribute("aria-busy", loading ? "true" : "false");
    if (btnLabel) btnLabel.textContent = loading ? "Enviando…" : "Enviar mensaje";
  }

  function showError(message) {
    if (!errorBox) return;
    errorBox.innerHTML =
      '<svg class="icon" aria-hidden="true"><use href="#i-alert"/></svg>' +
      "<p>" + message + "</p>";
    errorBox.hidden = false;
    errorBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function hideError() {
    if (errorBox) errorBox.hidden = true;
  }

  /* ---------- Guardado en Supabase (REST) ---------- */

  async function saveToSupabase(payload) {
    var url = String(supabaseCfg.url).replace(/\/+$/, "") + "/rest/v1/leads";
    var res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": supabaseCfg.anonKey,
        "Authorization": "Bearer " + supabaseCfg.anonKey,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Supabase insert failed (HTTP " + res.status + ")");
  }

  async function saveToLegacyEndpoint(payload) {
    var endpoint = CONFIG.apiEndpoint;
    if (!isReal(endpoint)) throw new Error("No endpoint");
    var res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Endpoint insert failed (HTTP " + res.status + ")");
  }

  /* ---------- Webhook de automatización (Make / n8n / Zapier) ---------- */

  function notifyAutomation(payload) {
    var url = CONFIG.automationWebhook;
    if (!isReal(url)) return;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(function () { /* fire-and-forget: si el webhook falla, el lead ya está guardado en Supabase */ });
  }

  /* ---------- Éxito ---------- */

  function showSuccess() {
    hideError();
    if (successBox) successBox.hidden = false;
    if (form) form.hidden = true;
    if (successBox) successBox.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function resetForm() {
    if (successBox) successBox.hidden = true;
    if (form) {
      form.hidden = false;
      form.reset();
    }
    hideError();
    clearFieldErrors();
  }

  /* ---------- Envío (con guarda anti-duplicados) ---------- */

  var isSubmitting = false;
  var lastSentAt = 0;

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    // Honeypot anti-spam (campo oculto rellenado por bots)
    var hp = form.querySelector('[name="website"]');
    if (hp && hp.value) return;

    // Guarra anti-duplicados: bloquea reenvíos en cadena
    var now = Date.now();
    if (isSubmitting || now - lastSentAt < 4000) return;

    if (!validate()) return;

    var fd = new FormData(form);
    var payload = {
      nombre: (fd.get("name") || "").trim(),
      empresa: (fd.get("company") || "").trim(),
      email: (fd.get("email") || "").trim(),
      telefono: (fd.get("phone") || "").trim(),
      servicio_interesado: (fd.get("service") || "").trim(),
      presupuesto: (fd.get("budget") || "").trim(),
      mensaje: (fd.get("message") || "").trim()
    };

    isSubmitting = true;
    hideError();
    setLoading(true);

    try {
      if (isSupabaseReady) {
        await saveToSupabase(payload);
        notifyAutomation(payload);
      } else {
        // Configuración pendiente: respaldo para no perder el contacto
        try {
          await saveToLegacyEndpoint(payload);
        } catch (err) {
          saveLocally(payload);
          console.warn(
            "[CallAIcos] Supabase no está configurado. Completa js/config.js → supabase. " +
            "El mensaje se ha guardado localmente como copia de seguridad:",
            payload
          );
        }
      }
      lastSentAt = Date.now();
      showSuccess();
    } catch (err) {
      // Nunca mostramos el error técnico al usuario
      saveLocally(payload);
      console.error("[CallAIcos] No se pudo guardar el lead:", err);
      showError(
        "No hemos podido enviar tu mensaje en este momento. " +
        "Inténtalo en unos segundos o escríbenos por WhatsApp o correo."
      );
    } finally {
      setLoading(false);
      isSubmitting = false;
    }
  });

  /* Limpia los errores del campo al editar */
  form.addEventListener("input", function (event) {
    var wrapper = event.target.closest(".field--error");
    if (wrapper) {
      wrapper.classList.remove("field--error");
      var msg = wrapper.querySelector(".field-msg");
      if (msg) msg.remove();
    }
  });

  var restartBtn = document.getElementById("form-again");
  if (restartBtn) restartBtn.addEventListener("click", resetForm);
})();