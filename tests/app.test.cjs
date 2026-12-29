// Prueba la interfaz (app.js) con un DOM simulado, sin navegador.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const DOCS = path.join(__dirname, "..", "docs");

function cargar({ fetch } = {}) {
  const elementos = {};
  const el = (id) => (elementos[id] ||= { id, innerHTML: "", textContent: "", value: "", hidden: true, oyentes: {},
    addEventListener(t, fn) { this.oyentes[t] = fn; } });
  const ventana = {};
  const contexto = vm.createContext({
    window: ventana, document: { getElementById: el }, console, fetch,
    navigator: { clipboard: { writeText: (t) => { ventana.copiado = t; } } },
  });
  for (const archivo of ["metricas.js", "ejemplo.js", "app.js"]) {
    const codigo = fs.readFileSync(path.join(DOCS, archivo), "utf8").replace('typeof module !== "undefined" && module.exports', "false");
    vm.runInContext(codigo, contexto);
  }
  return { el, ventana };
}

test("el ejemplo muestra cifras, tablas e informe", () => {
  const { el } = cargar();
  el("cargar-ejemplo").oyentes.click();
  assert.equal(el("resultado").hidden, false);
  assert.match(el("estado").textContent, /5 reportes cargados/);
  assert.match(el("por-tipo").innerHTML, /EPMMOP/);
  assert.match(el("por-zona").innerHTML, /Calderón/);
  assert.match(el("informe").value, /Informe ciudadano/);
  assert.match(el("whatsapp-informe").href, /^https:\/\/wa\.me\/\?text=Informe%20ciudadano/);
  assert.match(el("criticos").innerHTML, /No hay lugares con daños repetidos/);
});

test("escribir un reclamo desde la lista de antiguos", () => {
  const { el, ventana } = cargar();
  el("cargar-ejemplo").oyentes.click();
  el("antiguos").oyentes.click({ target: { dataset: { id: "r2" } } });
  assert.equal(el("seccion-carta").hidden, false);
  assert.match(el("carta").value, /Solanda/);
  assert.match(el("correo-carta").href, /^mailto:\?subject=/);
  el("copiar-carta").oyentes.click();
  assert.match(ventana.copiado, /artículo 66/);
});

test("el texto de los datos se escapa", () => {
  const { el, ventana } = cargar();
  const csv = "id,tipo,estado,lugar,reportado,arreglado,latitud,longitud\n"
    + 'x1,Bache o hueco,Abierto,"<img src=x onerror=alert(1)>",2026-01-01T00:00:00Z,,-0.2,-78.5\n';
  ventana.CuantoTarda.mostrar(ventana.Metricas.cargar(csv), "prueba");
  assert.ok(!el("antiguos").innerHTML.includes("<img"));
});

test("carga en línea y avisa si falla", async () => {
  const geo = JSON.stringify({ features: [{ id: "g1", geometry: { coordinates: [-78.49, -0.2] },
    properties: { id: "g1", tipo: "Fuga de agua", estado: "Abierto", lugar: "La Mariscal", reportado: "2026-12-01T00:00:00Z" } }] });
  let pedido = "";
  const bien = cargar({ fetch: async (url) => { pedido = url; return { text: async () => geo }; } });
  await bien.el("cargar-en-linea").oyentes.click();
  assert.equal(pedido, "https://quito.integroecuador.dev/datos/reportes.geojson");
  assert.match(bien.el("estado").textContent, /1 reporte cargado desde Quito a la Vista/);

  const mal = cargar({ fetch: async () => { throw new Error("sin red"); } });
  await mal.el("cargar-en-linea").oyentes.click();
  assert.match(mal.el("estado").textContent, /No se pudo descargar/);
});

test("muestra los puntos críticos", () => {
  const { el, ventana } = cargar();
  let csv = "id,tipo,estado,lugar,reportado,arreglado,latitud,longitud\n";
  for (let i = 0; i < 3; i++) csv += `f${i},Fuga de agua,Abierto,Solanda,2026-0${i + 1}-01T00:00:00Z,,-0.270${i},-78.540\n`;
  ventana.CuantoTarda.mostrar(ventana.Metricas.cargar(csv), "prueba");
  assert.match(el("criticos").innerHTML, /3 reportes<\/strong> cerca de Solanda/);
  assert.match(el("criticos").innerHTML, /EPMAPS/);
});

test("al abrir carga los datos de hoy y se puede ver una sola zona", async () => {
  const f = (id, lat, lon, lugar) => ({ id, geometry: { coordinates: [lon, lat] },
    properties: { id, tipo: "Fuga de agua", estado: "Abierto", lugar, reportado: "2026-10-01T00:00:00Z" } });
  const geo = JSON.stringify({ features: [f("a", -0.2, -78.49, "La Mariscal"), f("b", -0.2, -78.49, "La Mariscal"), f("c", -0.1, -78.42, "Calderón")] });
  const { el } = cargar({ fetch: async () => ({ ok: true, text: async () => geo }) });
  await new Promise((r) => setImmediate(r));
  assert.match(el("estado").textContent, /3 reportes cargados desde Quito a la Vista/);
  assert.match(el("filtro-zona").innerHTML, /La Mariscal \(2\)/);
  el("filtro-zona").value = "La Mariscal";
  el("filtro-zona").oyentes.change();
  assert.match(el("estado").textContent, /Viendo 2 de La Mariscal/);
  assert.match(el("informe").value, /^Informe ciudadano de daños en La Mariscal, Quito/);
  assert.match(el("cifras").innerHTML, /de 2</);
});

test("una descarga lenta no tapa el ejemplo que ya se abrió", async () => {
  let soltar;
  const { el } = cargar({ fetch: () => new Promise((_, no) => { soltar = no; }) });
  el("cargar-ejemplo").oyentes.click();
  soltar(new Error("sin red"));
  await new Promise((r) => setImmediate(r));
  assert.match(el("estado").textContent, /5 reportes cargados desde un ejemplo/);
});
