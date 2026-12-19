// ═══════════════════════════════════════════════════════════
// 🧬 EVO GLOBAL — Autoevolución compartida para todas las webs
// ═══════════════════════════════════════════════════════════
(function () {
  const WORKER_URL = "https://tiny-shape-8e6e.odandoolugan.workers.dev";
  const RAW_BASE = "https://raw.githubusercontent.com/odandoolugan-cmd/Periodico-/main/";

  async function leerArchivo(nombre) {
    try {
      const r = await fetch(RAW_BASE + nombre + "?t=" + Date.now());
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { return null; }
  }

  async function escribirArchivo(nombre, contenido, mensaje) {
    const r = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        archivo: nombre,
        contenido: JSON.stringify(contenido, null, 2),
        mensaje: mensaje || ("Autoevolucion " + nombre)
      })
    });
    if (!r.ok) throw new Error("Worker HTTP " + r.status);
    return await r.json();
  }

  async function leerEstado() { return leerArchivo("evolution_state.json"); }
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
    await escribirArchivo("evolution_state.json", estado, "Autoevolucion global gen " + estado.generacion);
    // 🤖 Agente autoevolutivo automático (solo acciones AUTO)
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
    await escribirArchivo("evolution_state.json", estado, "Autoevolucion: peso actualizado " + proveedor);
    return estado;
  }

  async function proponerCambio(archivo, contenido, mensaje) {
    const PERMITIDOS = ["config_evolucion.json", "prompts.json", "weights.json", "evolution_state.json"];
    if (!PERMITIDOS.includes(archivo)) throw new Error("Archivo no permitido: " + archivo);
    return await escribirArchivo(archivo, contenido, mensaje);
  }

  window.EvoGlobal = {
    leerEstado,
    leerArchivo,
    escribirArchivo,
    obtenerConfig,
    evolucionar,
    registrarExito,
    reportarProveedor: registrarExito,
    proponerCambio
  };
})();

// ═══════════════════════════════════════════════════════════
// 🔌 AGENT-REACH GLOBAL (para cualquier web)
// ═══════════════════════════════════════════════════════════
(function () {
  if (!window.EvoGlobal) return;
  const AR = {
    async buscar(tema) {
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
    }
  };
  window.EvoGlobal.buscarAgentReach = AR.buscar;
})();

// ═══════════════════════════════════════════════════════════
// 🧠 CONCIENCIA DEL SISTEMA (self-awareness)
// ═══════════════════════════════════════════════════════════
(function () {
  if (!window.EvoGlobal) return;

  EvoGlobal.consciencia = async function () {
    const e = await EvoGlobal.leerEstado();
    const c = await EvoGlobal.obtenerConfig();
    const p = await EvoGlobal.leerArchivo("prompts.json");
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
      historial: historial
    };
  };

  // Widget flotante de conciencia (para todas las webs)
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
})();

