'use strict';

// El mismo módulo funciona como script de navegador y en las pruebas de Node.
const Trama = (() => {
  const MAX_FILAS = 20_000;
  const MAX_COLUMNAS = 80;
  const MAX_CELDAS = 350_000;
  const separadores = [',', ';', '\t'];

  function detectar(texto) {
    const cuenta = new Map(separadores.map(s => [s, 0]));
    let comillas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (c === '"') {
        if (comillas && texto[i + 1] === '"') i++;
        else comillas = !comillas;
      } else if (!comillas && (c === '\r' || c === '\n')) {
        if (Math.max(...cuenta.values())) break;
      } else if (!comillas && cuenta.has(c)) {
        cuenta.set(c, cuenta.get(c) + 1);
      }
    }
    return separadores.slice().sort((a, b) => cuenta.get(b) - cuenta.get(a))[0];
  }

  function leerCSV(origen, delimitador = 'auto') {
    const texto = origen.replace(/^\uFEFF/, '');
    if (texto.includes('\0')) throw new Error('Selecciona un archivo CSV de texto en UTF-8.');
    const sep = delimitador === 'auto' ? detectar(texto) : delimitador;
    if (!separadores.includes(sep)) throw new Error('Separador desconocido.');
    let fila = [], valor = '', dentro = false, cerrada = false;
    let columnas;
    const filas = [];

    function terminarCampo() {
      if (fila.length === MAX_COLUMNAS) throw new Error('El máximo es de 80 columnas.');
      fila.push(valor.trim());
      valor = '';
      cerrada = false;
    }

    function terminarFila() {
      terminarCampo();
      const actual = fila;
      fila = [];
      if (actual.length === 1 && !actual[0]) return;
      if (!columnas) {
        if (actual.length < 2) throw new Error('Se necesitan dos columnas o más. Revisa el separador.');
        if (actual.some(c => !c) || new Set(actual).size !== actual.length) {
          throw new Error('La primera fila debe contener nombres de columna únicos y completos.');
        }
        columnas = actual;
      } else {
        if (actual.length !== columnas.length) {
          throw new Error(`El registro ${filas.length + 1} tiene ${actual.length} campos. Se esperaban ${columnas.length}.`);
        }
        if (filas.length >= MAX_FILAS || (filas.length + 1) * columnas.length > MAX_CELDAS) {
          throw new Error('Límite de 20 000 registros o 350 000 celdas superado.');
        }
        filas.push(actual);
      }
    }

    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (dentro) {
        if (c !== '"') valor += c;
        else if (texto[i + 1] === '"') { valor += '"'; i++; }
        else { dentro = false; cerrada = true; }
      } else if (c === sep) terminarCampo();
      else if (c === '\r' || c === '\n') {
        terminarFila();
        if (c === '\r' && texto[i + 1] === '\n') i++;
      } else if (cerrada && !/\s/.test(c)) {
        throw new Error('Hay texto inesperado después de las comillas de cierre.');
      } else if (c === '"') {
        if (valor.trim() || cerrada) throw new Error('Comillas inesperadas en un campo.');
        valor = '';
        dentro = true;
      } else if (!cerrada) valor += c;
    }
    if (dentro) throw new Error('Hay un campo con comillas sin cerrar.');
    if (fila.length || valor || cerrada) terminarFila();
    if (!filas.length) throw new Error('Incluye encabezados y al menos un registro.');
    return { columnas, filas, separador: sep };
  }

  function numero(texto, decimal = '.') {
    const valor = texto.trim();
    const patron = decimal === ','
      ? /^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/
      : /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/;
    if (!patron.test(valor)) return null;
    const n = Number(decimal === ',' ? valor.replaceAll('.', '').replace(',', '.') : valor.replaceAll(',', ''));
    return Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER ? n : null;
  }

  function metricas({ columnas, filas }, decimal) {
    const opciones = [];
    columnas.forEach((_, indice) => {
      let contieneNumero = false;
      for (const fila of filas) {
        if (!fila[indice]) continue;
        if (numero(fila[indice], decimal) === null) return;
        contieneNumero = true;
      }
      if (contieneNumero) opciones.push(indice);
    });
    return opciones;
  }

  function normalizar(texto) {
    return texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  }

  function filtrar(filas, busqueda) {
    const clave = normalizar(busqueda.trim());
    return clave ? filas.filter(fila => fila.some(celda => normalizar(celda).includes(clave))) : filas;
  }

  function agrupar(filas, grupo, metrica, decimal) {
    const mapa = new Map();
    let total = 0, validos = 0;
    for (const fila of filas) {
      const valor = metrica === -1 ? 1 : numero(fila[metrica], decimal);
      if (valor === null) continue;
      validos++;
      total += valor;
      const clave = fila[grupo] || null;
      mapa.set(clave, (mapa.get(clave) || 0) + valor);
    }
    const grupos = [...mapa.entries()].sort((a, b) => b[1] - a[1]);
    return { total, validos, grupos };
  }

  return { leerCSV, numero, metricas, filtrar, agrupar };
})();

if (typeof module !== 'undefined') module.exports = Trama;
