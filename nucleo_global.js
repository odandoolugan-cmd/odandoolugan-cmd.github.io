// 🧬 NÚCLEO GLOBAL V3.0: SETUN 1958 + BITNET + SINCRONIZACIÓN DOM + RADAR SVG
(function() {
    console.log("🧬 Núcleo Global V3.0 cargado. Sincronización profunda con el DOM.");

    // 1. LÓGICA TERNARIA (SETUN 1958)
    window.SetunCore = {
        ternario: function(valor, bajo, alto) {
            if (valor <= bajo) return -1;
            if (valor >= alto) return 1;
            return 0;
        },
        filtroAnalogico: function(signals) {
            if (!signals || signals.length === 0) return 0;
            const avg = signals.reduce((a, b) => a + b, 0) / signals.length;
            if (avg > 0.33) return 1;
            if (avg < -0.33) return -1;
            return 0;
        },
        inferencia: function(datos) {
                evaluarAnalisis: function(datos) {
            return this.inferencia(datos);
        },
                evaluarAnalisis: function(datos) {
            return this.inferencia(datos);
        },
            let capa1 = [];
            Object.values(datos).forEach(v => {
                if (typeof v === 'number') capa1.push(this.ternario(v, 30, 70));
            });
            if (capa1.length === 0) return { valor: 0, decision: "SIN DATOS", color: "#64748b", senales: [] };
            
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
            let input = [];
            Object.values(datos).forEach(v => {
                if (typeof v === 'number') {
                    input.push(v > 80 ? 1 : (v < 50 ? -1 : 0));
                }
            });
            if (input.length === 0) return { clase: "SIN DATOS", color: "#64748b", nivel: 0, suma: 0, input: [] };
            
            const suma = input.reduce((a, b) => a + b, 0);
            let clase = "NEUTRO", color = "#f59e0b", nivel = 3;
            if (suma >= 3) { clase = "ÉLITE"; color = "#10b981"; nivel = 5; }
            else if (suma >= 1) { clase = "DESTACADO"; color = "#3b82f6"; nivel = 4; }
            else if (suma <= -3) { clase = "DESCARTE"; color = "#ef4444"; nivel = 1; }
            else if (suma <= -1) { clase = "RIESGO"; color = "#f97316"; nivel = 2; }
            
            return { clase, color, nivel, suma, input };
        }
    };

    // 3. SINCRONIZACIÓN CON EL DOM DE CADA PÁGINA
    function obtenerDatosDelDOM() {
        const path = window.location.pathname.toLowerCase();
        let datos = {};
        let fuente = "Datos simulados";

        // Función auxiliar para contar elementos
        const count = (selector) => document.querySelectorAll(selector).length;
        // Función auxiliar para contar palabras en un selector
        const wordCount = (selector = 'body') => {
            const el = document.querySelector(selector);
            if (!el) return 0;
            return (el.innerText.match(/\b\w+\b/g) || []).length;
        };
        // Función auxiliar para medir longitud de texto
        const textLength = (selector) => {
            const el = document.querySelector(selector);
            return el ? el.innerText.length : 0;
        };

        // NEWTRAL (Análisis de noticias)
        if (path.includes('newtral')) {
            datos = {
                titulares: Math.min(100, count('h2, h3') * 10),
                longitud: Math.min(100, Math.floor(wordCount() / 50)),
                imagenes: Math.min(100, count('img') * 5),
                enlaces: Math.min(100, count('a') * 2)
            };
            fuente = "Análisis de noticias (DOM)";
        }
        // SOCIEDAD-
        else if (path.includes('sociedad')) {
            datos = {
                citas: Math.min(100, count('blockquote, .quote') * 15),
                filosofos: Math.min(100, count('li, .filosofo') * 3),
                longitud: Math.min(100, Math.floor(wordCount() / 50)),
                imagenes: Math.min(100, count('img') * 5)
            };
            fuente = "Análisis social (DOM)";
        }
        // NEXTMOON-AI
        else if (path.includes('nextmoon')) {
            datos = {
                secciones: Math.min(100, count('section, .card') * 10),
                longitud: Math.min(100, Math.floor(wordCount() / 50)),
                botones: Math.min(100, count('button') * 5),
                graficos: Math.min(100, count('canvas, svg') * 20)
            };
            fuente = "Análisis de IA (DOM)";
        }
        // LIDERAZGO
        else if (path.includes('liderazgo')) {
            datos = {
                secciones: Math.min(100, count('h2, h3') * 10),
                longitud: Math.min(100, Math.floor(wordCount() / 50)),
                listas: Math.min(100, count('ul, ol') * 10),
                imagenes: Math.min(100, count('img') * 5)
            };
            fuente = "Análisis de liderazgo (DOM)";
        }
        // ACADEMIA
        else if (path.includes('academia')) {
            datos = {
                articulos: Math.min(100, count('article, .paper') * 15),
                longitud: Math.min(100, Math.floor(wordCount() / 50)),
                formulas: Math.min(100, count('math, .formula') * 20),
                referencias: Math.min(100, count('cite, .ref') * 10)
            };
            fuente = "Análisis académico (DOM)";
        }
        // HUMANIZE-DEEP
        else if (path.includes('humanize')) {
            datos = {
                parrafos: Math.min(100, count('p') * 5),
                longitud: Math.min(100, Math.floor(wordCount() / 50)),
                listas: Math.min(100, count('li') * 3),
                negritas: Math.min(100, count('strong, b') * 5)
            };
            fuente = "Análisis de humanización (DOM)";
        }
        // RADIO-
        else if (path.includes('radio')) {
            datos = {
                reproductores: Math.min(100, count('audio, video') * 20),
                longitud: Math.min(100, Math.floor(wordCount() / 50)),
                botones: Math.min(100, count('button') * 5),
                listas: Math.min(100, count('ul, ol') * 10)
            };
            fuente = "Análisis de audio (DOM)";
        }
        // PRO-SCOUT
        else if (path.includes('pro-scout') || path.includes('scout')) {
            datos = {
                secciones: Math.min(100, count('.widget') * 10),
                tarjetas: Math.min(100, count('.player-card-big') * 20),
                botones: Math.min(100, count('button') * 5),
                longitud: Math.min(100, Math.floor(wordCount() / 50))
            };
            fuente = "Análisis de jugador (DOM)";
        }
        // ROOT
        else {
            datos = {
                secciones: Math.min(100, count('section, .card') * 10),
                longitud: Math.min(100, Math.floor(wordCount() / 50)),
                enlaces: Math.min(100, count('a') * 2),
                imagenes: Math.min(100, count('img') * 5)
            };
            fuente = "Página principal (DOM)";
        }

        return { datos, fuente };
    }

    // 4. GENERACIÓN DEL GRÁFICO DE RADAR SVG
    function generarRadarSVG(datos) {
        const keys = Object.keys(datos).slice(0, 5);
        const values = Object.values(datos).slice(0, 5);
        const cx = 60, cy = 60, radio = 40;
        const numEjes = keys.length;
        let puntos = '';
        let ejes = '';
        let etiquetas = '';

        keys.forEach((key, i) => {
            const angulo = (Math.PI * 2 * i) / numEjes - Math.PI / 2;
            const ratio = (values[i] || 0) / 100;
            const x = cx + Math.cos(angulo) * radio * ratio;
            const y = cy + Math.sin(angulo) * radio * ratio;
            puntos += `${x},${y} `;
            
            const xEje = cx + Math.cos(angulo) * radio;
            const yEje = cy + Math.sin(angulo) * radio;
            ejes += `M${cx},${cy} L${xEje},${yEje} `;
            
            const xLabel = cx + Math.cos(angulo) * (radio + 15);
            const yLabel = cy + Math.sin(angulo) * (radio + 15);
            etiquetas += `<text x="${xLabel}" y="${yLabel}" fill="#94a3b8" font-size="6" text-anchor="middle" dominant-baseline="middle">${key}</text>`;
        });

        return `
        <svg width="120" height="120" viewBox="0 0 120 120" style="background:rgba(0,0,0,0.2);border-radius:8px;">
            <path d="${ejes}" stroke="#334155" stroke-width="0.5" fill="none"/>
            <circle cx="${cx}" cy="${cy}" r="${radio * 0.25}" stroke="#334155" stroke-width="0.3" fill="none"/>
            <circle cx="${cx}" cy="${cy}" r="${radio * 0.5}" stroke="#334155" stroke-width="0.3" fill="none"/>
            <circle cx="${cx}" cy="${cy}" r="${radio * 0.75}" stroke="#334155" stroke-width="0.3" fill="none"/>
            <polygon points="${puntos}" fill="rgba(16,185,129,0.2)" stroke="#10b981" stroke-width="1.5"/>
            ${etiquetas}
        </svg>`;
    }

    // 5. INYECCIÓN DEL PANEL
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(function() {
            const container = document.querySelector('main') || document.querySelector('.container') || document.body;
            if (!container) return;

            const { datos, fuente } = obtenerDatosDelDOM();
            const setun = window.SetunCore.inferencia(datos);
            const bitnet = window.BitNetCore.evaluar(datos);
            const radarSVG = generarRadarSVG(datos);

            const panel = document.createElement('div');
            panel.id = 'nucleo-global-panel';
            panel.style.cssText = `
                margin-top: 20px; padding: 15px; border-radius: 10px;
                background: rgba(15, 23, 42, 0.95); border: 2px solid #8b5cf6;
                font-family: 'Courier New', monospace; color: #ecfdf5;
                box-shadow: 0 0 25px rgba(139, 92, 246, 0.4);
                animation: fadeIn 0.5s ease-in-out;
            `;
            
            // Añadir animación
            const style = document.createElement('style');
            style.innerHTML = `@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`;
            document.head.appendChild(style);

            panel.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                    <span style="font-size:0.8rem; color:#94a3b8; text-transform:uppercase;">🧬 NÚCLEO SETUN 1958 + BITNET</span>
                    <span style="font-size:0.6rem; color:#8b5cf6;">■ ONLINE</span>
                </div>
                <div style="display:flex; gap:10px;">
                    <div style="flex:1; background:rgba(0,0,0,0.3); padding:8px; border-radius:6px;">
                        <div style="font-size:0.6rem; color:#94a3b8;">SETUN (TERNARIO)</div>
                        <div style="font-size:1rem; font-weight:bold; color:${setun.color};">${setun.decision}</div>
                        <div style="font-size:0.55rem; color:#64748b;">Señales: [${setun.senales.join(' | ')}]</div>
                    </div>
                    <div style="flex:1; background:rgba(0,0,0,0.3); padding:8px; border-radius:6px;">
                        <div style="font-size:0.6rem; color:#94a3b8;">BITNET (RED NEURONAL)</div>
                        <div style="font-size:1rem; font-weight:bold; color:${bitnet.color};">${bitnet.clase} (Nivel ${bitnet.nivel})</div>
                        <div style="font-size:0.55rem; color:#64748b;">Vector: [${bitnet.input.join(' | ')}]</div>
                    </div>
                    <div style="flex:0 0 120px; display:flex; align-items:center; justify-content:center;">
                        ${radarSVG}
                    </div>
                </div>
                <div style="margin-top:10px; font-size:0.55rem; color:#64748b; border-top:1px solid #334155; padding-top:6px;">
                    📍 ${fuente} | ${window.location.pathname}
                </div>
            `;

            const h1 = container.querySelector('h1');
            if (h1) {
                h1.parentNode.insertBefore(panel, h1.nextSibling);
            } else {
                container.prepend(panel);
            }
            console.log("🧬 Panel del Núcleo Global V3.0 inyectado con datos reales del DOM.");
        }, 1500);
    });
})();