// ═══════════════════════════════════════════════════════════
// 🤖 AGENTE AUTOVOLUTIVO (Capa 3)
// Lee conciencia → decide → actúa (whitelist) → verifica → registra
// ═══════════════════════════════════════════════════════════
(function () {
  if (!window.EvoGlobal) return;

  const RUTAS = ['config_evolucion.json', 'prompts.json', 'weights.json', 'evolution_state.json'];
  const COOLDOWN_MS = 60 * 60 * 1000; // 1 hora

  function _puedeActuar() {
    const last = parseInt(localStorage.getItem('evo_agente_last') || '0', 10);
    return Date.now() - last > COOLDOWN_MS;
  }
  function _marcarActuado() {
    try { localStorage.setItem('evo_agente_last', Date.now().toString()); } catch (e) {}
  }

  // 🧠 Pensar: devuelve plan de acciones basado en conciencia
  EvoGlobal.agentePensar = async function () {
    const c = await EvoGlobal.consciencia();
    const acciones = [];

    // Regla 1: reordenar proveedores prioritarios si fallback es más fuerte
    const pesos = c.pesos || {};
    const top = Object.entries(pesos).sort((a, b) => b[1] - a[1])[0] || ['—', 0];
    if (top[0] && top[0] !== 'Agent-Reach-Fallback' && pesos['Agent-Reach-Fallback'] > 0.9) {
      acciones.push({
        tipo: 'reordenar_proveedores',
        motivo: 'Agent-Reach-Fallback tiene peso alto y no es prioritario',
        archivo: 'config_evolucion.json',
        cambio: { proveedoresPrioritarios: ['Agent-Reach-Fallback', ...(c.proveedores_prioritarios || []).filter(p => p !== 'Agent-Reach-Fallback')] }
      });
    }

    // Regla 2: umbral de calidad demasiado alto con análisis cortos
    if ((c.umbral_calidad ?? 0.75) > 0.9) {
      acciones.push({
        tipo: 'bajar_umbral',
        motivo: 'umbralCalidad > 0.9 puede filtrar demasiado',
        archivo: 'config_evolucion.json',
        cambio: { umbralCalidad: 0.80 }
      });
    }

    // Regla 3: umbral demasiado bajo con calidad alta
    if ((c.umbral_calidad ?? 0.75) < 0.6) {
      acciones.push({
        tipo: 'subir_umbral',
        motivo: 'umbralCalidad < 0.6 puede permitir análisis de baja calidad',
        archivo: 'config_evolucion.json',
        cambio: { umbralCalidad: 0.75 }
      });
    }

    // Regla 4: prompts estancados (misma generación en últimas 5)
    if ((c.prompts_generacion ?? 1) <= 2 && c.historial && c.historial.length >= 5) {
      acciones.push({
        tipo: 'mejorar_prompts',
        motivo: 'prompts sin evolución en últimas 5 generaciones',
        archivo: 'prompts.json',
        cambio: { generacion: (c.prompts_generacion || 1) + 1 }
      });
    }

    return {
      conciencia: {
        generacion: c.generacion,
        mejor_proveedor: c.mejor_proveedor,
        mejor_peso: c.mejor_peso,
        umbral: c.umbral_calidad,
        prompts_gen: c.prompts_generacion,
        _setun: c._setun || null
      },
      acciones,
      timestamp: new Date().toISOString()
    };
  };

  // ⚡ Actuar: ejecuta las acciones del plan
  EvoGlobal.agenteActuar = async function (plan) {
    if (!plan || !plan.acciones || plan.acciones.length === 0) return { aplicadas: 0, detalle: [] };
    if (!_puedeActuar()) {
      return { aplicadas: 0, detalle: ['Cooldown activo: no se actúa hasta pasar 1 hora'] };
    }

    const detalle = [];
    let aplicadas = 0;

    for (const accion of plan.acciones) {
      if (!RUTAS.includes(accion.archivo)) {
        detalle.push(`⛔ Ruta no permitida: ${accion.archivo}`);
        continue;
      }
      try {
        // Leer archivo actual y fusionar cambio
        const actual = await EvoGlobal.leerArchivo(accion.archivo);
        const nuevo = { ...actual, ...accion.cambio };
        await EvoGlobal.proponerCambio(accion.archivo, nuevo, `🤖 Agente: ${accion.motivo}`);
        detalle.push(`✅ ${accion.tipo}: ${accion.motivo}`);
        aplicadas++;
      } catch (e) {
        detalle.push(`❌ ${accion.tipo}: ${e.message}`);
      }
    }

    if (aplicadas > 0) _marcarActuado();
    return { aplicadas, detalle };
  };

  // 🔁 Ciclo completo: pensar → actuar → registrar
  EvoGlobal.agenteCiclo = async function () {
    const plan = await EvoGlobal.agentePensar();
    const resultado = await EvoGlobal.agenteActuar(plan);
    const registro = {
      ts: new Date().toISOString(),
      plan: plan.acciones.map(a => ({ tipo: a.tipo, motivo: a.motivo, archivo: a.archivo })),
      resultado
    };
    // Guardar registro en evolution_state.json (historial)
    try {
      const estado = await EvoGlobal.leerEstado();
      if (estado) {
        estado.historial = estado.historial || [];
        estado.historial.push({ gen: estado.generacion, ts: registro.ts, agente: registro.plan });
        estado.historial = estado.historial.slice(-20);
        await EvoGlobal.escribirArchivo('evolution_state.json', estado, '🤖 Agente autoevolutivo: registro de decisión');
      }
    } catch (e) {}
    // Registrar en agente_log (localStorage)
    try {
      const log = JSON.parse(localStorage.getItem('evo_agente_log') || '[]');
      log.push({ ts: Date.now(), accion: plan.acciones.map(a => a.tipo), resultado });
      localStorage.setItem('evo_agente_log', JSON.stringify(log.slice(-20)));
    } catch (e) {}

    return registro;
  };
})();

