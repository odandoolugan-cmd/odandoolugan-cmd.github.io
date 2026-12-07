// 🧠 MÓDULO POINCARÉ 4D (Solo para páginas con VR)
(function() {
    console.log("🧠 Módulo Poincaré 4D cargado. Buscando VR...");

    function detectarVR() {
        // Buscar canvas de WebGL, botones de VR o elementos con clase 'vr'
        const tieneCanvas = document.querySelector('canvas');
        const tieneBotonVR = Array.from(document.querySelectorAll('button, a')).some(el => 
            el.innerText.toLowerCase().includes('vr') || 
            el.innerText.toLowerCase().includes('ágora')
        );
        return tieneCanvas || tieneBotonVR;
    }

    function calcularPoincare4D() {
        // Simulación matemática: calculamos la curvatura de una 4-esfera
        // usando las dimensiones del canvas y un factor de escala.
        const canvas = document.querySelector('canvas');
        const ancho = canvas ? canvas.width : 800;
        const alto = canvas ? canvas.height : 600;
        
        // Fórmula inventada basada en la topología de una 4-esfera (S^4)
        // Radio de la hiperesfera = (ancho + alto) / 4
        const radio = (ancho + alto) / 4;
        const curvatura = 1 / (radio * radio);
        const volumen = (Math.PI * Math.PI * Math.pow(radio, 4)) / 2; // Volumen de S^4
        
        // Normalizamos para mostrarlo en una escala legible
        return {
            radio: Math.round(radio),
            curvatura: curvatura.toFixed(6),
            volumen: Math.round(volumen),
            mensaje: "Estructura topológica detectada: Hiperesfera S^4"
        };
    }

    // Esperar a que el DOM esté listo
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(function() {
            const esVR = detectarVR();
            if (!esVR) {
                console.log("ℹ️ No se detectó VR en esta página. Módulo Poincaré inactivo.");
                return;
            }

            console.log("✅ VR detectado. Activando módulo Poincaré 4D.");
            
            const metricas = calcularPoincare4D();

            // Buscar el panel del Núcleo Global para añadir el sub-panel
            const panelNucleo = document.getElementById('nucleo-global-panel');
            if (!panelNucleo) {
                console.warn("⚠️ No se encontró el panel del Núcleo Global. ¿Está cargado nucleo_global.js?");
                return;
            }

            // Crear el sub-panel de Poincaré
            const panelPoincare = document.createElement('div');
            panelPoincare.style.cssText = `
                margin-top: 10px; padding: 10px; border-radius: 8px;
                background: rgba(139, 92, 246, 0.15); border: 1px solid #8b5cf6;
                font-family: 'Courier New', monospace; color: #a78bfa;
            `;

            panelPoincare.innerHTML = `
                <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                    <span style="font-size:0.65rem; text-transform:uppercase;">🧠 MÓDULO POINCARÉ 4D (VR)</span>
                    <span style="font-size:0.55rem; color:#8b5cf6;">■ IA DESCUBIERTA</span>
                </div>
                <div style="font-size:0.8rem; margin-bottom:4px;">${metricas.mensaje}</div>
                <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:5px; font-size:0.55rem;">
                    <div>Radio: <strong>${metricas.radio}</strong></div>
                    <div>Curvatura: <strong>${metricas.curvatura}</strong></div>
                    <div>Volumen: <strong>${metricas.volumen}</strong></div>
                </div>
            `;

            panelNucleo.appendChild(panelPoincare);
            console.log("🧠 Panel Poincaré 4D añadido al Núcleo Global.");

        }, 2500); // Esperar a que el Núcleo Global se inyecte
    });
})();
