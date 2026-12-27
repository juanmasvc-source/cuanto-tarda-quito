# ¿Cuánto tarda Quito en arreglarlo?

Mide cuánto tardan las instituciones de Quito en arreglar los baches, socavones, fugas de agua,
luminarias y contenedores que la gente reporta, y ayuda a cada persona a pedir el arreglo por
escrito.

Responde al problema
["El municipio no puede detectar rápidamente fugas de agua, socavones, basureros dañados, problemas eléctricos, etc."](https://soluciones.redplanettribe.org/problemas/8-el-municipio-no-puede-detectar-rapidamente-fugas-de-agua)
publicado en [soluciones.redplanettribe.org](https://soluciones.redplanettribe.org).

## Por qué existe

Para ese problema ya existe [Quito a la Vista](https://github.com/BenjaminG-dev-sys/quito-a-la-vista),
un mapa público donde cualquiera reporta daños. Este proyecto **no lo reemplaza: lo complementa**.
Usa sus datos abiertos para la segunda mitad del problema: medir la efectividad de las
instituciones y presionar para que arreglen más rápido.

| Quito a la Vista | Este proyecto |
|---|---|
| Recibe y verifica los reportes | Usa esos reportes, sin pedir otros |
| Muestra los daños en un mapa | Mide el **tiempo de arreglo** por institución y por zona |
| Lista los que llevan más tiempo | Cuenta los que pasan de 90 días y los que se arreglan en 30 |
| No envía nada al Municipio | Escribe el **reclamo formal** a la institución responsable, listo para enviar |
| Panorama con totales | **Informe para compartir** con concejales, medios o el barrio, por WhatsApp |
| Cada daño por separado | **Puntos críticos**: lugares donde los daños se repiten, señal de un problema de fondo |

## Qué muestra

- Daños sin arreglo, tiempo típico de arreglo (mediana), porcentaje arreglado en 30 días o menos y
  cuántos llevan más de 90 días.
- Una tabla por institución: EPMMOP (baches y vías), EPMAPS (agua), Empresa Eléctrica Quito
  (luminarias) y EMASEO (contenedores).
- Una tabla por administración zonal.
- Reportados y arreglados mes a mes.
- Los 10 daños que más tiempo llevan sin arreglo, cada uno con un botón para **escribir el
  reclamo**: una carta a la institución con el lugar, las coordenadas, los días sin arreglo y el
  enlace al reporte, que cita el derecho de petición (Constitución, artículo 66, numeral 23).
- **Puntos críticos**: lugares con tres o más reportes a menos de 200 metros, con la institución
  responsable y el daño pendiente más antiguo. Un bache que vuelve o fugas seguidas en la misma
  cuadra suelen ser una tubería vieja o una vía mal hecha, y piden una obra, no un parche.
- El reclamo se copia o se abre directo en el correo, y el informe se envía por WhatsApp.
- Un informe de texto, listo para copiar y enviar.

## Cómo usarlo

Abre `docs/index.html` en tu navegador y elige una opción:

- **Cargar los datos de hoy**: descarga el GeoJSON público de Quito a la Vista.
- **Abrir un archivo**: el CSV o GeoJSON que descargues de su página de datos.
- **Ver un ejemplo**: datos inventados para probar.

No necesita servidor, cuenta ni base de datos. Se publica gratis con GitHub Pages
(**Settings → Pages**, rama `main`, carpeta `/docs`) cuando el repositorio es público.

## Pruebas

```sh
npm test    # Node 18 o más nuevo, sin instalar nada
```

Prueban la lectura de CSV y GeoJSON, la asignación de zonas, las medianas, los cálculos por
institución, zona y mes, el informe, la carta y la interfaz con un DOM simulado.

## Límites

- Solo cuenta lo que se reporta en Quito a la Vista, no todos los daños de la ciudad. Más reportes
  en una zona no significan que tenga más daños.
- "Arreglado" es lo que registra Quito a la Vista; la fecha real del arreglo puede ser anterior.
- La institución de cada tipo es la que suele encargarse. Un socavón puede ser de EPMMOP o de
  EPMAPS según su causa.
- Esta página no es un canal oficial y no envía nada. El reclamo lo envía cada persona por el
  canal de la institución.

## Créditos y licencia

- Datos: [Quito a la Vista](https://quito.integroecuador.dev), licencia
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Esta página los lee al momento y no
  los copia.
- Código: [MIT](LICENSE).