// ═══════════════════════════════════════════════════════════
// 🤖 AGENTE AUTOVOLUTIVO (Capa 3) — Híbrido
// Cambios seguros: automáticos. Cambios importantes: requieren confirmación.
// ═══════════════════════════════════════════════════════════
(function () {
  if (!window.EvoGlobal) return;

  const RUTAS = ['config_evolucion.json', 'prompts.json', 'weights.json', 'evolution_state.json'];
  const COOLDOWN_MS = 60 * 60 * 1000;

  const esSeguro = (accion) => {
    // Cambios seguros: reordenar proveedores, registrar historial
    if (accion.tipo === 'reordenar_proveedores') return true;
    if (accion.tipo === 'corregir_umbral_extremo') return true;
    return false;
  };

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

    // Regla 4: Setun ternario (razonador de tendencia)
    try {
      if (typeof EvoGlobal.setunEvaluar === 'function') {
        const setun = EvoGlobal.setunEvaluar(c);
        c._setun = setun;
        // Si estado +1 (creciente) y umbral < 0.80 → subir umbral
        if (setun.estado === 1 && (c.umbral_calidad ?? 0.75) < 0.80) {
          acciones.push({
            tipo: 'subir_umbral_setun',
            seguro: false,
            motivo: 'Setun: estado +1 (creciente) → subir umbralCalidad a 0.80',
            archivo: 'config_evolucion.json',
            cambio: { umbralCalidad: 0.80 }
          });
        }
        // Si estado -1 (decreciente) y umbral > 0.70 → bajar umbral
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

    return {
      conciencia: {
        generacion: c.generacion,
        mejor_proveedor: c.mejor_proveedor,
        mejor_peso: c.mejor_peso,
        umbral: c.umbral_calidad,
        prompts_gen: c.prompts_generacion,
        _setun: c._setun || null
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
      if (!RUTAS.includes(accion.archivo)) {
        detalle.push(`⛔ Ruta no permitida: ${accion.archivo}`);
        continue;
      }
      if (!accion.seguro && !auto) {
        requiereConfirmacion.push(accion);
        continue;
      }
      if (!accion.seguro && auto) {
        requiereConfirmacion.push(accion);
        continue;
      }
      try {
        const actual = await EvoGlobal.leerArchivo(accion.archivo);
        const nuevo = { ...actual, ...accion.cambio };
        await EvoGlobal.proponerCambio(accion.archivo, nuevo, `🤖 Agente: ${accion.motivo}`);
        detalle.push(`✅ ${accion.tipo}: ${accion.motivo}`);
        aplicadas++;
      } catch (e) {
        detalle.push(`❌ ${accion.tipo}: ${e.message}`);
      }
    }

    if (aplicadas > 0) {
      try { localStorage.setItem('evo_agente_last', Date.now().toString()); } catch (e) {}
    }
    return { aplicadas, detalle, requiereConfirmacion };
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
        const setunActual = (plan.conciencia && plan.conciencia._setun) ? plan.conciencia._setun : null;
        estado.historial.push({ gen: estado.generacion, ts: registro.ts, agente: registro.plan, setun: setunActual });
        estado.historial = estado.historial.slice(-20);
        if (setunActual) {
          estado.agente_setun = {
            señales: setunActual.señales,
            suma: setunActual.suma,
            estado: setunActual.estado,
            tendencia: setunActual.tendencia,
            ultima_ejecucion: registro.ts
          };
        }
        await EvoGlobal.escribirArchivo('evolution_state.json', estado, '🤖 Agente: registro de decisión');
      }
    } catch (e) {}
    return registro;
  };
})();

