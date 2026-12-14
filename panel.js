'use strict';

const muestra = `Sede,Producto,Canal,Unidades,Ventas (USD)
Quito,Cuaderno,Tienda,35,385.00
Cuenca,Agenda,Web,42,756.00
Loja,Tote bag,Tienda,15,202.50
Guayaquil,Agenda,Web,60,1080.00
Manta,Lámina,Web,27,229.50
Ambato,Cuaderno,Tienda,29,319.00
Quito,Tote bag,Web,44,594.00
Cuenca,Cuaderno,Tienda,50,550.00
Guayaquil,Cuaderno,Tienda,68,748.00
Ambato,Lámina,Web,25,212.50
Manta,Agenda,Tienda,26,468.00
Loja,Cuaderno,Tienda,19,209.00
Quito,Agenda,Web,74,1332.00
Guayaquil,Lámina,Tienda,46,391.00
Ambato,Tote bag,Web,26,351.00
Manta,Cuaderno,Web,18,198.00
Loja,Agenda,Web,12,216.00
Cuenca,Lámina,Tienda,41,348.50
Quito,Lámina,Tienda,73,620.50
Ambato,Agenda,Web,33,594.00
Guayaquil,Tote bag,Tienda,46,621.00
Manta,Tote bag,Web,31,418.50
Cuenca,Tote bag,Tienda,30,405.00
Loja,Lámina,Tienda,37,314.50`;

