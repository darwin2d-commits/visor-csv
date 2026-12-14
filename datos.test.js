'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { leerCSV, numero, metricas, filtrar, agrupar } = require('./datos.js');

test('detecta el separador desde la cabecera, elimina BOM y admite CRLF', () => {
  const datos = leerCSV('\uFEFF"Producto, color";Valor\r\nTaza;7,50\r\nVaso;9,00\r\n');
  assert.equal(datos.separador, ';');
  assert.deepEqual(datos.columnas, ['Producto, color', 'Valor']);
  assert.deepEqual(datos.filas, [['Taza', '7,50'], ['Vaso', '9,00']]);
});

test('conserva comas, comillas dobles escapadas, saltos internos y campos vacíos', () => {
  const datos = leerCSV('Nombre,Comentario,Valor\n"A, B","Dijo ""hola""\ny salió",\nC,,10');
  assert.equal(datos.separador, ',');
  assert.deepEqual(datos.filas, [['A, B', 'Dijo "hola"\ny salió', ''], ['C', '', '10']]);
});

test('admite TSV y selección de separador explícita', () => {
  assert.equal(leerCSV('A\tB\nuno\t2').separador, '\t');
  assert.deepEqual(leerCSV('A,B;C\nuno;2', ';').columnas, ['A,B', 'C']);
});

test('rechaza estructuras ambiguas, datos binarios y registros incompletos', () => {
  for (const texto of ['', 'A,A\n1,2', ',B\n1,2', 'A,B\nx', 'A,B\n"campo,2', 'A,B\n"x"y,2', 'A,B\n\0,2']) {
    assert.throws(() => leerCSV(texto));
  }
  assert.throws(() => leerCSV('A,B\n' + 'x,1\n'.repeat(20001)), /20 000/);
});

test('valida signos, millares, decimales y cadenas no numéricas', () => {
  assert.equal(numero('1.234,56', ','), 1234.56);
  assert.equal(numero('-1,234.56', '.'), -1234.56);
  assert.equal(numero('0'), 0);
  for (const valor of ['1,23,456', '$5', 'NaN', '1e6', '99%', ' ', '1.2.3', '+']) {
    assert.equal(numero(valor), null);
  }
});

test('solo ofrece sumas de columnas numéricas completas y omite blancos', () => {
  const datos = leerCSV('Equipo;Cantidad;Coste;Otro\nA;1;3,50;\nB;2;;\nA;3;-1,00;');
  assert.deepEqual(metricas(datos, ','), [1, 2]);
  assert.deepEqual(metricas(datos, '.'), [1]);
  assert.deepEqual(agrupar(datos.filas, 0, 2, ','), { total: 2.5, validos: 2, grupos: [['A', 2.5]] });
});

test('busca con independencia de tildes y mayúsculas y combina filtros y recuento', () => {
  const datos = leerCSV('Ciudad,Artículo\nQuito,Lámina\nCuenca,LÁMINA\nQuito,Vaso');
  const filas = filtrar(datos.filas, 'lamina');
  assert.equal(filas.length, 2);
  assert.equal(agrupar(filas, 0, -1).total, 2);
  assert.equal(filtrar(datos.filas, 'no existe').length, 0);
});

test('agrupa sin colisiones con nombres reservados y admite grupos negativos y sin etiqueta', () => {
  const filas = [['__proto__', '-4'], ['Otra', '0'], ['', '3'], ['__proto__', '2']];
  const resultado = agrupar(filas, 0, 1, '.');
  assert.equal(resultado.total, 1);
  assert.deepEqual(resultado.grupos, [[null, 3], ['Otra', 0], ['__proto__', -2]]);
});
