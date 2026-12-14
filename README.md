# Trama · Explorador CSV

Un panel local para responder preguntas sobre una tabla. Permite comparar ventas por sede, contar solicitudes por canal o explorar cualquier archivo con categorías y valores numéricos. Incluye una muestra de ventas ficticias de una papelería con seis sedes.

![Vista de la aplicación con datos de ejemplo](vista.png)

## Uso

Abre [index.html](index.html) en un navegador moderno. Los archivos se leen en memoria en el equipo y se descartan al recargar. No requiere instalación, servidor ni conexión a Internet.

1. En la muestra, elige **Canal** en **Agrupar por** y **Suma · Ventas (USD)** en **Medida**.
2. Busca `lamina` para comparar las ventas de láminas. El filtro ignora mayúsculas y tildes.
3. Pulsa **Abrir CSV** para explorar otra tabla. Si los números del archivo usan coma decimal, selecciona **Coma · 1,50**.
4. Vuelve a **Usar ejemplo** en cualquier momento.

La tabla conserva los textos originales y muestra ocho filas por página. El gráfico ordena de mayor a menor los ocho grupos con mayor valor. Los indicadores incluyen todos los grupos del filtro, aunque algunos queden fuera del gráfico.

## Archivo de ejemplo

Guarda el siguiente contenido como `gastos.csv` en UTF-8. El separador es punto y coma y la marca decimal es una coma.

```csv
Área;Concepto;Importe
Diseño;"Tinta; color";17,50
Ventas;Transporte;15,00
Diseño;Descuento;-2,00
```

Al agrupar por área y sumar el importe, Diseño suma 15,50 y Ventas suma 15,00. El total es 30,50.

## Criterios de lectura

- El detector cuenta comas, puntos y coma y tabuladores fuera de comillas en la cabecera. También puedes seleccionar el separador manualmente.
- La primera fila debe tener dos o más nombres únicos. Cada registro debe tener el mismo número de campos. Se admiten comillas dobles escapadas, campos multilínea y saltos LF o CRLF. Se recortan los espacios exteriores de cada celda.
- **Contar registros** incluye todas las filas filtradas. La suma solo se ofrece cuando cada valor no vacío de la columna es numérico. Los campos vacíos quedan fuera de la suma y los grupos sin nombre se presentan como «Sin categoría».
- Los números pueden tener signo y millares agrupados de tres en tres. La configuración decimal se aplica al conjunto del archivo. Por ejemplo, `1,234` representa mil doscientos treinta y cuatro si seleccionas punto decimal y uno con 234 milésimas si seleccionas coma decimal.
- Las operaciones usan punto flotante de JavaScript y los resultados de las sumas se muestran con dos decimales. Las cantidades son orientativas. No admite símbolos monetarios, porcentajes ni notación científica.
- Límites de importación de 5 MiB, 20 000 filas de datos, 80 columnas y 350 000 celdas.

## Código y pruebas

`datos.js` implementa el lector, la detección de medidas, el filtrado y la agrupación. `panel.js` conecta las funciones con la interfaz. Los textos del archivo se insertan como texto plano.

Para ejecutar las pruebas con Node.js 24 desde la carpeta del proyecto

```sh
node --test
```
