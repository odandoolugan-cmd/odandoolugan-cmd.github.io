// 🧬 NÚCLEO GLOBAL: SETUN 1958 + BITNET (Para todas las páginas)
(function() {
    console.log("🧬 Núcleo Global cargado. Setun + BitNet listos.");

    // 1. LÓGICA TERNARIA (SETUN 1958)
    window.SetunCore = {
        ternario: function(valor, bajo, alto) {
            if (valor <= bajo) return -1; // Negativo
            if (valor >= alto) return 1;  // Positivo
            return 0;                     // Neutro (El estado de la Setun)
        },
        filtroAnalogico: function(signals) {
            if (!signals || signals.length === 0) return 0;
            const avg = signals.reduce((a, b) => a + b, 0) / signals.length;
            if (avg > 0.33) return 1;
            if (avg < -0.33) return -1;
            return 0;
        },
        inferencia: function(datos) {
            // Datos esperados: { v1, v2, v3, v4 }
            let capa1 = [];
            if (datos.v1 !== undefined) capa1.push(this.ternario(datos.v1, 30, 70));
            if (datos.v2 !== undefined) capa1.push(this.ternario(datos.v2, 30, 70));
            if (datos.v3 !== undefined) capa1.push(this.ternario(datos.v3, 30, 70));
            if (datos.v4 !== undefined) capa1.push(this.ternario(datos.v4, 30, 70));
            
            const resultado = this.filtroAnalogico(capa1);
            let decision = "MANTENER (0)", color = "#f59e0b";
            if (resultado === 1) { decision = "POSITIVO (1)"; color = "#10b981"; }
            else if (resultado === -1) { decision = "NEGATIVO (-1)"; color = "#ef4444"; }
            
            return { valor: resultado, decision, color, senales: capa1 };
        }
    };

    // 2. RED NEURONAL (BITNET)
    window.BitNetCore = {
        evaluar: function(datos) {
            // Datos esperados: { v1, v2, v3, v4, v5 }
            const input = [
                datos.v1 > 80 ? 1 : (datos.v1 < 50 ? -1 : 0),
                datos.v2 > 80 ? 1 : (datos.v2 < 50 ? -1 : 0),
                datos.v3 > 80 ? 1 : (datos.v3 < 50 ? -1 : 0),
                datos.v4 > 80 ? 1 : (datos.v4 < 50 ? -1 : 0),
                datos.v5 > 80 ? 1 : (datos.v5 < 50 ? -1 : 0)
            ];
            
            // Suma ponderada simple
            const suma = input.reduce((a, b) => a + b, 0);
            
            let clase = "NEUTRO", color = "#f59e0b", nivel = 3;
            if (suma >= 3) { clase = "ÉLITE"; color = "#10b981"; nivel = 5; }
            else if (suma >= 1) { clase = "DESTACADO"; color = "#3b82f6"; nivel = 4; }
            else if (suma <= -3) { clase = "DESCARTE"; color = "#ef4444"; nivel = 1; }
            else if (suma <= -1) { clase = "RIESGO"; color = "#f97316"; nivel = 2; }
            
            return { clase, color, nivel, suma, input };
        }
    };

    // 3. INYECCIÓN AUTOMÁTICA EN LA PÁGINA
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(function() {
            // Buscamos un contenedor principal (puede variar por página)
            const container = document.querySelector('main') || document.querySelector('.container') || document.body;
            if (!container) return;

            // Creamos el panel visual
            const panel = document.createElement('div');
            panel.id = 'nucleo-global-panel';
            panel.style.cssText = `
                margin-top: 20px; padding: 15px; border-radius: 10px;
                background: rgba(15, 23, 42, 0.9); border: 2px solid #8b5cf6;
                font-family: 'Courier New', monospace; color: #ecfdf5;
                box-shadow: 0 0 20px rgba(139, 92, 246, 0.3);
            `;

            // Simulamos datos genéricos basados en el título de la página
            const titulo = document.title || "Página sin título";
            const seed = titulo.length;
            const v1 = 50 + (seed % 50); // 50-100
            const v2 = 50 + ((seed * 2) % 50);
            const v3 = 50 + ((seed * 3) % 50);
            const v4 = 50 + ((seed * 4) % 50);
            const v5 = 50 + ((seed * 5) % 50);

            // Ejecutamos Setun y BitNet
            const setun = window.SetunCore.inferencia({ v1, v2, v3, v4 });
            const bitnet = window.BitNetCore.evaluar({ v1, v2, v3, v4, v5 });

            panel.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                    <span style="font-size:0.8rem; color:#94a3b8; text-transform:uppercase;">🧬 NÚCLEO SETUN 1958 + BITNET</span>
                    <span style="font-size:0.6rem; color:#8b5cf6;">■ ONLINE</span>
                </div>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
                    <div style="background:rgba(0,0,0,0.3); padding:8px; border-radius:6px;">
                        <div style="font-size:0.6rem; color:#94a3b8;">SETUN (TERNARIO)</div>
                        <div style="font-size:1rem; font-weight:bold; color:${setun.color};">${setun.decision}</div>
                        <div style="font-size:0.55rem; color:#64748b;">Señales: [${setun.senales.join(' | ')}]</div>
                    </div>
                    <div style="background:rgba(0,0,0,0.3); padding:8px; border-radius:6px;">
                        <div style="font-size:0.6rem; color:#94a3b8;">BITNET (RED NEURONAL)</div>
                        <div style="font-size:1rem; font-weight:bold; color:${bitnet.color};">${bitnet.clase} (Nivel ${bitnet.nivel})</div>
                        <div style="font-size:0.55rem; color:#64748b;">Vector: [${bitnet.input.join(' | ')}]</div>
                    </div>
                </div>
                <div style="margin-top:10px; font-size:0.55rem; color:#64748b; border-top:1px solid #334155; padding-top:6px;">
                    📍 Página: ${titulo}
                </div>
            `;

            // Lo insertamos después del primer título h1 o al principio del contenedor
            const h1 = container.querySelector('h1');
            if (h1) {
                h1.parentNode.insertBefore(panel, h1.nextSibling);
            } else {
                container.prepend(panel);
            }
            console.log("🧬 Panel del Núcleo Global inyectado.");
        }, 1500);
    });
})();
