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
