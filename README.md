<p align="center">
  <img src="https://raw.githubusercontent.com/juanmasvc-source/cuanto-tarda-quito/main/assets/logo.svg" alt="Logo de Cuánto tarda Quito" width="160" />
</p>

<h1 align="center">¿Cuánto tarda Quito en arreglarlo?</h1>

<p align="center"><b>Mide cuánto tardan las instituciones de Quito en arreglar baches, fugas de agua, luminarias y contenedores, y te ayuda a pedir el arreglo por escrito.</b></p>

<p align="center">
  <a href="https://juanmasvc-source.github.io/cuanto-tarda-quito/"><b>Abrir la página</b></a> ·
  <a href="#cómo-usarlo">Cómo usarlo</a> ·
  <a href="LICENSE">Licencia MIT</a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/juanmasvc-source/cuanto-tarda-quito/main/assets/capturas/resumen.png" alt="Resumen de daños pendientes y tiempo de arreglo por institución" width="820" />
</p>

## Para qué sirve

- **Tiempo de arreglo** por institución (EPMMOP, EPMAPS, Empresa Eléctrica, EMASEO), por zona y por mes. Abre con los datos de hoy y puedes ver solo tu zona.
- **Los daños más antiguos** sin arreglo, y cuántos pasan de 90 días.
- **Puntos críticos**: lugares donde los daños se repiten, señal de un problema de fondo.
- **Reclamo listo para enviar** a la institución responsable, que cita el derecho de petición (Constitución, art. 66, num. 23).
- **Informe para compartir** con concejales, medios o el barrio, por WhatsApp.

Usa los reportes abiertos de [Quito a la Vista](https://quito.integroecuador.dev) y los complementa: ellos reciben los reportes, esta página mide la respuesta.

## Cómo se ve

<table>
  <tr>
    <td width="50%"><img src="https://raw.githubusercontent.com/juanmasvc-source/cuanto-tarda-quito/main/assets/capturas/puntos-criticos.png" alt="Lista de lugares donde los daños se repiten" /></td>
    <td width="50%"><img src="https://raw.githubusercontent.com/juanmasvc-source/cuanto-tarda-quito/main/assets/capturas/reclamo.png" alt="Carta de reclamo generada para la institución responsable" /></td>
  </tr>
  <tr>
    <td align="center">Puntos críticos: donde los daños se repiten</td>
    <td align="center">El reclamo, listo para copiar o abrir en tu correo</td>
  </tr>
</table>

<sub>Capturas con datos inventados para el ejemplo.</sub>

## Cómo usarlo

Abre **[la página](https://juanmasvc-source.github.io/cuanto-tarda-quito/)** y elige **Cargar los datos de hoy**, **Abrir un archivo** (CSV o GeoJSON de Quito a la Vista) o **Ver un ejemplo**. También puedes abrir `docs/index.html` en tu navegador. No necesita servidor, cuenta ni base de datos.

<details>
<summary><b>Por qué existe y en qué se diferencia de Quito a la Vista</b></summary>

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

</details>

<details>
<summary><b>Límites</b></summary>

- Solo cuenta lo que se reporta en Quito a la Vista, no todos los daños de la ciudad. Más reportes
  en una zona no significan que tenga más daños.
- "Arreglado" es lo que registra Quito a la Vista; la fecha real del arreglo puede ser anterior.
- El tiempo típico aparece solo con al menos 5 arreglos, y el porcentaje en 30 días cuenta solo
  los reportes que ya cumplieron 30 días, para no sacar conclusiones de muy pocos casos.
- La institución de cada tipo es la que suele encargarse. Un socavón puede ser de EPMMOP o de
  EPMAPS según su causa.
- Esta página no es un canal oficial y no envía nada. El reclamo lo envía cada persona por el
  canal de la institución.

</details>

<details>
<summary><b>Pruebas</b></summary>

```sh
npm test    # Node 18 o más nuevo, sin instalar nada
```

Prueban la lectura de CSV y GeoJSON, la asignación de zonas, las medianas, los cálculos por
institución, zona y mes, el informe, la carta y la interfaz con un DOM simulado.

</details>

---

Responde al problema ["El municipio no puede detectar rápidamente fugas de agua, socavones, basureros dañados, problemas eléctricos, etc."](https://soluciones.redplanettribe.org/problemas/8-el-municipio-no-puede-detectar-rapidamente-fugas-de-agua) de [soluciones.redplanettribe.org](https://soluciones.redplanettribe.org).

Datos: [Quito a la Vista](https://quito.integroecuador.dev), licencia [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/); la página los lee al momento y no los copia. Código: [MIT](LICENSE).
