// ═══════════════════════════════════════════════════════════
// 🧬 EVO GLOBAL — Autoevolución compartida para todas las webs
// ═══════════════════════════════════════════════════════════
(function () {

  // Asegurar que EvoGlobal existe y es accesible globalmente
  window.EvoGlobal = window.EvoGlobal || {};
  const EvoGlobal = window.EvoGlobal;
  function _evoLog(msg) {
    console.log(msg);
    try {
      let d = document.getElementById('evoDebug');
      if (!d) {
        d = document.createElement('div');
        d.id = 'evoDebug';
        d.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#000;color:#0f0;padding:4px;font:11px monospace;z-index:99999;max-height:30vh;overflow:auto;';
        document.body.appendChild(d);
      }
      d.textContent += msg + '\n';
    } catch (e) {}
  }
  console.log("[evo-global] INICIO", new Date().toISOString());
  const WORKER_URL = "https://tiny-shape-8e6e.odandoolugan.workers.dev";
  const RAW_BASE = "https://raw.githubusercontent.com/odandoolugan-cmd/Periodico-/main/";


  const RUTAS = ['config_evolucion.json', 'prompts.json', 'weights.json', 'evolution_state.json'];
  const COOLDOWN_MS = 60 * 60 * 1000; // 1 hora // temporalmente 0 para limpiar cooldown (revertir después)
  async function leerArchivo(nombre) {
    try {
      // Leer de KV (vía Worker GET /file/{nombre}) en vez de RAW_BASE
      const key = nombre.replace('.json', '');
      const r = await fetch(WORKER_URL + "/file/" + key, { cache: "no-store" });
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { return null; }
  }

  async function escribirArchivo(nombre, contenido, mensaje) {
    try {
      const bodyEnviado = {
        archivo: nombre,
        contenido: JSON.stringify(contenido, null, 2),
        mensaje: mensaje || ("Autoevolucion " + nombre)
      };
      console.log("[evo-global] escribirArchivo ->", nombre, "gen:", contenido?.generacion, "size:", bodyEnviado.contenido.length);
      const r = await fetch(WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyEnviado)
      });
      if (!r.ok) {
        const txt = await r.text().catch(() => '');
        console.error("[evo-global] Worker HTTP", r.status, txt);
        try {
          let d = document.getElementById('evoWorkerError');
          if (!d) {
            d = document.createElement('div');
            d.id = 'evoWorkerError';
            d.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#600;color:#fff;padding:6px;font:12px monospace;z-index:99999;max-height:30vh;overflow:auto;';
            document.body.appendChild(d);
          }
          d.textContent += `[Worker HTTP ${r.status}] ${txt}\n`;
        } catch (e) {}
        throw new Error("Worker HTTP " + r.status + " " + txt);
      }
      const respJson = await r.json();
      console.log("[evo-global] escribirArchivo OK", nombre, "gen:", contenido?.generacion, "resp:", JSON.stringify(respJson).slice(0, 200));
      return respJson;
    } catch (e) {
      console.error("[evo-global] fetch error:", e);
      try {
        let d = document.getElementById('evoWorkerError');
        if (!d) {
          d = document.createElement('div');
          d.id = 'evoWorkerError';
          d.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#600;color:#fff;padding:6px;font:12px monospace;z-index:99999;max-height:30vh;overflow:auto;';
          document.body.appendChild(d);
        }
        d.textContent += `[fetch error] ${e.message || e}\n`;
      } catch (e2) {}
      throw e;
    }
  }


  // Flush con debounce: acumula cambios en window.EVO_PENDIENTE y escribe una sola vez (5s después del último cambio)
  let _flushTimer = null;
  async function flushPendiente() {
    if (!window.EVO_PENDIENTE) return;
    const pend = window.EVO_PENDIENTE;
    window.EVO_PENDIENTE = null;
    try {
      const estado = await leerEstado();
      if (!estado) return;
      // Fusionar proveedor_stats
      if (pend.proveedor_stats) {
        estado.proveedor_stats = estado.proveedor_stats || {};
        for (const [prov, stats] of Object.entries(pend.proveedor_stats)) {
          estado.proveedor_stats[prov] = stats;
        }
      }
      // Fusionar pesos
      if (pend.pesos) {
        estado.pesos = { ...(estado.pesos || {}), ...pend.pesos };
      }
      // Fusionar agente_setun
      if (pend.agente_setun) {
        estado.agente_setun = pend.agente_setun;
      }
      // Fusionar agente_log
      if (pend.agente_log) {
        estado.agente_log = [...(estado.agente_log || []), ...pend.agente_log].slice(-20);
      }
      // Fusionar historial
      if (pend.historial) {
        estado.historial = [...(estado.historial || []), ...pend.historial].slice(-20);
      }
      await escribirArchivo("evolution_state.json", estado, "Autoevolucion: flush pendiente");
    } catch (e) {
      console.error("[evo-global] flush error:", e);
    }
  }
  function programarFlush() {
    if (_flushTimer) clearTimeout(_flushTimer);
    _flushTimer = setTimeout(flushPendiente, 5000);
  }
  EvoGlobal.flushPendiente = flushPendiente;

  async function leerEstado() {
    try {
      const r = await fetch(WORKER_URL + "/state", { cache: "no-store" });
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { return null; }
  }
  async function obtenerConfig() { return leerArchivo("config_evolucion.json"); }

  async function evolucionar() {
    let estado = await leerEstado();
    if (!estado || !estado.version) {
      estado = { version: 1, generacion: 0, ultima_evolucion: null, proveedor_stats: {}, pesos: {}, historial: [] };
    }
    estado.generacion = (estado.generacion || 0) + 1;
    estado.ultima_evolucion = new Date().toISOString();
    estado.historial = (estado.historial || []).slice(-20);
    estado.historial.push({ gen: estado.generacion, ts: estado.ultima_evolucion });
    // Fusionar EVO_PENDIENTE antes de escribir
    if (window.EVO_PENDIENTE) {
      if (window.EVO_PENDIENTE.proveedor_stats) {
        estado.proveedor_stats = estado.proveedor_stats || {};
        for (const [prov, stats] of Object.entries(window.EVO_PENDIENTE.proveedor_stats)) {
          estado.proveedor_stats[prov] = stats;
        }
      }
      if (window.EVO_PENDIENTE.pesos) {
        estado.pesos = { ...(estado.pesos || {}), ...window.EVO_PENDIENTE.pesos };
      }
      if (window.EVO_PENDIENTE.agente_setun) {
        estado.agente_setun = window.EVO_PENDIENTE.agente_setun;
      }
      if (window.EVO_PENDIENTE.agente_log) {
        estado.agente_log = [...(estado.agente_log || []), ...window.EVO_PENDIENTE.agente_log].slice(-20);
      }
      window.EVO_PENDIENTE = null;
    }
    await escribirArchivo("evolution_state.json", estado, "Autoevolucion global gen " + estado.generacion);
    try { if (typeof EvoGlobal.agenteCiclo === 'function') await EvoGlobal.agenteCiclo({ auto: true }); } catch (e) {}
    return estado;
  }

  async function registrarExito(proveedor, exito, latenciaMs) {
    let estado = await leerEstado();
    if (!estado) estado = { version: 1, generacion: 0, proveedor_stats: {}, pesos: {}, historial: [] };
    estado.proveedor_stats = estado.proveedor_stats || {};
    if (!estado.proveedor_stats[proveedor]) estado.proveedor_stats[proveedor] = { ok: 0, fail: 0, latenciaTotal: 0, llamadas: 0 };
    const s = estado.proveedor_stats[proveedor];
    s.llamadas++;
    if (exito) s.ok++; else s.fail++;
    s.latenciaTotal += latenciaMs;
    estado.pesos = estado.pesos || {};
    const tasa = s.ok / s.llamadas;
    const latMedia = s.latenciaTotal / s.llamadas;
    const pesoLat = Math.max(0, 1 - latMedia / 30000);
    estado.pesos[proveedor] = +(tasa * 0.7 + pesoLat * 0.3).toFixed(3);
    // Acumular en EVO_PENDIENTE (no escribir directo; se flusha con debounce)
    window.EVO_PENDIENTE = window.EVO_PENDIENTE || {};
    window.EVO_PENDIENTE.proveedor_stats = window.EVO_PENDIENTE.proveedor_stats || {};
    window.EVO_PENDIENTE.proveedor_stats[proveedor] = s;
    window.EVO_PENDIENTE.pesos = window.EVO_PENDIENTE.pesos || {};
    window.EVO_PENDIENTE.pesos[proveedor] = estado.pesos[proveedor];
    programarFlush();
    return estado;
  }


  // ═══════════════════════════════════════════════════════════
  // 🧬 FASE 3: Propuesta de código por LLM (con revisión humana)
  // ═══════════════════════════════════════════════════════════
  EvoGlobal.agenteProponerCodigo = async function () {
    try {
      const c = await EvoGlobal.consciencia();
      const prompt = `Eres un agente de autoevolución de un sistema llamado EvoGlobal.
Estado actual:
- generacion: ${c.generacion}
- mejor_proveedor: ${c.mejor_proveedor} (peso ${c.mejor_peso})
- umbral_calidad: ${c.umbral_calidad}
- prompts_generacion: ${c.prompts_generacion}
- pesos: ${JSON.stringify(c.pesos)}

Propón UNA mejora concreta en el código de agentePensar (una nueva regla, o un ajuste en una regla existente). Devuelve SOLO el código de la regla nueva (en formato JavaScript), con un comentario que explique qué hace y por qué. No incluyas explicaciones fuera del código.`;

      const r = await fetch("https://text.pollinations.ai/openai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "openai",
          messages: [{ role: "user", content: prompt }],
          max_tokens: 500,
          temperature: 0.7
        })
      });
      if (!r.ok) throw new Error("LLM HTTP " + r.status);
      const data = await r.json();
      const propuesta = data.choices?.[0]?.message?.content || "";
      if (!propuesta.trim()) throw new Error("Propuesta vacía");

      const estado = await EvoGlobal.leerEstado();
      const propuestas = estado.propuestas_codigo || [];
      propuestas.push({
        ts: new Date().toISOString(),
        gen: c.generacion,
        propuesta: propuesta.slice(0, 2000)
      });
      estado.propuestas_codigo = propuestas.slice(-10);
      await EvoGlobal.escribirArchivo("evolution_state.json", estado, "🤖 Agente: propuesta de código");
      return { ok: true, propuesta };
    } catch (e) {
      console.error("[evo-global] agenteProponerCodigo error:", e);
      return { ok: false, error: e.message };
    }
  };


  // ═══════════════════════════════════════════════════════════
  // 🧬 RAG (Vectorize + Workers AI) — Fase 4
  // ═══════════════════════════════════════════════════════════
  EvoGlobal.ragQuery = async function (query) {
    try {
      const r = await fetch(WORKER_URL + "/rag/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query })
      });
      if (!r.ok) return null;
      const data = await r.json();
      return data.ok ? { respuesta: data.respuesta, matches: data.matches || 0 } : null;
    } catch (e) { return null; }
  };

  EvoGlobal.ragIndex = async function (text, id) {
    try {
      const r = await fetch(WORKER_URL + "/rag/index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, id: id || ("analisis_" + Date.now()) })
      });
      if (!r.ok) return false;
      const data = await r.json();
      return data.ok === true;
    } catch (e) { return false; }
  };

  // Asignar funciones a EvoGlobal
  EvoGlobal.leerEstado = leerEstado;
  EvoGlobal.obtenerConfig = obtenerConfig;
  EvoGlobal.leerArchivo = leerArchivo;
  EvoGlobal.escribirArchivo = escribirArchivo;
  EvoGlobal.evolucionar = evolucionar;
  EvoGlobal.registrarExito = registrarExito;

  // ═══════════════════════════════════════════════════════════
  // 🧠 CONCIENCIA DEL SISTEMA (self-awareness)
  // ═══════════════════════════════════════════════════════════
  EvoGlobal.consciencia = async function () {
    const e = await leerEstado();
    const c = await obtenerConfig();
    const p = await leerArchivo("prompts.json");
    const pesos = e?.pesos || {};
    const top = Object.entries(pesos).sort((a, b) => b[1] - a[1])[0] || null;
    const historial = (e?.historial || []).slice(-5);
    return {
      identidad: "Soy EvoGlobal, sistema de autoevolución compartido de 9 webs.",
      generacion: e?.generacion || 0,
      ultima_evolucion: e?.ultima_evolucion || null,
      mejor_proveedor: top ? top[0] : null,
      mejor_peso: top ? top[1] : null,
      pesos: pesos,
      proveedor_stats: e?.proveedor_stats || {},
      umbral_calidad: c?.umbralCalidad ?? null,
      max_palabras: c?.maxPalabras ?? null,
      proveedores_prioritarios: c?.proveedoresPrioritarios || [],
      prompts_generacion: p?.generacion ?? null,
      historial: historial,
      historial_length: (e?.historial || []).length
    };
  };

  // ═══════════════════════════════════════════════════════════
  // 🤖 AGENTE AUTOVOLUTIVO (Capa 3) — Híbrido
  // ═══════════════════════════════════════════════════════════
  console.log("[evo-global] definiendo agentePensar");
  EvoGlobal.agentePensar = async function () {
    const c = await EvoGlobal.consciencia();
    const acciones = [];
    const pesos = c.pesos || {};
    const top = Object.entries(pesos).sort((a, b) => b[1] - a[1])[0] || ['—', 0];

    // Regla 1: reordenar proveedores prioritarios (SEGURO)
    if (top[0] && top[0] !== 'Agent-Reach-Fallback' && (pesos['Agent-Reach-Fallback'] || 0) > 0.9) {
      acciones.push({
        tipo: 'reordenar_proveedores',
        seguro: true,
        motivo: 'Agent-Reach-Fallback tiene peso alto y no es prioritario',
        archivo: 'config_evolucion.json',
        cambio: { proveedoresPrioritarios: ['Agent-Reach-Fallback', ...(c.proveedores_prioritarios || []).filter(p => p !== 'Agent-Reach-Fallback')] }
      });
    }

    // Regla 2: corregir umbral extremo (SEGURO)
    if ((c.umbral_calidad ?? 0.75) > 0.9) {
      acciones.push({
        tipo: 'corregir_umbral_extremo',
        seguro: true,
        motivo: 'umbralCalidad > 0.9 puede filtrar demasiado; se corrige a 0.80',
        archivo: 'config_evolucion.json',
        cambio: { umbralCalidad: 0.80 }
      });
    }
    if ((c.umbral_calidad ?? 0.75) < 0.6) {
      acciones.push({
        tipo: 'corregir_umbral_extremo',
        seguro: true,
        motivo: 'umbralCalidad < 0.6 puede permitir análisis de baja calidad; se corrige a 0.75',
        archivo: 'config_evolucion.json',
        cambio: { umbralCalidad: 0.75 }
      });
    }

    // Regla 3: prompts estancados (REQUIERE CONFIRMACIÓN)
    if ((c.prompts_generacion ?? 1) <= 2 && c.historial && c.historial.length >= 5) {
      acciones.push({
        tipo: 'mejorar_prompts',
        seguro: false,
        motivo: 'prompts sin evolución en últimas 5 generaciones',
        archivo: 'prompts.json',
        cambio: { generacion: (c.prompts_generacion || 1) + 1 }
      });
    }

    
    // Regla 5: top 3 proveedores al principio, manteniendo el resto después (SEGURO)
    if (pesos && Object.keys(pesos).length > 0) {
      const top3 = Object.entries(pesos)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([p]) => p);
      const actuales = c.proveedores_prioritarios || [];
      const resto = actuales.filter(p => !top3.includes(p));
      const nuevo = [...top3, ...resto];
      // Solo si el orden cambia
      if (JSON.stringify(nuevo) !== JSON.stringify(actuales)) {
        acciones.push({
          tipo: 'reordenar_top3',
          seguro: true,
          motivo: 'proveedoresPrioritarios: top 3 de pesos al principio (' + top3.join(', ') + ')',
          archivo: 'config_evolucion.json',
          cambio: { proveedoresPrioritarios: nuevo }
        });
      }
    }

    // Regla 6: ajustar maxPalabras (SEGURO)
    const maxPalabras = c.max_palabras ?? 600;
    if (maxPalabras < 500) {
      acciones.push({
        tipo: 'subir_max_palabras',
        seguro: true,
        motivo: 'maxPalabras < 500, subir a 600',
        archivo: 'config_evolucion.json',
        cambio: { maxPalabras: 600 }
      });
    }
    if (maxPalabras > 1200) {
      acciones.push({
        tipo: 'bajar_max_palabras',
        seguro: true,
        motivo: 'maxPalabras > 1200, bajar a 800',
        archivo: 'config_evolucion.json',
        cambio: { maxPalabras: 800 }
      });
    }

    // Regla 8: rotar proveedor con fallos (SEGURO) — solo añade los fallos al final, sin quitar el top 3
    const stats = c.proveedor_stats || {};
    const fallos = Object.entries(stats).filter(([p, s]) => s.fail > 5 && s.ok === 0).map(([p]) => p);
    if (fallos.length > 0) {
      const actuales = c.proveedores_prioritarios || [];
      const noFallos = actuales.filter(p => !fallos.includes(p));
      // Solo añadir los fallos si no están ya al final
      const yaAlFinal = actuales.slice(-fallos.length).every((p, i) => p === fallos[i]);
      if (!yaAlFinal) {
        acciones.push({
          tipo: 'rotar_proveedor_fallos',
          seguro: true,
          motivo: 'proveedores con fail > 5 y ok == 0: ' + fallos.join(', ') + ' (al final)',
          archivo: 'config_evolucion.json',
          cambio: { proveedoresPrioritarios: [...noFallos, ...fallos] }
        });
      }
    }

    // Regla 10: ajustar pesos de proveedores con fallos (SEGURO)
    const pesosActuales = { ...(c.pesos || {}) };
    let pesosCambiados = false;
    for (const [p, s] of Object.entries(stats)) {
      if (s.fail > 0 && s.ok === 0 && (pesosActuales[p] || 0) > 0.3) {
        pesosActuales[p] = 0.1;
        pesosCambiados = true;
      }
    }
    if (pesosCambiados) {
      acciones.push({
        tipo: 'bajar_peso_proveedor_fallos',
        seguro: true,
        motivo: 'bajar peso de proveedores con fallos y ok == 0',
        archivo: 'weights.json',
        cambio: pesosActuales
      });
    }

    // Regla 4: Setun ternario (razonador de tendencia)
    try {
      if (typeof EvoGlobal.setunEvaluar === 'function') {
        const setun = EvoGlobal.setunEvaluar(c);
        c._setun = setun;
        if (setun.estado === 1 && (c.umbral_calidad ?? 0.75) < 0.80) {
          acciones.push({
            tipo: 'subir_umbral_setun',
            seguro: false,
            motivo: 'Setun: estado +1 (creciente) → subir umbralCalidad a 0.80',
            archivo: 'config_evolucion.json',
            cambio: { umbralCalidad: 0.80 }
          });
        }
        if (setun.estado === -1 && (c.umbral_calidad ?? 0.75) > 0.70) {
          acciones.push({
            tipo: 'bajar_umbral_setun',
            seguro: false,
            motivo: 'Setun: estado -1 (decreciente) → bajar umbralCalidad a 0.70',
            archivo: 'config_evolucion.json',
            cambio: { umbralCalidad: 0.70 }
          });
        }
      }
    } catch (e) {}

    
    // Regla 11: ajustar umbralCalidad según el peso del mejor_proveedor (SEGURO)
    // (propuesta generada por Pollinations en Fase 3)
    try {
      const pesoActual = (pesos && pesos[c.mejor_proveedor]) || 0;
      const umbralActual = c.umbral_calidad ?? 0.8;
      let nuevoUmbral = umbralActual;
      if (pesoActual > 0.8) {
        nuevoUmbral = Math.min(1, umbralActual + 0.1);
      } else if (pesoActual > 0.5) {
        nuevoUmbral = Math.max(0.5, umbralActual - 0.05);
      } else {
        nuevoUmbral = Math.max(0.6, umbralActual - 0.2);
      }
      if (Math.abs(nuevoUmbral - umbralActual) > 0.01) {
        acciones.push({
          tipo: 'ajustar_umbral_por_proveedor',
          seguro: true,
          motivo: 'ajustar umbralCalidad según peso del mejor_proveedor (' + c.mejor_proveedor + ' peso ' + pesoActual + ')',
          archivo: 'config_evolucion.json',
          cambio: { umbralCalidad: nuevoUmbral }
        });
      }
    } catch (e) {}

    
    // Regla 12: ajustar umbralCalidad según la longitud del historial (SEGURO)
    // (propuesta generada por Pollinations: "Detección de saturación de contexto y priorización semántica")
    try {
      const histLen = (c.historial_length !== undefined) ? c.historial_length : (c.historial || []).length;
      const umbralActual = c.umbral_calidad ?? 0.8;
      const THRESHOLD = 10;
      if (histLen > THRESHOLD) {
        const nuevoUmbral = Math.max(0.7, +(umbralActual * 0.85).toFixed(2));
        if (Math.abs(nuevoUmbral - umbralActual) > 0.01) {
          acciones.push({
            tipo: 'ajustar_umbral_por_historial',
            seguro: true,
            motivo: 'historial con ' + histLen + ' generaciones (saturación) → bajar umbralCalidad a ' + nuevoUmbral,
            archivo: 'config_evolucion.json',
            cambio: { umbralCalidad: nuevoUmbral }
          });
        }
      }
    } catch (e) {}

    
    // Regla 13: RAG (prompt JSON + parseo tolerante + fallback regex, requiere confirmación)
    // (Fase 5: integrar RAG al agente)
    try {
      if (typeof EvoGlobal.ragQuery === 'function') {
        const PROVEEDORES_CONOCIDOS = ['Pollinations','Mistral AI','Google','Cerebras','OpenRouter','Orca Router','Z.ai','GitHub','Ollama Cloud'];
        const promptRag = 'Responde SOLO con un JSON válido, sin texto adicional: '
          + '{"umbralCalidad": <número entre 0.5 y 1.0>, "proveedoresPrioritarios": ["<prov1>", "<prov2>"]}. '
          + 'Basado en los análisis anteriores, ¿qué umbralCalidad y qué proveedores (SOLO de esta lista: '
          + PROVEEDORES_CONOCIDOS.join(', ') + ') recomiendas priorizar?';
        const rag = await EvoGlobal.ragQuery(promptRag);
        if (rag && rag.respuesta) {
          console.log('[agente] RAG raw:', String(rag.respuesta).slice(0, 200));
          const texto = String(rag.respuesta);
          // 1) Intentar JSON directo (tolerando fences ```json ... ```)
          let parsed = null;
          try {
            const limpio = texto.replace(/```json/gi, '').replace(/```/g, '').trim();
            parsed = JSON.parse(limpio);
          } catch (e) {
            const mJson = texto.match(/\{[\s\S]*?\}/);
            if (mJson) {
              try { parsed = JSON.parse(mJson[0]); } catch (e2) {}
            }
          }
          // 2) Fallback regex (si no hay JSON válido)
          const matchUmbral = texto.match(/umbral[_\s]?calidad["']?\s*[:=]?\s*([0-9.]+)/i);
          const proveedoresDetectados = PROVEEDORES_CONOCIDOS.filter(p => {
            const re = new RegExp('\\b' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
            return re.test(texto);
          });
          let cambio = {};
          let motivo = 'RAG (contexto): ' + texto.slice(0, 200);
          // Umbral: JSON o regex
          let nuevoUmbral = null;
          if (parsed && typeof parsed.umbralCalidad === 'number') {
            nuevoUmbral = parsed.umbralCalidad;
          } else if (matchUmbral) {
            nuevoUmbral = parseFloat(matchUmbral[1]);
          }
          if (nuevoUmbral !== null && nuevoUmbral >= 0.5 && nuevoUmbral <= 1) {
            cambio.umbralCalidad = nuevoUmbral;
            motivo = 'RAG sugiere umbralCalidad ' + nuevoUmbral + ': ' + texto.slice(0, 150);
          }
          // Proveedores: JSON o regex
          let provs = null;
          if (parsed && Array.isArray(parsed.proveedoresPrioritarios)) {
            provs = parsed.proveedoresPrioritarios.filter(p => PROVEEDORES_CONOCIDOS.includes(p));
          } else if (proveedoresDetectados.length >= 2) {
            provs = proveedoresDetectados;
          }
          if (provs && provs.length >= 2) {
            cambio.proveedoresPrioritarios = provs;
            if (nuevoUmbral === null) {
              motivo = 'RAG sugiere proveedores: ' + provs.join(', ') + ': ' + texto.slice(0, 150);
            }
          }
          if (Object.keys(cambio).length > 0) {
            acciones.push({
              tipo: 'ajuste_rag',
              seguro: false,
              motivo,
              archivo: 'config_evolucion.json',
              cambio
            });
          } else {
            acciones.push({
              tipo: 'revisar_rag',
              seguro: false,
              motivo,
              archivo: 'config_evolucion.json',
              cambio: {}
            });
          }
        }
      }
    } catch (e) {}

    return {
      conciencia: {
        generacion: c.generacion,
        mejor_proveedor: c.mejor_proveedor,
        mejor_peso: c.mejor_peso,
        umbral: c.umbral_calidad,
        prompts_gen: c.prompts_generacion,
        _setun: c._setun || null,
        _full: c
      },
      acciones,
      timestamp: new Date().toISOString()
    };
  };

  EvoGlobal.agenteActuar = async function (plan, opts = {}) {
    const auto = opts.auto === true;
    if (!plan || !plan.acciones || plan.acciones.length === 0) return { aplicadas: 0, detalle: [], requiereConfirmacion: [] };
    const last = parseInt(localStorage.getItem('evo_agente_last') || '0', 10);
    if (Date.now() - last < COOLDOWN_MS) {
      return { aplicadas: 0, detalle: ['Cooldown activo (1h)'], requiereConfirmacion: [] };
    }
    const detalle = [];
    const requiereConfirmacion = [];
    let aplicadas = 0;
    for (const accion of plan.acciones) {
      if (!RUTAS.includes(accion.archivo)) { detalle.push(`⛔ Ruta no permitida: ${accion.archivo}`); continue; }
      if (!accion.seguro && auto) { requiereConfirmacion.push(accion); continue; }
      try {
        const actual = await EvoGlobal.leerArchivo(accion.archivo);
        const nuevo = { ...actual, ...accion.cambio };
        await EvoGlobal.proponerCambio(accion.archivo, nuevo, `🤖 Agente: ${accion.motivo}`);
        detalle.push(`✅ ${accion.tipo}: ${accion.motivo}`);
        aplicadas++;
      } catch (e) { detalle.push(`❌ ${accion.tipo}: ${e.message}`); }
    }
    if (aplicadas > 0) { try { localStorage.setItem('evo_agente_last', Date.now().toString()); } catch (e) {} }
    return { aplicadas, detalle, requiereConfirmacion };
  };

  console.log("[evo-global] definiendo agenteCiclo");
  
  // v1.0.37: registrar pasos de Auto-Evolución (Agent-Reach, WASM, IA, Setun)
  window.EVO_PASOS = window.EVO_PASOS || [];
  EvoGlobal.registrarPaso = function(nombre, resultado, ms) {
    try {
      window.EVO_PASOS.push({ nombre, resultado, ms: ms || 0, ts: new Date().toISOString() });
      if (window.EVO_PASOS.length > 20) window.EVO_PASOS = window.EVO_PASOS.slice(-20);
    } catch (e) {}
  };
  EvoGlobal.limpiarPasos = function() { window.EVO_PASOS = []; };

// v1.0.62: validación local de JSON (evita corromper KV si el payload no es válido)
function validarPayloadEstado(payload) {
  try {
    const obj = typeof payload === 'string' ? JSON.parse(payload) : payload;
    if (!obj || typeof obj !== 'object') return { ok: false, motivo: 'no-object' };
    if (obj.agente_log && !Array.isArray(obj.agente_log)) {
      return { ok: false, motivo: 'agente_log-not-array' };
    }
    return { ok: true, data: obj };
  } catch (e) {
    return { ok: false, motivo: e.message };
  }
}

EvoGlobal.cerrarCiclo = async function(runId, pasosFinales) {
  console.log('[agente] cerrarCiclo llamado:', runId, 'pasos:', (pasosFinales || []).length);
  try {
    if (!runId) return;
    const ahora = Date.now();
    const backoffHasta = parseInt(localStorage.getItem('evo_kv_backoff_hasta') || '0', 10);
    if (ahora < backoffHasta) return;

    const estado = await EvoGlobal.leerEstado();
    if (!estado || !Array.isArray(estado.agente_log) || estado.agente_log.length === 0) return;

    const idx = estado.agente_log.findIndex(e => e && e.ts === runId);
    const actual = idx !== -1 ? estado.agente_log[idx] : estado.agente_log[estado.agente_log.length - 1];
    if (!actual) return;

    const pasosActuales = Array.isArray(actual.pasos) ? actual.pasos : [];
    const entrantes = Array.isArray(pasosFinales) ? pasosFinales : [];
    // v1.0.63: dedup por nombre (quedarse con el último ts/resultado)
    const porNombre = new Map();
    for (const p of [...pasosActuales, ...entrantes]) {
      if (!p) continue;
      const key = p.nombre || '';
      if (!key) continue;
      const prev = porNombre.get(key);
      if (!prev || (p.ts && (!prev.ts || p.ts > prev.ts))) {
        porNombre.set(key, p);
      }
    }
    const pasosMerged = Array.from(porNombre.values());

    actual.pasos = pasosMerged.slice(-10);

    // v1.0.62: validar antes de escribir (evita corromper KV)
    const _val = validarPayloadEstado(estado);
    if (!_val.ok) {
      console.warn('[agente] cerrarCiclo: payload inválido, no se escribe:', _val.motivo);
      return;
    }
    await EvoGlobal.escribirArchivo('evolution_state.json', estado, '🤖 Agente: cierre de ciclo');
    localStorage.setItem('evo_last_state_write', Date.now().toString());
    localStorage.setItem('evo_last_log_ciclo', String(actual.ts || runId));
    localStorage.removeItem('evo_kv_backoff_hasta');
  } catch (e) {
    console.warn('[agente] cerrarCiclo falló:', e.message, e.stack);
  }
};

EvoGlobal.agenteCiclo = async function (opts = {}) {
    const plan = await EvoGlobal.agentePensar();
    const resultado = await EvoGlobal.agenteActuar(plan, opts);
    const registro = {
      ts: new Date().toISOString(),
      plan: plan.acciones.map(a => ({ tipo: a.tipo, motivo: a.motivo, seguro: a.seguro, archivo: a.archivo })),
      resultado
    };
    try {
      const estado = await EvoGlobal.leerEstado();
      if (estado) {
        estado.historial = estado.historial || [];
        let setunActual = (plan.conciencia && plan.conciencia._setun) ? plan.conciencia._setun : null;
        if (!setunActual && typeof EvoGlobal.setunEvaluar === 'function') {
          const fullC = (plan.conciencia && plan.conciencia._full) ? plan.conciencia._full : plan.conciencia;
          if (fullC) setunActual = EvoGlobal.setunEvaluar(fullC);
          if (!setunActual && typeof EvoGlobal.consciencia === 'function') {
            try {
              const conscienciaCompleta = await EvoGlobal.consciencia();
              setunActual = EvoGlobal.setunEvaluar(conscienciaCompleta);
            } catch (e) {}
          }
        }
        estado.historial.push({ gen: estado.generacion, ts: registro.ts, agente: registro.plan, setun: setunActual });
        estado.historial = estado.historial.slice(-20);
        estado.agente_log = estado.agente_log || [];
        estado.agente_log.push({ ts: new Date().toISOString(), accion: plan.acciones.map(a => a.tipo), resultado, pasos: (window.EVO_PASOS || []).slice(-10) });
        estado.agente_log = estado.agente_log.slice(-20);
        if (setunActual) {
          estado.agente_setun = {
            señales: setunActual.señales,
            suma: setunActual.suma,
            estado: setunActual.estado,
            tendencia: setunActual.tendencia,
            ultima_ejecucion: registro.ts
          };
        }
        // Reactivado con throttle 60s + backoff 429 (evita saturar KV)
        if (resultado && resultado.aplicadas > 0) {
          const ahora = Date.now();
          const backoffHasta = parseInt(localStorage.getItem('evo_kv_backoff_hasta') || '0', 10);
          const lastWrite = parseInt(localStorage.getItem('evo_last_state_write') || '0', 10);
          // v1.0.58: forzar escritura si hay un ciclo nuevo con pasos nuevos
          const cicloKey = String(registro.ts || '');
          const ultimoCicloPersistido = localStorage.getItem('evo_last_log_ciclo') || '';
          const hayLogNuevo = Boolean(cicloKey && cicloKey !== ultimoCicloPersistido);
          if (ahora < backoffHasta) {
            console.log('[agente] escribirArchivo omitido (backoff 429 activo hasta ' + new Date(backoffHasta).toISOString() + ')');
          } else if (!hayLogNuevo && ahora - lastWrite < 30000) {
            console.log('[agente] escribirArchivo omitido (throttle 30s)');
          } else {
            try {
              if (opts && opts.auto === true) {
      window.EVO_CICLO_ACTUAL = registro.ts;
      console.log('[agente] auto-evolución: agente_log registrado, pendiente de cerrarCiclo');
    }
    if (!opts || opts.auto !== true) {
      await EvoGlobal.escribirArchivo('evolution_state.json', estado, '🤖 Agente: registro de decisión');
    }
              localStorage.setItem('evo_last_state_write', ahora.toString());
              if (cicloKey) localStorage.setItem('evo_last_log_ciclo', cicloKey);
              localStorage.removeItem('evo_kv_backoff_hasta');
            } catch (e) {
              console.warn('[agente] escribirArchivo falló:', e.message);
              if (String(e.message || e).includes('429')) {
                localStorage.setItem('evo_kv_backoff_hasta', (ahora + 10 * 60 * 1000).toString());
                console.warn('[agente] backoff 429 activado 10 min');
              }
            }
          }
        }
      }
    } catch (e) {}
    try {
      const log = JSON.parse(localStorage.getItem('evo_agente_log') || '[]');
      log.push({ ts: Date.now(), accion: plan.acciones.map(a => a.tipo), resultado });
      localStorage.setItem('evo_agente_log', JSON.stringify(log.slice(-20)));
    } catch (e) {}
    return registro;
  };

  EvoGlobal.proponerCambio = async function (archivo, contenido, mensaje) {
    return await escribirArchivo(archivo, contenido, mensaje);
  };

  // ═══════════════════════════════════════════════════════════
  // 🧠 SETUN RAZONADOR TERNARIO + EMA
  // ═══════════════════════════════════════════════════════════
  const SEÑALES_SETUN = [
    (c) => (c.umbral_calidad > 0.9) ? -1 : (c.umbral_calidad < 0.6) ? -1 : 1,
    (c) => (c.prompts_generacion > 3) ? 1 : (c.prompts_generacion < 1) ? -1 : 0,
    (c) => (c.mejor_peso > 0.9) ? 1 : (c.mejor_peso < 0.5) ? -1 : 0,
    (c) => (c.generacion > 10) ? 1 : 0,
    (c) => (c.historial && c.historial.length > 5) ? 1 : 0,
    (c) => (c.proveedor_stats && Object.keys(c.proveedor_stats).length > 3) ? 1 : 0,
    (c) => (c.pesos && Object.values(c.pesos).filter(p => p > 0.5).length > 1) ? 1 : 0,
    (c) => (c.proveedores_prioritarios && c.proveedores_prioritarios.length > 0) ? 1 : 0,
    (c) => (c.umbral_calidad > 0.75) ? 0 : -1,
    (c) => (c.max_palabras > 1000) ? -1 : 1,
    (c) => (c.ultima_evolucion) ? 1 : 0,
    (c) => (c.historial && c.historial.length > 0 && c.historial[c.historial.length-1].agente) ? 1 : 0,
    (c) => (c.historial && c.historial.length > 0 && c.historial[c.historial.length-1].agente && c.historial[c.historial.length-1].agente.length > 0) ? 1 : 0,
    (c) => (c.mejor_proveedor === 'Agent-Reach-Fallback') ? 1 : 0,
    (c) => (c.mejor_proveedor === 'Mistral AI') ? 1 : 0
  ];

  EvoGlobal.setunEvaluar = function (consciencia) {
    const señales = SEÑALES_SETUN.map(fn => {
      try { return fn(consciencia); } catch (e) { return 0; }
    });
    const suma = señales.reduce((a, b) => a + b, 0);
    const estado = suma > 0 ? 1 : suma < 0 ? -1 : 0;
    const tendencia = estado > 0 ? 'Creciente' : estado < 0 ? 'Decreciente' : 'Estable';
    return { señales, suma, estado, tendencia };
  };

  EvoGlobal.setunEMA = function (señalesActuales, señalesPrevias, alpha = 0.3) {
    if (!señalesPrevias || señalesPrevias.length !== señalesActuales.length) return señalesActuales;
    return señalesActuales.map((s, i) => Math.round(alpha * s + (1 - alpha) * señalesPrevias[i]));
  };

  EvoGlobal.setunGuardar = async function (señales, estado, tendencia) {
    try {
      const e = await EvoGlobal.leerEstado();
      if (!e) return;
      const ema = EvoGlobal.setunEMA(señales, e.agente_setun && e.agente_setun.señales_ema);
      e.agente_setun = {
        señales: señales,
        señales_ema: ema,
        suma: señales.reduce((a, b) => a + b, 0),
        estado: estado,
        tendencia: tendencia,
        ultima_ejecucion: new Date().toISOString()
      };
      // Acumular en EVO_PENDIENTE
      window.EVO_PENDIENTE = window.EVO_PENDIENTE || {};
      window.EVO_PENDIENTE.agente_setun = {
        señales: señales,
        señales_ema: ema,
        suma: señales.reduce((a, b) => a + b, 0),
        estado: estado,
        tendencia: tendencia,
        ultima_ejecucion: new Date().toISOString()
      };
      programarFlush();
    } catch (e) {}
  };

  // ═══════════════════════════════════════════════════════════
  // 🔌 AGENT-REACH GLOBAL
  // ═══════════════════════════════════════════════════════════
  EvoGlobal.buscarAgentReach = async function (tema) {
    const t = encodeURIComponent(tema || 'Ecuador');
    const t0 = Date.now();
    const resultados = await Promise.allSettled([
      fetch(`https://api.github.com/search/repositories?q=${t}&per_page=5`).then(r => r.json()).then(d => (d.items || []).map(i => ({ titulo: i.full_name, resumen: i.description || '', fuente: 'GitHub', api: 'GitHub', url: i.html_url, fecha: new Date(i.updated_at || Date.now()).toLocaleDateString('es-ES') }))).catch(() => []),
      fetch(`https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${t}&format=json&origin=*&srlimit=5`).then(r => r.json()).then(d => (d.query?.search || []).map(i => ({ titulo: i.title, resumen: i.snippet || '', fuente: 'Wikipedia', api: 'Wikipedia', url: 'https://es.wikipedia.org/wiki/' + encodeURIComponent(i.title), fecha: new Date().toLocaleDateString('es-ES') }))).catch(() => []),
      fetch(`https://hn.algolia.com/api/v1/search?query=${t}&hitsPerPage=10`).then(r => r.json()).then(d => (d.hits || []).map(i => ({ titulo: i.title || i.story_title, resumen: (i.story_text || '').substring(0, 200), fuente: 'Hacker News', api: 'Hacker News', url: i.url, fecha: new Date(i.created_at).toLocaleDateString('es-ES') }))).catch(() => [])
    ]);
    const noticias = [].concat(...resultados.map(r => r.value || []));
    const ms = Date.now() - t0;
    if (window.EvoGlobal) {
      try { await EvoGlobal.registrarExito('Agent-Reach', true, ms); } catch (e) {}
    }
    return { noticias, ms, total: noticias.length };
  };

  // ═══════════════════════════════════════════════════════════
  // 📊 CONCIENCIA DEL SISTEMA (widget)
  // ═══════════════════════════════════════════════════════════
  EvoGlobal.montarWidget = function () {
    if (document.getElementById('evo-pill')) return;
    const el = document.createElement('div');
    el.id = 'evo-pill';
    el.style.cssText = 'position:fixed;bottom:10px;left:10px;z-index:99999;background:#0f172a;color:#a7f3d0;padding:8px 12px;border-radius:16px;font-family:Inter,sans-serif;font-size:11px;line-height:1.4;box-shadow:0 4px 12px rgba(0,0,0,.35);border:1px solid #10b981;max-width:260px;cursor:pointer;';
    el.innerHTML = '🧬 <span id="evo-gen">…</span> · ⚡ <span id="evo-top">…</span><br><span id="evo-meta" style="opacity:.75;">Cargando conciencia…</span>';
    el.title = 'Haz clic para ver la conciencia completa del sistema';
    el.onclick = async () => {
      const c = await EvoGlobal.consciencia();
      alert(JSON.stringify(c, null, 2));
    };
    document.body.appendChild(el);
    (async () => {
      const c = await EvoGlobal.consciencia();
      document.getElementById('evo-gen').textContent = 'Gen ' + c.generacion;
      document.getElementById('evo-top').textContent = c.mejor_proveedor ? `${c.mejor_proveedor} ${c.mejor_peso}` : '—';
      const meta = document.getElementById('evo-meta');
      meta.textContent = `última: ${c.ultima_evolucion ? new Date(c.ultima_evolucion).toLocaleString('es-ES') : '—'} · umbral ${c.umbral_calidad ?? '—'}`;
    })();
  };

  // ═══════════════════════════════════════════════════════════
  // 🤖 MODO AUTÓNOMO
  // ═══════════════════════════════════════════════════════════
  EvoGlobal.autonomoActivo = function () {
    try { return localStorage.getItem('evo_autonomo') !== 'false'; } catch (e) { return true; }
  };
  EvoGlobal.setAutonomo = function (activo) {
    try { localStorage.setItem('evo_autonomo', activo ? 'true' : 'false'); } catch (e) {}
  };

  function _puedeActuarAutonomo() {
    try {
      const log = JSON.parse(localStorage.getItem('evo_agente_log') || '[]');
      const ahora = Date.now();
      const ultimaHora = log.filter(l => ahora - l.ts < 3600000).length;
      const ultimoDia = log.filter(l => ahora - l.ts < 86400000).length;
      return ultimaHora < 1 && ultimoDia < 5;
    } catch (e) { return true; }
  }

  function _registrarBitacora(accion, resultado) {
    try {
      const log = JSON.parse(localStorage.getItem('evo_agente_log') || '[]');
      log.push({ ts: Date.now(), accion, resultado });
      localStorage.setItem('evo_agente_log', JSON.stringify(log.slice(-20)));
    } catch (e) {}
    try {
      if (typeof EvoGlobal.leerEstado === 'function') {
        EvoGlobal.leerEstado().then(estado => {
          if (!estado) return;
          estado.agente_log = estado.agente_log || [];
          estado.agente_log.push({ ts: new Date().toISOString(), accion, resultado });
          estado.agente_log = estado.agente_log.slice(-20);
          // EvoGlobal.escribirArchivo('evolution_state.json', estado, '🤖 Bitácora del agente autónomo'); // DESACTIVADO: 429 KV
        });
      }
    } catch (e) {}
  }

  EvoGlobal.iniciarAutoMonitor = function () {
    if (EvoGlobal._autoMonitorActivo) return;
    EvoGlobal._autoMonitorActivo = true;
    setInterval(async () => {
      if (!EvoGlobal.autonomoActivo()) return;
      if (!_puedeActuarAutonomo()) return;
      try {
        const plan = await EvoGlobal.agentePensar();
        const autoActions = (plan.acciones || []).filter(a => a.seguro === true);
        if (autoActions.length === 0) return;
        const res = await EvoGlobal.agenteCiclo({ auto: true });
        _registrarBitacora(autoActions.map(a => a.tipo), res.resultado);
        console.log('🤖 Auto-monitor: acciones AUTO ejecutadas:', autoActions.map(a => a.tipo));
      } catch (e) {}
    }, 5 * 60 * 1000);
  };

  EvoGlobal.agenteBitacora = function () {
    try { return JSON.parse(localStorage.getItem('evo_agente_log') || '[]'); } catch (e) { return []; }
  };
  console.log("[evo-global] FIN");
})();
