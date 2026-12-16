// ═══════════════════════════════════════════════════════════
// 🧬 EVO GLOBAL — Autoevolución compartida para todas las webs
// ═══════════════════════════════════════════════════════════
(function () {
  const WORKER_URL = "https://tiny-shape-8e6e.odandoolugan.workers.dev";
  const STATE_URL  = "https://raw.githubusercontent.com/odandoolugan-cmd/Periodico-/main/evolution_state.json";

  async function leerEstado() {
    try {
      const r = await fetch(STATE_URL + "?t=" + Date.now());
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { return null; }
  }

  async function escribirEstado(estado, mensaje) {
    const r = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contenido: JSON.stringify(estado, null, 2),
        mensaje: mensaje || "Autoevolucion global"
      })
    });
    if (!r.ok) throw new Error("Worker HTTP " + r.status);
    return await r.json();
  }

  async function evolucionar() {
    let estado = await leerEstado();
    if (!estado || !estado.version) {
      estado = { version: 1, generacion: 0, ultima_evolucion: null, proveedor_stats: {}, pesos: {}, historial: [] };
    }
    estado.generacion = (estado.generacion || 0) + 1;
    estado.ultima_evolucion = new Date().toISOString();
    estado.historial = (estado.historial || []).slice(-20);
    estado.historial.push({ gen: estado.generacion, ts: estado.ultima_evolucion });
    await escribirEstado(estado, "Autoevolucion global gen " + estado.generacion);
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
    await escribirEstado(estado, "Autoevolucion: peso actualizado " + proveedor);
    return estado;
  }

  window.EvoGlobal = { leerEstado, escribirEstado, evolucionar, registrarExito };
})();