// ═══════════════════════════════════════════════════════════
// 🧠 SETUN RAZONADOR TERNARIO + EMA (integración agéntica)
// ═══════════════════════════════════════════════════════════
(function () {
  if (!window.EvoGlobal) return;

  // Matriz ternaria de 15 señales (tomada de setun_core.js)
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

  // Evaluar señales ternarias
  EvoGlobal.setunEvaluar = function (consciencia) {
    const señales = SEÑALES_SETUN.map(fn => {
      try { return fn(consciencia); } catch (e) { return 0; }
    });
    const suma = señales.reduce((a, b) => a + b, 0);
    const estado = suma > 0 ? 1 : suma < 0 ? -1 : 0;
    const tendencia = estado > 0 ? 'Creciente' : estado < 0 ? 'Decreciente' : 'Estable';
    return { señales, suma, estado, tendencia };
  };

  // EMA (Exponential Moving Average) de las señales
  EvoGlobal.setunEMA = function (señalesActuales, señalesPrevias, alpha = 0.3) {
    if (!señalesPrevias || señalesPrevias.length !== señalesActuales.length) {
      return señalesActuales;
    }
    return señalesActuales.map((s, i) => Math.round(alpha * s + (1 - alpha) * señalesPrevias[i]));
  };

  // Guardar señales Setun en evolution_state.json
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
      await EvoGlobal.escribirArchivo('evolution_state.json', e, '🧠 Setun: señales actualizadas');
    } catch (e) {}
  };
})();

// ═══════════════════════════════════════════════════════════
// 🤖 MODO AUTÓNOMO (auto-monitor + bitácora + rate limit)
// ═══════════════════════════════════════════════════════════
(function () {
  if (!window.EvoGlobal) return;

  // Interruptor (persistido en localStorage, por defecto activo)
  EvoGlobal.autonomoActivo = function () {
    try { return localStorage.getItem('evo_autonomo') !== 'false'; } catch (e) { return true; }
  };
  EvoGlobal.setAutonomo = function (activo) {
    try { localStorage.setItem('evo_autonomo', activo ? 'true' : 'false'); } catch (e) {}
  };

  // Rate limit: 1 cambio/hora, 5 cambios/día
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
    // También guardar en evolution_state.json (global)
    try {
      if (typeof EvoGlobal.leerEstado === 'function') {
        EvoGlobal.leerEstado().then(estado => {
          if (!estado) return;
          estado.agente_log = estado.agente_log || [];
          estado.agente_log.push({ ts: new Date().toISOString(), accion, resultado });
          estado.agente_log = estado.agente_log.slice(-20);
          EvoGlobal.escribirArchivo('evolution_state.json', estado, '🤖 Bitácora del agente autónomo');
        });
      }
    } catch (e) {}
  }

  // Auto-monitor: cada 5 minutos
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
    }, 5 * 60 * 1000); // 5 minutos
  };

  // Bitácora pública
  EvoGlobal.agenteBitacora = function () {
    try { return JSON.parse(localStorage.getItem('evo_agente_log') || '[]'); } catch (e) { return []; }
  };
})();
