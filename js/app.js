/* Liquidación Doméstica — app.js
   Orquestador: inicializa módulos, conecta eventos, maneja el flujo de cálculo
   Depende de: storage.js, categories.js, calculator.js, ui.js */

var LD = window.LD || {};

(function () {
  'use strict';

  var EMPLEADA_KEY = 'empleada';
  var CAMPOS_EMPLEADA = ['nombre', 'categoriaId', 'modalidad', 'tipoHoras', 'diasSemana', 'horasPorDia',
    'horasSemanales', 'horasMensuales', 'fechaIngreso', 'zonaDesfavorable'];

  var state = {
    ultimoCalculo: null
  };

  function fechaCorta(iso) {
    var p = iso.split('-');
    return parseInt(p[2], 10) + '/' + parseInt(p[1], 10);
  }

  function periodoSeleccionado() {
    var v = LD.UI.getFormValues();
    return { mes: v.mes, anio: v.anio };
  }

  /* Horas reales del mes para la modalidad "días fijos" */
  function horasCalendario(values, mes, anio) {
    var feriados = LD.Categories.getFeriados(anio);
    var r = LD.Calculator.horasDelMes(anio, mes, values.diasSemana, values.horasPorDia,
      feriados || {}, LD.Categories.getNoLaborables(anio));
    r.sinFeriados = !feriados;
    return r;
  }

  function textoHoras(r, mes, anio) {
    if (!r.dias) return '';
    var t = LD.Categories.nombrePeriodo(anio + '-' + (mes < 10 ? '0' : '') + mes);
    t = t.charAt(0).toUpperCase() + t.slice(1) + ': ' + r.dias + ' días × ' +
      (r.horas / r.dias).toString().replace('.', ',') + ' h = ' + r.horas.toString().replace('.', ',') + ' h';
    if (r.feriadosPagos.length) {
      t += ' (incluye ' + r.feriadosPagos.map(function (f) { return 'feriado ' + fechaCorta(f.fecha) + ' pago'; }).join(', ') + ')';
    }
    if (r.noLaborables.length) {
      t += '. ' + r.noLaborables.map(function (f) { return fechaCorta(f.fecha); }).join(', ') +
        ' es día no laborable: si no va, ajustá las horas a mano';
    }
    if (r.sinFeriados) t += '. Ojo: no están cargados los feriados de ' + anio + '.';
    return t + '.';
  }

  /* Completa horas (días fijos) y antigüedad para un mes dado */
  function valoresParaMes(base, mes, anio) {
    var v = {};
    for (var k in base) if (base.hasOwnProperty(k)) v[k] = base[k];
    v.mes = mes;
    v.anio = anio;
    v.antiguedadAnios = LD.UI.calcularAntiguedadDesdeFecha(v.fechaIngreso, mes, anio);
    if (v.tipoHoras === 'calendario') {
      var r = horasCalendario(v, mes, anio);
      v.horasMensuales = r.horas;
      v.horasSemanales = r.horasSemanales;
      v._horas = r;
    }
    return v;
  }

  function remuneracionDelMes(base, mes, anio) {
    var escala = LD.Categories.getEscala(mes, anio);
    var clave = anio + '-' + (mes < 10 ? '0' : '') + mes;
    if (escala.periodo !== clave) return null; // sin escala propia: no se compara
    var v = valoresParaMes(base, mes, anio);
    v.sacMeses = 0; v.vacaciones = false; v.otroImporte = 0; v.mejorSalarioSemestral = 0;
    var tabla = LD.Categories.aplicarAumentos(escala.categorias, mes, anio);
    var r = LD.Calculator.calcularSueldo(v, tabla);
    return r.error ? null : r.subtotal;
  }

  /* Meses del semestre trabajados según la fecha de ingreso */
  function mesesSemestre(fechaIngreso, mes, anio) {
    var inicioSem = new Date(anio, mes <= 6 ? 0 : 6, 1);
    var finMes = new Date(anio, mes, 0);
    if (!fechaIngreso) return mes <= 6 ? mes : mes - 6;
    var p = fechaIngreso.split('-');
    var ing = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    if (isNaN(ing.getTime())) return 0;
    var desde = ing > inicioSem ? ing : inicioSem;
    if (desde > finMes) return 0;
    var meses = Math.round(((finMes - desde) / 86400000 + 1) / 30.4167);
    return Math.max(0, Math.min(6, meses));
  }

  /* Indicador de escala + tabla de referencia del período elegido */
  function refrescarEscala() {
    var p = periodoSeleccionado();
    var escala = LD.Categories.getEscala(p.mes, p.anio);

    LD.UI.renderEstadoEscala(document.getElementById('escala-estado'), LD.Categories.getEstado(), escala);

    var tableContainer = document.getElementById('category-table-container');
    if (tableContainer) {
      var titulo = 'Valores de ' + LD.Categories.nombrePeriodo(escala.periodo) +
        (escala.resolucion ? ' — ' + escala.resolucion : '');
      LD.UI.renderCategoryTable(tableContainer, escala.categorias, function (catId, modalidad, campo, valor) {
        LD.Categories.update(catId, modalidad, campo, valor, escala.periodo);
      }, titulo);
    }
  }

  function refrescarHoras() {
    var v = LD.UI.getFormValues();
    if (v.tipoHoras !== 'calendario') { LD.UI.mostrarDetalleHoras(''); return; }
    LD.UI.mostrarDetalleHoras(textoHoras(horasCalendario(v, v.mes, v.anio), v.mes, v.anio));
  }

  function guardarEmpleada() {
    var v = LD.UI.getFormValues();
    var datos = { guardadaEl: new Date().toISOString().substring(0, 10) };
    for (var i = 0; i < CAMPOS_EMPLEADA.length; i++) datos[CAMPOS_EMPLEADA[i]] = v[CAMPOS_EMPLEADA[i]];
    var ok = LD.Storage.save(EMPLEADA_KEY, datos);
    LD.UI.mostrarEmpleadaGuardada(ok
      ? 'Guardado. La próxima vez que abras la app en este navegador ya aparece cargada.'
      : 'No se pudo guardar en este navegador.');
  }

  function init() {
    var hoy = new Date();
    var guardada = LD.Storage.load(EMPLEADA_KEY, null) || {};
    guardada.mes = hoy.getMonth() + 1;
    guardada.anio = hoy.getFullYear();

    var formContainer = document.getElementById('form-container');
    if (formContainer) {
      LD.UI.renderForm(formContainer, LD.Categories.getAll(), guardada);
    }

    LD.UI.bindFormEvents({
      onCalcular: handleCalcular,
      onHorasChange: refrescarHoras,
      onGuardarEmpleada: guardarEmpleada,
      onPeriodoChange: function () {
        refrescarEscala();
        if (state.ultimoCalculo) handleCalcular(true);
      }
    });

    // Cuando llega la escala publicada (o se edita / importa), refrescar todo
    LD.Categories.onActualizacion(function () {
      refrescarEscala();
      refrescarHoras();
      if (state.ultimoCalculo) handleCalcular(true);
    });

    refrescarEscala();
    refrescarHoras();
    LD.UI.actualizarAntiguedadDisplay();
  }

  function handleCalcular(silencioso) {
    var formContainer = document.getElementById('form-container');
    var form = LD.UI.getFormValues();

    var errors = LD.UI.validateForm(form);
    LD.UI.showErrors(formContainer, errors);
    if (errors.length > 0) {
      if (!silencioso) LD.UI.scrollTo('form-section');
      return;
    }

    var values = valoresParaMes(form, form.mes, form.anio);
    var esMesSAC = (values.mes === 6 || values.mes === 12);
    var sacMejorMes = '';

    if (esMesSAC) {
      if (!values.sacMeses) values.sacMeses = mesesSemestre(values.fechaIngreso, values.mes, values.anio);
      // Mejor remuneración del semestre entre los meses con escala cargada
      var mejor = 0, mejorClave = '', comparados = [];
      var desde = values.mes <= 6 ? 1 : 7;
      for (var m = desde; m <= values.mes; m++) {
        var rem = remuneracionDelMes(form, m, values.anio);
        if (rem === null) continue;
        comparados.push(m);
        if (rem > mejor) { mejor = rem; mejorClave = values.anio + '-' + (m < 10 ? '0' : '') + m; }
      }
      if (mejorClave) {
        sacMejorMes = LD.Categories.nombrePeriodo(mejorClave);
        if (comparados.length > 1) {
          var nombres = comparados.map(function (x) {
            return LD.Categories.nombrePeriodo(values.anio + '-' + (x < 10 ? '0' : '') + x).split(' ')[0];
          });
          sacMejorMes += ', el mejor entre ' + nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1];
        }
        if (mejor > (values.mejorSalarioSemestral || 0)) values.mejorSalarioSemestral = mejor;
        else sacMejorMes = '';
      }
    }

    var escala = LD.Categories.getEscala(values.mes, values.anio);
    var tabla = LD.Categories.aplicarAumentos(escala.categorias, values.mes, values.anio);
    var resultado = LD.Calculator.calcularSueldo(values, tabla);

    if (resultado.error) {
      LD.UI.showErrors(formContainer, [resultado.error]);
      return;
    }

    resultado.escala = {
      nombre: LD.Categories.nombrePeriodo(escala.periodo),
      resolucion: escala.resolucion,
      aviso: escala.aviso
    };
    resultado.nombre = values.nombre;
    resultado.sacMeses = values.sacMeses;
    resultado.sacMejorMes = resultado.sac > 0 ? sacMejorMes : '';
    if (values._horas) resultado.detalleHoras = textoHoras(values._horas, values.mes, values.anio);
    state.ultimoCalculo = resultado;

    var resultContainer = document.getElementById('result-container');
    if (resultContainer) {
      LD.UI.renderResults(resultContainer, resultado, silencioso === true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
