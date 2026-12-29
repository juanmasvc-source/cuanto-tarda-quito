/* Interfaz de "¿Cuánto tarda Quito en arreglarlo?". Los cálculos están en metricas.js. */
(function () {
  "use strict";

  const M = window.Metricas;
  const $ = (id) => document.getElementById(id);
  const hoy = () => new Date().toISOString().slice(0, 10);
  let todos = [];
  let reportes = [];
  let origenActual = "";
  let cargaActual = 0; // si la persona carga otra cosa, se descarta una descarga que llegue tarde
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const nombreMes = (clave) => { const [a, m] = clave.split("-"); return `${MESES[Number(m) - 1]} ${a}`; };

  function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  const d = (n) => (n === null ? "—" : n === 1 ? "1 día" : `${n} días`);

  function mostrar(lista, origen) {
    todos = lista;
    origenActual = origen;
    if (!todos.length) {
      $("estado").textContent = "El archivo no tiene reportes que pueda leer.";
      $("resultado").hidden = true;
      return;
    }
    // El filtro ofrece solo las zonas que tienen reportes, de la que más tiene a la que menos.
    const conteo = new Map();
    for (const r of todos) conteo.set(r.zona, (conteo.get(r.zona) || 0) + 1);
    const previa = $("filtro-zona").value;
    $("filtro-zona").innerHTML = `<option value="">Toda la ciudad</option>`
      + [...conteo].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([z, n]) => `<option value="${escapar(z)}">${escapar(z)} (${n})</option>`).join("");
    $("filtro-zona").value = conteo.has(previa) ? previa : "";
    dibujar();
  }

  function dibujar() {
    const zona = $("filtro-zona").value;
    reportes = zona ? todos.filter((r) => r.zona === zona) : todos;
    const fecha = hoy();
    $("estado").textContent = `${todos.length} ${todos.length === 1 ? "reporte cargado" : "reportes cargados"} desde ${origenActual}.`
      + (zona ? ` Viendo ${reportes.length} de ${zona}.` : "");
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
    $("mensual").innerHTML = meses.map((m) => `<div class="mes"><span>${nombreMes(m.mes)}</span><div class="barras">
        <span class="rep" style="width:${(m.reportados / maximo) * 100}%" title="${m.reportados} reportados"></span>
        <span class="arr" style="width:${(m.arreglados / maximo) * 100}%" title="${m.arreglados} arreglados"></span></div></div>`).join("")
      + `<p class="nota">Gris: reportados. Verde: arreglados.</p>`;

    $("informe").value = M.informe(reportes, fecha, zona);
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
    if ($("seccion-carta").scrollIntoView) $("seccion-carta").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  async function cargarEnLinea(automatico) {
    const mia = ++cargaActual;
    const boton = $("cargar-en-linea");
    boton.disabled = true;
    $("estado").textContent = "Cargando los datos de hoy…";
    try {
      const respuesta = await fetch(`${M.ORIGEN}/datos/reportes.geojson`);
      if (respuesta.ok === false) throw new Error(`HTTP ${respuesta.status}`);
      const lista = M.cargar(await respuesta.text());
      if (mia === cargaActual) mostrar(lista, "Quito a la Vista");
    } catch (error) {
      if (mia !== cargaActual) return;
      $("estado").textContent = automatico
        ? "No pude cargar los datos de hoy. Prueba otra vez, abre un archivo o mira el ejemplo."
        : "No se pudo descargar. Descarga el CSV desde Quito a la Vista y ábrelo con el botón de archivo.";
    } finally {
      boton.disabled = false;
    }
  }

  $("cargar-en-linea").addEventListener("click", () => cargarEnLinea(false));
  $("filtro-zona").addEventListener("change", () => { if (todos.length) dibujar(); });

  $("archivo").addEventListener("change", async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    cargaActual++;
    try {
      mostrar(M.cargar(await archivo.text()), archivo.name);
    } catch (error) {
      $("estado").textContent = "No pude leer ese archivo. Usa el CSV o el GeoJSON de Quito a la Vista.";
    }
  });

  $("cargar-ejemplo").addEventListener("click", () => { cargaActual++; mostrar(M.cargar(window.DATOS_EJEMPLO), "un ejemplo inventado"); });
  $("copiar-carta").addEventListener("click", () => copiar("carta"));
  $("copiar-informe").addEventListener("click", () => copiar("informe"));

  window.CuantoTarda = { mostrar };

  // Al abrir la página se cargan solos los datos de hoy, para ver el panorama sin buscar un botón.
  if (typeof fetch === "function") cargarEnLinea(true);
})();
