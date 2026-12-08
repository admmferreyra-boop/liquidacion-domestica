/* Liquidación Doméstica — app.js
   Orquestador: inicializa módulos, conecta eventos, maneja el flujo de cálculo
   Depende de: storage.js, categories.js, calculator.js, ui.js */

var LD = window.LD || {};

(function () {
  'use strict';

  var state = {
    ultimoCalculo: null
  };

  function periodoSeleccionado() {
    var v = LD.UI.getFormValues();
    return { mes: v.mes, anio: v.anio };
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

  function init() {
    var hoy = new Date();
    var formContainer = document.getElementById('form-container');
    if (formContainer) {
      LD.UI.renderForm(formContainer, LD.Categories.getAll(), { mes: hoy.getMonth() + 1, anio: hoy.getFullYear() });
    }

    LD.UI.bindFormEvents({
      onCalcular: handleCalcular,
      onPeriodoChange: function () {
        refrescarEscala();
        if (state.ultimoCalculo) handleCalcular(true);
      }
    });

    // Cuando llega la escala publicada (o se edita / importa), refrescar todo
    LD.Categories.onActualizacion(function () {
      refrescarEscala();
      if (state.ultimoCalculo) handleCalcular(true);
    });

    refrescarEscala();
    LD.UI.actualizarAntiguedadDisplay();
  }

  function handleCalcular(silencioso) {
    var formContainer = document.getElementById('form-container');
    var values = LD.UI.getFormValues();

    var errors = LD.UI.validateForm(values);
    LD.UI.showErrors(formContainer, errors);
    if (errors.length > 0) {
      if (!silencioso) LD.UI.scrollTo('form-section');
      return;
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
