/* Interfaz de "¿Cuánto tarda Quito en arreglarlo?". Los cálculos están en metricas.js. */
(function () {
  "use strict";

  const M = window.Metricas;
  const $ = (id) => document.getElementById(id);
  const hoy = () => new Date().toISOString().slice(0, 10);
  let reportes = [];

  function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  const d = (n) => (n === null ? "—" : n === 1 ? "1 día" : `${n} días`);

  function mostrar(lista, origen) {
    reportes = lista;
    const fecha = hoy();
    if (!reportes.length) {
      $("estado").textContent = "El archivo no tiene reportes que pueda leer.";
      $("resultado").hidden = true;
      return;
    }
    $("estado").textContent = `${reportes.length} ${reportes.length === 1 ? "reporte cargado" : "reportes cargados"} desde ${origen}.`;
    $("resultado").hidden = false;

    const g = M.estadisticas(reportes, fecha);
    $("cifras").innerHTML = `
      <div><strong>${g.pendientes}</strong>sin arreglo registrado, de ${g.total}</div>
      <div><strong>${d(g.medianaDiasArreglo)}</strong>tiempo típico de arreglo</div>
      <div><strong>${g.pctArregladosEn30Dias === null ? "—" : `${g.pctArregladosEn30Dias}%`}</strong>arreglados en 30 días o menos, de ${g.reportesCon30Dias} con al menos 30 días</div>
      <div><strong class="${g.olvidados ? "alerta" : ""}">${g.olvidados}</strong>llevan más de 90 días</div>`;

    $("por-tipo").innerHTML = `<tr><th>Daño</th><th>Institución</th><th>Pendientes</th><th>Tiempo típico</th><th>En 30 días</th><th>Más de 90 días</th></tr>`
      + M.porTipo(reportes, fecha).map((t) => `<tr><td>${escapar(t.tipo)}</td><td title="${escapar(t.institucion.nombre)}">${escapar(t.institucion.sigla)}</td>
        <td>${t.pendientes} de ${t.total}</td><td>${d(t.medianaDiasArreglo)}</td><td>${t.pctArregladosEn30Dias === null ? "—" : `${t.pctArregladosEn30Dias}%`}</td>
        <td class="${t.olvidados ? "alerta" : ""}">${t.olvidados}</td></tr>`).join("");

    $("por-zona").innerHTML = `<tr><th>Zona</th><th>Pendientes</th><th>Arreglados</th><th>Tiempo típico</th><th>Más de 90 días</th></tr>`
      + M.porZona(reportes, fecha).map((z) => `<tr><td>${escapar(z.zona)}</td><td>${z.pendientes}</td><td>${z.arreglados}</td>
        <td>${d(z.medianaDiasArreglo)}</td><td>${z.olvidados}</td></tr>`).join("");

    const antiguos = M.masAntiguos(reportes, fecha, 10);
    $("antiguos").innerHTML = antiguos.length
      ? antiguos.map((r) => `<li><strong>${d(r.dias)}</strong> · ${escapar(r.tipo)} en ${escapar(r.lugar || "lugar sin nombre")}
          <a href="${M.ORIGEN}/reporte/${encodeURIComponent(r.id)}" target="_blank" rel="noopener">ver</a>
          <button data-id="${escapar(r.id)}" class="secundario">Escribir reclamo</button></li>`).join("")
      : "<li>No hay daños pendientes.</li>";

    const criticos = M.puntosCriticos(reportes, fecha).slice(0, 8);
    $("criticos").innerHTML = criticos.length
      ? criticos.map((p) => `<li><strong>${p.total} reportes</strong> cerca de ${escapar(p.lugar || "un lugar sin nombre")} (${escapar(p.zona)}):
          ${p.pendientes} pendientes, sobre todo ${escapar(p.tipoPrincipal.toLowerCase())} (${escapar(p.institucion)})${p.diasMasAntiguo ? `, el más antiguo con ${d(p.diasMasAntiguo)}` : ""}.</li>`).join("")
      : "<li>No hay lugares con daños repetidos.</li>";

    const meses = M.mensual(reportes).slice(-12);
    const maximo = Math.max(1, ...meses.map((m) => Math.max(m.reportados, m.arreglados)));
    $("mensual").innerHTML = meses.map((m) => `<div class="mes"><span>${m.mes}</span><div class="barras">
        <span class="rep" style="width:${(m.reportados / maximo) * 100}%" title="${m.reportados} reportados"></span>
        <span class="arr" style="width:${(m.arreglados / maximo) * 100}%" title="${m.arreglados} arreglados"></span></div></div>`).join("")
      + `<p class="nota">Gris: reportados. Verde: arreglados.</p>`;

    $("informe").value = M.informe(reportes, fecha);
    $("whatsapp-informe").href = M.enlaceWhatsapp($("informe").value);
    $("seccion-carta").hidden = true;
  }

  function copiar(id) {
    const campo = $(id);
    if (navigator.clipboard) navigator.clipboard.writeText(campo.value);
    $("estado").textContent = "Copiado.";
  }

  $("antiguos").addEventListener("click", (e) => {
    const id = e.target && e.target.dataset && e.target.dataset.id;
    if (!id) return;
    const reporte = reportes.find((r) => r.id === id);
    $("carta").value = M.carta(reporte, hoy());
    $("correo-carta").href = M.enlaceCorreo(reporte, hoy());
    $("seccion-carta").hidden = false;
  });

  $("cargar-en-linea").addEventListener("click", async () => {
    $("estado").textContent = "Cargando…";
    try {
      const respuesta = await fetch(`${M.ORIGEN}/datos/reportes.geojson`);
      mostrar(M.cargar(await respuesta.text()), "Quito a la Vista");
    } catch (error) {
      $("estado").textContent = "No se pudo descargar. Descarga el CSV desde Quito a la Vista y ábrelo con el botón de archivo.";
    }
  });

  $("archivo").addEventListener("change", async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    try {
      mostrar(M.cargar(await archivo.text()), archivo.name);
    } catch (error) {
      $("estado").textContent = "No pude leer ese archivo. Usa el CSV o el GeoJSON de Quito a la Vista.";
    }
  });

  $("cargar-ejemplo").addEventListener("click", () => mostrar(M.cargar(window.DATOS_EJEMPLO), "un ejemplo inventado"));
  $("copiar-carta").addEventListener("click", () => copiar("carta"));
  $("copiar-informe").addEventListener("click", () => copiar("informe"));

  window.CuantoTarda = { mostrar };
})();
