/*
 * Cálculos de "¿Cuánto tarda Quito en arreglarlo?". Funciones puras, sin dependencias,
 * que se prueban con Node y se usan en el navegador.
 *
 * Trabaja con los datos abiertos de Quito a la Vista (https://quito.integroecuador.dev),
 * en GeoJSON o CSV, con licencia ODbL.
 */
(function (raiz) {
  "use strict";

  const DIA_MS = 24 * 60 * 60 * 1000;
  const ORIGEN = "https://quito.integroecuador.dev";

  /** Quién suele encargarse de cada tipo de daño. */
  const INSTITUCIONES = {
    "Bache o hueco": { sigla: "EPMMOP", nombre: "Empresa Pública Metropolitana de Movilidad y Obras Públicas" },
    "Hundimiento o socavón": { sigla: "EPMMOP / EPMAPS", nombre: "EPMMOP (vías) o EPMAPS (si lo causa el alcantarillado)" },
    "Fuga de agua": { sigla: "EPMAPS", nombre: "Empresa Pública Metropolitana de Agua Potable y Saneamiento" },
    "Luminaria o poste": { sigla: "EEQ", nombre: "Empresa Eléctrica Quito" },
    "Contenedor de basura": { sigla: "EMASEO EP", nombre: "Empresa Pública Metropolitana de Aseo" },
  };

  /** Centro aproximado de las administraciones zonales de Quito. */
  const ZONAS = {
    "Calderón": [-0.098, -78.423],
    "La Delicia": [-0.110, -78.495],
    "Eugenio Espejo (Norte)": [-0.165, -78.480],
    "La Mariscal": [-0.203, -78.490],
    "Manuela Sáenz (Centro)": [-0.220, -78.512],
    "Eloy Alfaro (Sur)": [-0.245, -78.523],
    "Quitumbe": [-0.300, -78.555],
    "Los Chillos": [-0.300, -78.450],
    "Tumbaco": [-0.212, -78.400],
  };

  function distanciaKm(lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180;
    const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2
      + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(a));
  }

  function zonaDe(lat, lon) {
    let mejor = null;
    let menor = Infinity;
    for (const [zona, [zlat, zlon]] of Object.entries(ZONAS)) {
      const km = distanciaKm(lat, lon, zlat, zlon);
      if (km < menor) { menor = km; mejor = zona; }
    }
    return menor <= 12 ? mejor : "Fuera de las zonas";
  }

  /** Lee un CSV (con comillas y BOM) y devuelve objetos con los encabezados como claves. */
  function leerCsv(texto) {
    texto = texto.replace(/^\uFEFF/, "");
    const filas = [];
    let fila = [];
    let celda = "";
    let entreComillas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (entreComillas) {
        if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
        else if (c === '"') entreComillas = false;
        else celda += c;
      } else if (c === '"') entreComillas = true;
      else if (c === ",") { fila.push(celda); celda = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && texto[i + 1] === "\n") i++;
        fila.push(celda); filas.push(fila); fila = []; celda = "";
      } else celda += c;
    }
    if (celda || fila.length) { fila.push(celda); filas.push(fila); }
    const [encabezado, ...resto] = filas.filter((f) => f.some((x) => x !== ""));
    return resto.map((f) => Object.fromEntries(encabezado.map((nombre, i) => [nombre.trim(), f[i] ?? ""])));
  }

  /** Convierte una fila del CSV o un "feature" del GeoJSON al formato interno. */
  function normalizar(entrada) {
    const p = entrada.properties || entrada;
    let lat = Number(entrada.latitud);
    let lon = Number(entrada.longitud);
    if (entrada.geometry && entrada.geometry.coordinates) [lon, lat] = entrada.geometry.coordinates;
    const fecha = (x) => (x ? String(x).slice(0, 10) : null);
    return {
      id: String(p.id ?? entrada.id ?? ""),
      tipo: p.tipo,
      estado: p.estado,
      lugar: p.lugar || "",
      reportado: fecha(p.reportado),
      arreglado: p.estado === "Arreglado" ? fecha(p.arreglado) : null,
      lat,
      lon,
      zona: Number.isFinite(lat) && Number.isFinite(lon) ? zonaDe(lat, lon) : "Sin ubicación",
    };
  }

  function cargar(texto) {
    const limpio = texto.trim();
    if (limpio.startsWith("{")) {
      const datos = JSON.parse(limpio);
      return (datos.features || []).map(normalizar).filter((r) => r.reportado && r.tipo);
    }
    return leerCsv(limpio).map(normalizar).filter((r) => r.reportado && r.tipo);
  }

  function dias(desdeIso, hastaIso) {
    return Math.max(0, Math.round((Date.parse(hastaIso) - Date.parse(desdeIso)) / DIA_MS));
  }

  function mediana(valores) {
    if (!valores.length) return null;
    const v = [...valores].sort((a, b) => a - b);
    const m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2);
  }

  /** Con menos arreglos que esto, la mediana dice poco y no se muestra (sugerencia de Quito a la Vista). */
  const MIN_ARREGLOS = 5;
  /** Días que un reporte debe tener para contar en el porcentaje arreglado en 30 días. */
  const PLAZO_DIAS = 30;

  function estadisticas(reportes, hoy, opciones = {}) {
    const minArreglos = opciones.minArreglos ?? MIN_ARREGLOS;
    const arreglados = reportes.filter((r) => r.arreglado);
    const pendientes = reportes.filter((r) => !r.arreglado);
    const tiempos = arreglados.map((r) => dias(r.reportado, r.arreglado));
    const edades = pendientes.map((r) => dias(r.reportado, hoy));
    // Solo los reportes que ya cumplieron 30 días: uno de ayer no cuenta como "no arreglado a tiempo".
    const conPlazo = reportes.filter((r) => dias(r.reportado, hoy) >= PLAZO_DIAS);
    const aTiempo = conPlazo.filter((r) => r.arreglado && dias(r.reportado, r.arreglado) <= PLAZO_DIAS).length;
    return {
      total: reportes.length,
      arreglados: arreglados.length,
      pendientes: pendientes.length,
      medianaDiasArreglo: tiempos.length >= minArreglos ? mediana(tiempos) : null,
      arregladosEn30Dias: aTiempo,
      reportesCon30Dias: conPlazo.length,
      pctArregladosEn30Dias: conPlazo.length ? Math.round((aTiempo / conPlazo.length) * 100) : null,
      medianaDiasPendientes: mediana(edades),
      olvidados: edades.filter((d) => d > 90).length,
    };
  }

  function agrupar(reportes, clave) {
    const grupos = new Map();
    for (const r of reportes) {
      const k = clave(r);
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(r);
    }
    return grupos;
  }

  /** Estadísticas por tipo de daño, con la institución responsable. */
  function porTipo(reportes, hoy, opciones) {
    return [...agrupar(reportes, (r) => r.tipo).entries()]
      .map(([tipo, lista]) => ({ tipo, institucion: INSTITUCIONES[tipo] || { sigla: "—", nombre: "Sin asignar" }, ...estadisticas(lista, hoy, opciones) }))
      .sort((a, b) => b.pendientes - a.pendientes || a.tipo.localeCompare(b.tipo));
  }

  function porZona(reportes, hoy, opciones) {
    return [...agrupar(reportes, (r) => r.zona).entries()]
      .map(([zona, lista]) => ({ zona, ...estadisticas(lista, hoy, opciones) }))
      .sort((a, b) => b.pendientes - a.pendientes || a.zona.localeCompare(b.zona));
  }

  /** Reportados y arreglados por mes (AAAA-MM), sin saltarse los meses en cero. */
  function mensual(reportes) {
    const meses = new Map();
    const sumar = (mes, campo) => {
      if (!meses.has(mes)) meses.set(mes, { mes, reportados: 0, arreglados: 0 });
      meses.get(mes)[campo]++;
    };
    for (const r of reportes) {
      sumar(r.reportado.slice(0, 7), "reportados");
      if (r.arreglado) sumar(r.arreglado.slice(0, 7), "arreglados");
    }
    const lista = [...meses.values()].sort((a, b) => a.mes.localeCompare(b.mes));
    if (lista.length < 2) return lista;
    const completa = [];
    let [anio, mes] = lista[0].mes.split("-").map(Number);
    const ultimo = lista[lista.length - 1].mes;
    for (;;) {
      const clave = `${anio}-${String(mes).padStart(2, "0")}`;
      completa.push(meses.get(clave) || { mes: clave, reportados: 0, arreglados: 0 });
      if (clave >= ultimo) break;
      mes += 1;
      if (mes > 12) { mes = 1; anio += 1; }
    }
    return completa;
  }

  function masAntiguos(reportes, hoy, n = 10) {
    return reportes
      .filter((r) => !r.arreglado)
      .map((r) => ({ ...r, dias: dias(r.reportado, hoy) }))
      .sort((a, b) => b.dias - a.dias || a.id.localeCompare(b.id))
      .slice(0, n);
  }

  /**
   * Puntos críticos: lugares donde se repiten los daños (varios reportes a menos de `radioKm`),
   * que suelen indicar un problema de fondo (una tubería vieja, una vía mal hecha) y no un daño suelto.
   */
  function puntosCriticos(reportes, hoy, opciones = {}) {
    const radioKm = opciones.radioKm ?? 0.2;
    const minimo = opciones.minimo ?? 3;
    const conUbicacion = reportes.filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
    const usados = new Set();
    const grupos = [];
    // Empieza por el punto con más vecinos, para que cada grupo quede centrado en lo más denso.
    const vecinos = conUbicacion.map((r) => conUbicacion.filter((o) => distanciaKm(r.lat, r.lon, o.lat, o.lon) <= radioKm));
    const orden = conUbicacion.map((_, i) => i).sort((a, b) => vecinos[b].length - vecinos[a].length || a - b);
    for (const i of orden) {
      const grupo = vecinos[i].filter((r) => !usados.has(r.id));
      if (grupo.length < minimo) continue;
      grupo.forEach((r) => usados.add(r.id));
      const pendientes = grupo.filter((r) => !r.arreglado);
      const tipos = ranking_(grupo.map((r) => r.tipo));
      grupos.push({
        lat: grupo.reduce((s, r) => s + r.lat, 0) / grupo.length,
        lon: grupo.reduce((s, r) => s + r.lon, 0) / grupo.length,
        lugar: conUbicacion[i].lugar,
        zona: conUbicacion[i].zona,
        total: grupo.length,
        pendientes: pendientes.length,
        tipoPrincipal: tipos[0],
        institucion: (INSTITUCIONES[tipos[0]] || { sigla: "—" }).sigla,
        diasMasAntiguo: pendientes.length ? Math.max(...pendientes.map((r) => dias(r.reportado, hoy))) : 0,
        ids: grupo.map((r) => r.id),
      });
    }
    return grupos.sort((a, b) => b.total - a.total || b.pendientes - a.pendientes);
  }

  function ranking_(valores) {
    const conteo = new Map();
    valores.forEach((v) => conteo.set(v, (conteo.get(v) || 0) + 1));
    return [...conteo.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v]) => v);
  }

  /** Enlace que abre WhatsApp con un texto listo (sin cuenta ni API). */
  function enlaceWhatsapp(texto) {
    return "https://wa.me/?text=" + encodeURIComponent(texto);
  }

  /** Enlace que abre el correo con el reclamo listo; la persona pone la dirección de la institución. */
  function enlaceCorreo(reporte, hoy) {
    const asunto = `Solicitud de reparación: ${reporte.tipo.toLowerCase()} en ${reporte.lugar || "Quito"}`;
    return "mailto:?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(carta(reporte, hoy));
  }

  function fechaLarga(iso) {
    const [a, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  }

  function textoDias(n) {
    return n === null ? "sin datos" : n === 1 ? "1 día" : `${n} días`;
  }

  /** Informe corto, listo para enviar a concejales, medios o la comunidad. */
  function informe(reportes, hoy, zona) {
    const general = estadisticas(reportes, hoy);
    const tipos = porTipo(reportes, hoy);
    const antiguos = masAntiguos(reportes, hoy, 5);
    const lineas = [
      `Informe ciudadano de daños en ${zona ? `${zona}, Quito` : "Quito"}, al ${fechaLarga(hoy)}`,
      "",
      `De ${general.total} daños reportados públicamente en Quito a la Vista, ${general.arreglados} tienen un arreglo registrado y ${general.pendientes} siguen pendientes.`,
      (general.arreglados === 0
        ? "Todavía no hay arreglos registrados para medir cuánto tardan."
        : general.medianaDiasArreglo === null
          ? `Hay ${general.arreglados} ${general.arreglados === 1 ? "arreglo registrado" : "arreglos registrados"}, menos de los ${MIN_ARREGLOS} que hacen falta para dar un tiempo típico.`
          : `La mitad de los arreglos tardó ${textoDias(general.medianaDiasArreglo)} o menos.`)
        + ` ${general.olvidados} daños llevan más de 90 días sin arreglo.`,
      "",
      "Por institución responsable:",
      ...tipos.map((t) => `- ${t.tipo} (${t.institucion.sigla}): ${t.pendientes} pendientes de ${t.total}; tiempo típico de arreglo: ${t.medianaDiasArreglo === null ? "pocos arreglos para medirlo" : textoDias(t.medianaDiasArreglo)}; más de 90 días: ${t.olvidados}.`),
    ];
    if (antiguos.length) {
      lineas.push("", "Los que más tiempo llevan sin arreglo:");
      for (const r of antiguos) lineas.push(`- ${r.tipo} en ${r.lugar || "lugar sin nombre"}: ${textoDias(r.dias)} (${ORIGEN}/reporte/${r.id}).`);
    }
    const criticos = puntosCriticos(reportes, hoy).slice(0, 3);
    if (criticos.length) {
      lineas.push("", "Puntos críticos, donde los daños se repiten:");
      for (const p of criticos) lineas.push(`- ${p.lugar || "sin nombre"} (${p.zona}): ${p.total} reportes cerca, ${p.pendientes} pendientes, sobre todo ${p.tipoPrincipal.toLowerCase()} (${p.institucion}).`);
    }
    lineas.push("", "Fuente: datos abiertos de Quito a la Vista (ODbL). No incluye todos los daños de la ciudad.");
    return lineas.join("\n");
  }

  /** Carta de reclamo a la institución responsable de un daño pendiente. */
  function carta(reporte, hoy) {
    const inst = INSTITUCIONES[reporte.tipo] || { sigla: "la institución responsable", nombre: "la institución responsable" };
    const n = dias(reporte.reportado, hoy);
    return [
      `Quito, ${fechaLarga(hoy)}`,
      "",
      `Señores`,
      `${inst.nombre} (${inst.sigla})`,
      "Presente.",
      "",
      `Asunto: solicitud de reparación de ${reporte.tipo.toLowerCase()} en ${reporte.lugar || "la ubicación indicada"}`,
      "",
      `En ejercicio del derecho a dirigir quejas y peticiones a las autoridades y a recibir respuestas motivadas (Constitución de la República del Ecuador, artículo 66, numeral 23), solicito la reparación del siguiente daño:`,
      "",
      `- Tipo: ${reporte.tipo}`,
      `- Lugar: ${reporte.lugar || "sin descripción"}`,
      Number.isFinite(reporte.lat) ? `- Coordenadas: ${reporte.lat.toFixed(5)}, ${reporte.lon.toFixed(5)}` : null,
      `- Reportado públicamente desde: ${fechaLarga(reporte.reportado)} (${textoDias(n)} sin arreglo registrado)`,
      `- Detalle y fotos: ${ORIGEN}/reporte/${reporte.id}`,
      "",
      "Les pido informar la fecha estimada de reparación y el número de trámite asignado.",
      "",
      "Atentamente,",
      "",
      "[Tu nombre]",
      "[Tu número de cédula]",
      "[Tu correo o teléfono para la respuesta]",
    ].filter((l) => l !== null).join("\n");
  }

  const Metricas = {
    INSTITUCIONES, ZONAS, ORIGEN, MIN_ARREGLOS, PLAZO_DIAS, zonaDe, leerCsv, normalizar, cargar, dias, mediana, estadisticas,
    porTipo, porZona, mensual, masAntiguos, informe, carta, fechaLarga, puntosCriticos, enlaceWhatsapp, enlaceCorreo,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = Metricas;
  else raiz.Metricas = Metricas;
})(typeof window !== "undefined" ? window : globalThis);
