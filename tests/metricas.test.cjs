const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const M = require("../docs/metricas.js");

const HOY = "2026-12-27";
const CSV = fs.readFileSync(path.join(__dirname, "datos-ejemplo.csv"), "utf8");
const R = M.cargar(CSV);

test("lee el CSV de Quito a la Vista, con comillas", () => {
  assert.equal(R.length, 5);
  const fuga = R.find((r) => r.id === "r3");
  assert.equal(fuga.lugar, "San Roque, Centro Histórico");
  assert.equal(fuga.arreglado, "2026-03-13");
  assert.equal(R.find((r) => r.id === "r4").arreglado, null); // sin confirmar = pendiente
});

test("lee también el GeoJSON", () => {
  const geo = JSON.stringify({
    type: "FeatureCollection",
    features: [{ type: "Feature", id: "g1", geometry: { type: "Point", coordinates: [-78.49, -0.203] },
      properties: { id: "g1", tipo: "Fuga de agua", estado: "Abierto", lugar: "La Mariscal", reportado: "2026-12-01T00:00:00.000Z", arreglado: "" } }],
  });
  const [g] = M.cargar(geo);
  assert.equal(g.lat, -0.203);
  assert.equal(g.zona, "La Mariscal");
  assert.equal(g.arreglado, null);
});

test("asigna zonas por cercanía", () => {
  assert.equal(M.zonaDe(-0.0984, -78.4231), "Calderón");
  assert.equal(M.zonaDe(-0.27, -78.54), "Eloy Alfaro (Sur)");
  assert.equal(M.zonaDe(-2.19, -79.92), "Fuera de las zonas");
});

test("mediana y días", () => {
  assert.equal(M.mediana([]), null);
  assert.equal(M.mediana([5, 1, 3]), 3);
  assert.equal(M.mediana([1, 2, 3, 10]), 3);
  assert.equal(M.dias("2026-01-01", "2026-01-11"), 10);
});

test("estadísticas generales", () => {
  const e = M.estadisticas(R, HOY);
  assert.equal(e.total, 5);
  assert.equal(e.arreglados, 2);
  assert.equal(e.pendientes, 3);
  assert.equal(e.medianaDiasArreglo, 25); // 10 y 40 días
  assert.equal(e.arregladosEn30Dias, 1);
  assert.equal(e.olvidados, 2); // r2 (209 días) y r4 (301 días)
});

test("por tipo con institución responsable", () => {
  const tipos = M.porTipo(R, HOY);
  const bache = tipos.find((t) => t.tipo === "Bache o hueco");
  assert.equal(bache.institucion.sigla, "EPMMOP");
  assert.equal(bache.pendientes, 1);
  assert.equal(bache.medianaDiasArreglo, 10);
  assert.equal(tipos.find((t) => t.tipo === "Fuga de agua").institucion.sigla, "EPMAPS");
});

test("por zona", () => {
  const zonas = M.porZona(R, HOY);
  assert.ok(zonas.some((z) => z.zona === "Calderón" && z.pendientes === 1));
});

test("evolución mensual", () => {
  const m = M.mensual(R);
  assert.deepEqual(m.find((x) => x.mes === "2026-01"), { mes: "2026-01", reportados: 1, arreglados: 1 });
  assert.deepEqual(m.find((x) => x.mes === "2026-03"), { mes: "2026-03", reportados: 1, arreglados: 1 });
});

test("los más antiguos primero", () => {
  const a = M.masAntiguos(R, HOY, 2);
  assert.deepEqual(a.map((r) => r.id), ["r4", "r2"]);
});

test("informe para enviar", () => {
  const texto = M.informe(R, HOY);
  assert.match(texto, /De 5 daños reportados/);
  assert.match(texto, /Bache o hueco \(EPMMOP\)/);
  assert.match(texto, /https:\/\/quito\.integroecuador\.dev\/reporte\/r4/);
  assert.match(texto, /ODbL/);
});

test("carta de reclamo", () => {
  const texto = M.carta(R.find((r) => r.id === "r2"), HOY);
  assert.match(texto, /Empresa Pública Metropolitana de Movilidad y Obras Públicas \(EPMMOP\)/);
  assert.match(texto, /artículo 66, numeral 23/);
  assert.match(texto, /209 días sin arreglo registrado/);
  assert.match(texto, /\[Tu nombre\]/);
});

test("puntos críticos agrupan daños repetidos", () => {
  const base = { estado: "Abierto", arreglado: null, zona: "Eloy Alfaro (Sur)" };
  const cerca = [
    { id: "a", tipo: "Fuga de agua", lugar: "Solanda", reportado: "2026-01-01", lat: -0.2700, lon: -78.5400 },
    { id: "b", tipo: "Fuga de agua", lugar: "Solanda", reportado: "2026-03-01", lat: -0.2705, lon: -78.5402 },
    { id: "c", tipo: "Hundimiento o socavón", lugar: "Solanda", reportado: "2026-05-01", lat: -0.2702, lon: -78.5396 },
    { id: "lejos", tipo: "Fuga de agua", lugar: "Calderón", reportado: "2026-05-01", lat: -0.098, lon: -78.423 },
  ].map((r) => ({ ...base, ...r }));
  const [p, ...resto] = M.puntosCriticos(cerca, HOY);
  assert.equal(resto.length, 0);
  assert.equal(p.total, 3);
  assert.equal(p.pendientes, 3);
  assert.equal(p.tipoPrincipal, "Fuga de agua");
  assert.equal(p.institucion, "EPMAPS");
  assert.equal(p.diasMasAntiguo, 360);
  assert.deepEqual(p.ids.sort(), ["a", "b", "c"]);
  assert.match(M.informe(cerca, HOY), /Puntos críticos/);
});

test("sin repeticiones no hay puntos críticos", () => {
  assert.deepEqual(M.puntosCriticos(R, HOY), []);
});

test("enlaces para compartir y reclamar", () => {
  assert.match(M.enlaceWhatsapp("hola mundo"), /^https:\/\/wa\.me\/\?text=hola%20mundo$/);
  const correo = M.enlaceCorreo(R.find((r) => r.id === "r2"), HOY);
  assert.match(correo, /^mailto:\?subject=Solicitud%20de%20reparaci%C3%B3n/);
  assert.match(decodeURIComponent(correo), /artículo 66, numeral 23/);
});