const $ = id => document.getElementById(id);
const entero = new Intl.NumberFormat('es-EC');
const medida = new Intl.NumberFormat('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const separadores = { ',': 'coma', ';': 'punto y coma', '\t': 'tabulador' };
const porPagina = 8;
let datos, numeros, filtradas, pagina, activo, solicitud = 0;

function elemento(tipo, texto, clase = '') {
  const el = document.createElement(tipo);
  el.textContent = texto;
  el.className = clase;
  return el;
}

function texto(id, valor) {
  $(id).textContent = valor;
  $(id).title = valor;
}

function aviso(mensaje) {
  $('error').hidden = !mensaje;
  $('error').textContent = mensaje;
}

function cargar(archivo) {
  try {
    const sep = $('separador').value;
    datos = Trama.leerCSV(archivo.contenido, sep === 'tab' ? '\t' : sep);
    activo = archivo;
    aviso('');
    texto('titulo', archivo.nombre);
    texto('origen', (archivo.demo ? 'Datos de ejemplo' : 'Archivo local') + ' · ' + separadores[datos.separador]);
    $('grupo').replaceChildren(...datos.columnas.map((nombre, i) => new Option(nombre, i)));
    $('buscar').value = '';
    opciones();
    $('grupo').value = Math.max(0, datos.columnas.findIndex((_, i) => !numeros.includes(i)));
    actualizar();
  } catch (e) {
    aviso(e.message + ' Se mantiene la vista anterior. Ajusta el separador y vuelve a abrir tu archivo.');
  }
}

function opciones() {
  numeros = Trama.metricas(datos, $('decimal').value);
  $('metrica').replaceChildren(new Option('Contar registros', -1));
  for (const i of numeros) $('metrica').add(new Option('Suma · ' + datos.columnas[i], i));
  $('metrica').value = numeros.at(-1) ?? -1;
}

function ejemplo() {
  solicitud++;
  $('separador').value = 'auto';
  $('decimal').value = '.';
  cargar({ contenido: muestra, nombre: 'Ventas de papelería', demo: true });
}

$('abrir').onclick = () => $('archivo').click();
$('archivo').onchange = async () => {
  const archivo = $('archivo').files[0];
  if (!archivo) return;
  const id = ++solicitud;
  $('archivo').value = '';
  if (archivo.size > 5 * 1024 * 1024) {
    aviso('El archivo supera el límite de 5 MiB. Se conserva la vista anterior.');
    return;
  }
  try {
    const contenido = new TextDecoder('utf-8', { fatal: true }).decode(await archivo.arrayBuffer());
    if (id === solicitud) cargar({ contenido, nombre: archivo.name });
  } catch {
    if (id === solicitud) aviso('No se pudo leer el archivo. Guárdalo en UTF-8 y vuelve a intentarlo.');
  }
};

function actualizar() {
  const metrica = Number($('metrica').value);
  const grupo = Number($('grupo').value);
  const formato = metrica === -1 ? entero : medida;
  filtradas = Trama.filtrar(datos.filas, $('buscar').value);
  const { grupos, total, validos } = Trama.agrupar(filtradas, grupo, metrica, $('decimal').value);
  texto('medida', metrica === -1 ? 'Recuento' : 'Suma de ' + datos.columnas[metrica]);
  texto('suma', validos ? formato.format(total) : '—');
  texto('detalle', metrica === -1 ? 'Un punto por registro' :
    `${entero.format(validos)} valores · ${entero.format(filtradas.length - validos)} vacíos`);
  texto('registros', entero.format(filtradas.length));
  texto('totalFilas', `de ${entero.format(datos.filas.length)} registros`);
  texto('categorias', entero.format(grupos.length));
  texto('por', 'Por ' + datos.columnas[grupo]);
  grafico(grupos, formato);
  pagina = 0;
  tabla();
}

function grafico(grupos, formato) {
  const visibles = grupos.slice(0, 8);
  $('grafico').replaceChildren();
  $('sinDatos').hidden = !!visibles.length;
  texto('sinDatos', filtradas.length ? 'Las filas seleccionadas no tienen valores para esta medida.' : 'No hay coincidencias.');
  texto('alcance', grupos.length > 8 ? '8 mayores de ' + entero.format(grupos.length) : 'De mayor a menor');
  const minimo = Math.min(0, ...visibles.map(([, n]) => n));
  const maximo = Math.max(0, ...visibles.map(([, n]) => n));
  const rango = maximo - minimo || 1;
  const origen = (-minimo / rango) * 100;
  for (const [clave, n] of visibles) {
    const nombre = clave ?? '(Sin categoría)';
    const fila = elemento('li', '');
    const etiqueta = elemento('span', nombre, 'nombre');
    etiqueta.title = nombre;
    const pista = elemento('span', '', 'pista');
    pista.setAttribute('aria-hidden', 'true');
    const serie = elemento('span', '', n < 0 ? 'serie negativa' : 'serie');
    serie.style.width = Math.abs(n) / rango * 100 + '%';
    serie.style.left = (Math.min(0, n) - minimo) / rango * 100 + '%';
    pista.append(serie);
    if (minimo < 0) {
      const marca = elemento('span', '', 'origen');
      marca.style.left = origen + '%';
      pista.append(marca);
    }
    fila.append(etiqueta, elemento('b', formato.format(n)), pista);
    $('grafico').append(fila);
  }
}

function tabla() {
  const metrica = Number($('metrica').value);
  function celda(tipo, valor, i) {
    const el = elemento(tipo, valor, numeros.includes(i) ? 'numero' : '');
    el.title = valor;
    if (tipo === 'th') el.scope = 'col';
    if (metrica === i) el.classList.add('activa');
    return el;
  }
  $('columnas').replaceChildren(...datos.columnas.map((c, i) => celda('th', c, i)));
  $('cuerpo').replaceChildren();
  const inicio = pagina * porPagina;
  const fin = Math.min(inicio + porPagina, filtradas.length);
  for (const fila of filtradas.slice(inicio, fin)) {
    const tr = elemento('tr', '');
    tr.append(...fila.map((valor, i) => celda('td', valor, i)));
    $('cuerpo').append(tr);
  }
  $('anterior').disabled = pagina === 0;
  $('siguiente').disabled = fin === filtradas.length;
  texto('paginacion', filtradas.length ? `${inicio + 1}–${fin} de ${entero.format(filtradas.length)}` : '0 filas');
}

$('muestra').onclick = ejemplo;
$('separador').onchange = () => cargar(activo);
$('decimal').onchange = () => { opciones(); actualizar(); };
$('grupo').onchange = actualizar;
$('metrica').onchange = actualizar;
$('buscar').oninput = actualizar;
$('anterior').onclick = () => { pagina--; tabla(); };
$('siguiente').onclick = () => { pagina++; tabla(); };
ejemplo();
