/* Liquidación Doméstica — ui.js
   Manipulación del DOM: renderizado de formulario, resultados, tabla de categorías, eventos
   No conoce storage ni calculator — recibe datos y callbacks desde app.js */

var LD = window.LD || {};

LD.UI = (function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /*  Formateo ARS: $X.XXX,XX                                           */
  /* ------------------------------------------------------------------ */
  function formatARS(monto) {
    if (monto === null || monto === undefined || isNaN(monto)) return '$0,00';
    var abs = Math.abs(monto);
    var entero = Math.floor(abs);
    var dec = Math.round((abs - entero) * 100);
    var signo = monto < 0 ? '-' : '';
    var str = String(entero);
    var partes = [];
    for (var i = str.length; i > 0; i -= 3) {
      partes.unshift(str.substring(Math.max(0, i - 3), i));
    }
    return signo + '$' + partes.join('.') + ',' + String(dec).padStart(2, '0');
  }

  /* Calcula antigüedad en años según regla ARCA:
     - El servicio se computa desde septiembre 2020 (no antes)
     - El primer 1% se cobra en septiembre 2021; +1% cada septiembre siguiente */
  function calcularAntiguedadDesdeFecha(fechaIngreso, mes, anio) {
    if (!fechaIngreso) return 0;
    var partes = fechaIngreso.split('-');
    if (partes.length !== 3) return 0;
    var ingreso = new Date(parseInt(partes[0], 10), parseInt(partes[1], 10) - 1, parseInt(partes[2], 10));
    if (isNaN(ingreso.getTime())) return 0;

    // El servicio se computa desde septiembre 2020 (ARCA); el 1% se cobra desde sep/2021
    var inicio = new Date(2020, 8, 1); // Septiembre 2020
    if (ingreso > inicio) inicio = ingreso; // Si ingresó después, desde esa fecha

    var fin = new Date(anio, mes - 1, 1);
    var diff = fin.getFullYear() - inicio.getFullYear();
    var m = fin.getMonth() - inicio.getMonth();
    if (m < 0 || (m === 0 && fin.getDate() < inicio.getDate())) {
      diff--;
    }
    return Math.max(0, diff);
  }

  /* ------------------------------------------------------------------ */
  /*  Renderizado del formulario                                        */
  /* ------------------------------------------------------------------ */
  function renderForm(container, categorias, savedState) {
    var meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];

    var opcionesCat = categorias.map(function (c) {
      var selCat = (savedState && savedState.categoriaId === c.id) ? ' selected' : '';
      return '<option value="' + c.id + '"' + selCat + '>' + c.nombre + '</option>';
    }).join('');

    var opcionesMes = meses.map(function (m, i) {
      var selected = (savedState && savedState.mes === (i + 1)) ? ' selected' : '';
      return '<option value="' + (i + 1) + '"' + selected + '>' + m + '</option>';
    }).join('');

    var anioActual = new Date().getFullYear();
    var opcionesAnio = '';
    for (var a = 2026; a <= Math.max(2030, anioActual + 1); a++) {
      var sel = (savedState && savedState.anio === a) ? ' selected' : (a === anioActual ? ' selected' : '');
      opcionesAnio += '<option value="' + a + '"' + sel + '>' + a + '</option>';
    }

    var s = savedState || {};
    var tipoH = s.tipoHoras || 'semanales';
    var diasSel = Array.isArray(s.diasSemana) ? s.diasSemana : [];
    var diasLabels = [[1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie'], [6, 'Sáb'], [0, 'Dom']];
    var diasHTML = diasLabels.map(function (d) {
      return '<label class="Form-checkbox Form-checkbox--dia">' +
        '<input type="checkbox" name="diasSemana" value="' + d[0] + '"' + (diasSel.indexOf(d[0]) !== -1 ? ' checked' : '') + '> ' +
        d[1] + '</label>';
    }).join('');

    /* SAC visible solo en Junio (6) o Diciembre (12) */
    var mesActual = s.mes || 1;
    var mostrarSAC = (mesActual === 6 || mesActual === 12);
    var estiloSAC = mostrarSAC ? '' : ' style="display:none"';

    var html =
      '<form id="form-liquidacion" class="Form" novalidate>' +

      /* Período */
      '<fieldset class="Form-fieldset">' +
        '<legend class="Form-legend">Período</legend>' +
        '<div class="Form-row Form-row--periodo">' +
          '<div class="Form-group">' +
            '<label class="Form-label" for="input-mes">Mes</label>' +
            '<select class="Form-input Form-select" id="input-mes">' + opcionesMes + '</select>' +
          '</div>' +
          '<div class="Form-group">' +
            '<label class="Form-label" for="input-anio">Año</label>' +
            '<select class="Form-input Form-select" id="input-anio">' + opcionesAnio + '</select>' +
          '</div>' +
        '</div>' +
      '</fieldset>' +

      /* Modalidad */
      '<fieldset class="Form-fieldset">' +
        '<legend class="Form-legend">Modalidad de liquidación</legend>' +
        '<div class="Form-radios">' +
          radioHTML('modalidad', 'diaria', 'Diaria', s.modalidad) +
          radioHTML('modalidad', 'semanal', 'Semanal', s.modalidad) +
          radioHTML('modalidad', 'quincenal', 'Quincenal', s.modalidad) +
          radioHTML('modalidad', 'mensual', 'Mensual', s.modalidad) +
          radioHTML('modalidad', 'otro', 'Otro', s.modalidad) +
        '</div>' +
      '</fieldset>' +

      /* Datos de la empleada */
      '<fieldset class="Form-fieldset">' +
        '<legend class="Form-legend">Datos de la empleada</legend>' +
        '<div class="Form-group">' +
          '<label class="Form-label" for="input-nombre">Nombre (opcional)</label>' +
          '<input class="Form-input" type="text" id="input-nombre" autocomplete="off" ' +
            'placeholder="Nombre y apellido" value="' + escaparAttr(s.nombre || '') + '">' +
        '</div>' +
        '<div class="Form-group">' +
          '<label class="Form-label" for="input-categoria">Categoría</label>' +
          '<select class="Form-input Form-select" id="input-categoria">' +
            '<option value="">— Seleccionar —</option>' +
            opcionesCat +
          '</select>' +
        '</div>' +
        '<div class="Form-radios Form-radios--retiro">' +
          '<span class="Form-label Form-label--inline">Modalidad de retiro</span>' +
          radioHTML('retiro', 'con_retiro', 'Con retiro', s.retiro) +
          radioHTML('retiro', 'sin_retiro', 'Sin retiro', s.retiro) +
        '</div>' +

        /* Tipo de horas */
        '<div class="Form-radios Form-radios--hs">' +
          '<span class="Form-label Form-label--inline">Tipo de horas</span>' +
          radioHTML('tipoHoras', 'calendario', 'Días fijos de la semana', s.tipoHoras) +
          radioHTML('tipoHoras', 'semanales', 'Horas semanales (promedio)', s.tipoHoras) +
          radioHTML('tipoHoras', 'mensuales', 'Horas mensuales totales', s.tipoHoras) +
        '</div>' +

        '<div class="Form-group" id="grupo-calendario"' + (tipoH === 'calendario' ? '' : ' style="display:none"') + '>' +
          '<span class="Form-label">Días que trabaja</span>' +
          '<div class="Form-checkboxes Form-checkboxes--dias">' + diasHTML + '</div>' +
          '<label class="Form-label" for="input-horas-dia">Horas por día</label>' +
          '<input class="Form-input" type="number" id="input-horas-dia" min="0.5" max="24" step="0.5" ' +
            'placeholder="Ej: 4" value="' + (s.horasPorDia || '') + '">' +
          '<small class="Form-helper">Cuenta los días reales del mes. Los feriados que caen en sus días se pagan igual.</small>' +
          '<small class="Form-helper Form-helper--visible" id="horas-calendario-detalle"></small>' +
        '</div>' +

        '<div class="Form-group" id="grupo-hs-semanales"' + (tipoH === 'semanales' ? '' : ' style="display:none"') + '>' +
          '<label class="Form-label" for="input-horas">Horas semanales</label>' +
          '<input class="Form-input" type="number" id="input-horas" min="0.5" max="168" step="0.5" ' +
            'placeholder="Ej: 40" value="' + (s.horasSemanales || '') + '">' +
        '</div>' +
        '<div class="Form-group" id="grupo-hs-mensuales"' + (tipoH === 'mensuales' ? '' : ' style="display:none"') + '>' +
          '<label class="Form-label" for="input-horas-mensuales">Horas mensuales totales</label>' +
          '<input class="Form-input" type="number" id="input-horas-mensuales" min="1" max="744" step="0.5" ' +
            'placeholder="Ej: 160" value="' + (s.horasMensuales || '') + '">' +
        '</div>' +

        '<div class="Form-group">' +
          '<label class="Form-label" for="input-fecha-ingreso">Fecha de ingreso</label>' +
          '<input class="Form-input" type="date" id="input-fecha-ingreso" ' +
            'value="' + (s.fechaIngreso || '') + '">' +
          '<small class="Form-helper">Antigüedad: 1% por año desde sep/2020 (ARCA)</small>' +
          '<small class="Form-helper" id="antiguedad-calculada"></small>' +
        '</div>' +
        '<div class="Form-actions Form-actions--secundarias">' +
          '<button type="button" class="Button Button--secondary" id="btn-guardar-empleada">Guardar datos de la empleada</button>' +
          '<small class="Form-helper" id="empleada-guardada">' +
            (s.guardadaEl ? 'Datos guardados en este navegador.' : 'Se guardan solo en este navegador, para no cargarlos cada mes.') +
          '</small>' +
        '</div>' +
      '</fieldset>' +

      /* Adicionales */
      '<fieldset class="Form-fieldset">' +
        '<legend class="Form-legend">Adicionales</legend>' +
        '<div class="Form-checkboxes">' +
          '<label class="Form-checkbox">' +
            '<input type="checkbox" id="check-zona" ' + (s.zonaDesfavorable ? 'checked' : '') + '> ' +
            'Zona desfavorable (31% — provincias del sur)' +
          '</label>' +
          '<label class="Form-checkbox">' +
            '<input type="checkbox" id="check-vacaciones" ' + (s.vacaciones ? 'checked' : '') + '> ' +
            'Vacaciones proporcionales (según LCT)' +
          '</label>' +
        '</div>' +

        /* SAC — solo visible en Junio y Diciembre */
        '<div class="Form-group" id="grupo-sac" ' + estiloSAC + '>' +
          '<label class="Form-label" for="input-sac-meses">Meses trabajados en el semestre (SAC)</label>' +
          '<input class="Form-input" type="number" id="input-sac-meses" min="0" max="6" step="1" ' +
            'placeholder="Automático según fecha de ingreso" value="' + (s.sacMeses || '') + '">' +
          '<label class="Form-label Form-label--secondary" for="input-sac-mejor-sueldo">' +
            'Mejor sueldo del semestre (opcional)' +
          '</label>' +
          '<input class="Form-input" type="number" id="input-sac-mejor-sueldo" min="0" step="0.01" ' +
            'placeholder="Ej: 500000" value="' + (s.mejorSalarioSemestral || '') + '">' +
          '<small class="Form-helper">Con días fijos, la app compara sola los meses del semestre que tienen escala cargada. ' +
            'Si algún mes tuvo un sueldo mayor (horas extra, otro valor), ingresalo acá.</small>' +
        '</div>' +

        /* Otro importe extra */
        '<div class="Form-row">' +
          '<div class="Form-group Form-group--half">' +
            '<label class="Form-label" for="input-otro-label">Concepto extra (opcional)</label>' +
            '<input class="Form-input" type="text" id="input-otro-label" ' +
              'placeholder="Ej: Bono" value="' + (s.otroLabel || '') + '">' +
          '</div>' +
          '<div class="Form-group Form-group--half">' +
            '<label class="Form-label" for="input-otro-importe">Importe $</label>' +
            '<input class="Form-input" type="number" id="input-otro-importe" min="0" step="0.01" ' +
              'placeholder="0,00" value="' + (s.otroImporte || '') + '">' +
          '</div>' +
        '</div>' +
      '</fieldset>' +

      /* Botón calcular */
      '<div class="Form-actions">' +
        '<button type="submit" class="Button Button--primary" id="btn-calcular">Calcular Liquidación</button>' +
      '</div>' +

      '</form>';

    container.innerHTML = html;
  }

  function escaparAttr(t) {
    return String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function radioHTML(name, value, label, selected) {
    var checked = (selected === value) ? ' checked' : '';
    // Por defecto seleccionar primer radio si no hay selección
    if (!selected && name === 'modalidad' && value === 'mensual') checked = ' checked';
    if (!selected && name === 'retiro' && value === 'con_retiro') checked = ' checked';
    if (!selected && name === 'tipoHoras' && value === 'semanales') checked = ' checked';
    return (
      '<label class="Form-radio">' +
        '<input type="radio" name="' + name + '" value="' + value + '"' + checked + '> ' +
        '<span>' + label + '</span>' +
      '</label>'
    );
  }

  /* ------------------------------------------------------------------ */
  /*  Lectura de valores del formulario                                 */
  /* ------------------------------------------------------------------ */
  function getFormValues() {
    var modalidadEl = document.querySelector('input[name="modalidad"]:checked');
    var retiroEl = document.querySelector('input[name="retiro"]:checked');
    var tipoHorasEl = document.querySelector('input[name="tipoHoras"]:checked');
    var diasEls = document.querySelectorAll('input[name="diasSemana"]:checked');
    var diasSemana = [];
    for (var di = 0; di < diasEls.length; di++) diasSemana.push(parseInt(diasEls[di].value, 10));

    return {
      mes: parseInt(document.getElementById('input-mes').value, 10) || 1,
      anio: parseInt(document.getElementById('input-anio').value, 10) || 2026,
      modalidadPeriodo: modalidadEl ? modalidadEl.value : 'mensual',
      categoriaId: parseInt(document.getElementById('input-categoria').value, 10) || 0,
      modalidad: retiroEl ? retiroEl.value : 'con_retiro',
      tipoHoras: tipoHorasEl ? tipoHorasEl.value : 'semanales',
      horasSemanales: parseFloat(document.getElementById('input-horas').value) || 0,
      horasMensuales: parseFloat(document.getElementById('input-horas-mensuales').value) || 0,
      diasSemana: diasSemana,
      horasPorDia: parseFloat(document.getElementById('input-horas-dia').value) || 0,
      nombre: document.getElementById('input-nombre').value.trim(),
      antiguedadAnios: calcularAntiguedadDesdeFecha(
        document.getElementById('input-fecha-ingreso').value,
        parseInt(document.getElementById('input-mes').value, 10) || 1,
        parseInt(document.getElementById('input-anio').value, 10) || 2026
      ),
      fechaIngreso: document.getElementById('input-fecha-ingreso').value,
      zonaDesfavorable: document.getElementById('check-zona').checked,
      vacaciones: document.getElementById('check-vacaciones').checked,
      sacMeses: parseInt(document.getElementById('input-sac-meses').value, 10) || 0,
      mejorSalarioSemestral: parseFloat(document.getElementById('input-sac-mejor-sueldo').value) || 0,
      otroLabel: document.getElementById('input-otro-label').value.trim(),
      otroImporte: parseFloat(document.getElementById('input-otro-importe').value) || 0
    };
  }

  /* ------------------------------------------------------------------ */
  /*  Validación del formulario                                         */
  /* ------------------------------------------------------------------ */
  function validateForm(values) {
    var errors = [];
    if (!values.categoriaId || values.categoriaId < 1) {
      errors.push('Seleccioná una categoría');
    }
    if (values.tipoHoras === 'calendario') {
      if (!values.diasSemana || values.diasSemana.length === 0) errors.push('Marcá los días que trabaja');
      if (!(values.horasPorDia > 0) || values.horasPorDia > 24) errors.push('Las horas por día deben ser entre 0,5 y 24');
    } else if (values.tipoHoras === 'semanales' || values.tipoHoras === undefined) {
      if (values.horasSemanales <= 0 || values.horasSemanales > 168) {
        errors.push('Las horas semanales deben ser entre 1 y 168');
      }
    } else if (values.tipoHoras === 'mensuales') {
      if (values.horasMensuales <= 0 || values.horasMensuales > 744) {
        errors.push('Las horas mensuales deben ser entre 1 y 744');
      }
    }
    if (values.sacMeses < 0 || values.sacMeses > 6) {
      errors.push('Los meses trabajados para SAC deben ser entre 0 y 6');
    }
    return errors;
  }

  /* ------------------------------------------------------------------ */
  /*  Renderizado de resultados                                         */
  /* ------------------------------------------------------------------ */
  function renderResults(container, result, sinScroll) {
    var rows = [
      { label: 'Básico', value: result.basico, highlight: false },
      { label: 'Antigüedad', value: result.antiguedad, highlight: false }
    ];

    if (result.zonaDesfavorable > 0) {
      rows.push({ label: 'Zona desfavorable (31%)', value: result.zonaDesfavorable, highlight: false });
    }

    var subtotalLabel = (result.sac > 0 || result.vacaciones > 0 || result.otroImporte > 0) ? 'Sueldo del mes' : 'Subtotal';
    var rowsBeforeSubtotal = rows.length;
    rows.push({ label: subtotalLabel, value: result.subtotal, highlight: false });

    if (result.sac > 0) {
      var sacLabel = result.sacUsaMejorSalario
        ? ('Aguinaldo (SAC) sobre el mejor sueldo del semestre (' + formatARS(result.baseSAC) + (result.sacMejorMes ? ', ' + result.sacMejorMes : '') + ')')
        : ('Aguinaldo (SAC) sobre ' + formatARS(result.baseSAC) + (result.sacMejorMes ? ' (' + result.sacMejorMes + ')' : ''));
      if (result.sacMeses && result.sacMeses < 6) sacLabel += ' · ' + result.sacMeses + '/6 meses';
      rows.push({ label: sacLabel, value: result.sac, highlight: false });
    }
    if (result.vacaciones > 0) {
      rows.push({ label: 'Vacaciones proporcionales', value: result.vacaciones, highlight: false });
    }
    if (result.otroImporte > 0) {
      var label = result.otroLabel || 'Otro concepto';
      rows.push({ label: label, value: result.otroImporte, highlight: false });
    }

    var rowsHTML = rows.map(function (r) {
      return (
        '<tr class="Result-row">' +
          '<td class="Result-label">' + r.label + '</td>' +
          '<td class="Result-value">' + formatARS(r.value) + '</td>' +
        '</tr>'
      );
    }).join('');

    var html =
      '<table class="Result">' +
        '<thead class="Result-head">' +
          '<tr><th>Concepto</th><th>Monto</th></tr>' +
        '</thead>' +
        '<tbody>' +
          rowsHTML +
          '<tr class="Result-row Result-row--total">' +
            '<td class="Result-label Result-label--total"><strong>TOTAL</strong></td>' +
            '<td class="Result-value Result-value--total"><strong>' + formatARS(result.total) + '</strong></td>' +
          '</tr>' +
        '</tbody>' +
      '</table>';

    if (result.detalleHoras) {
      html = '<p class="EscalaAplicada">' + result.detalleHoras + '</p>' + html;
    }
    if (result.nombre) {
      html = '<p class="EscalaAplicada">Empleada: <strong>' + escaparAttr(result.nombre) + '</strong></p>' + html;
    }

    if (result.escala) {
      html =
        '<p class="EscalaAplicada">Escala aplicada: <strong>' + result.escala.nombre + '</strong>' +
          (result.escala.resolucion ? ' · ' + result.escala.resolucion : '') + '</p>' +
        (result.escala.aviso ? '<p class="EscalaEstado EscalaEstado--warning">' + result.escala.aviso + '</p>' : '') +
        html;
    }

    container.innerHTML = html;

    var section = document.getElementById('result-section');
    if (section) {
      section.classList.remove('u-hidden');
      if (!sinScroll) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Renderizado de tabla de categorías                                */
  /* ------------------------------------------------------------------ */
  function renderCategoryTable(container, categorias, editHandler, titulo) {
    var modalidades = ['con_retiro', 'sin_retiro'];
    var modLabels = { con_retiro: 'Con retiro', sin_retiro: 'Sin retiro' };

    var html =
      '<div class="CategoryTable-header">' +
        '<h3 class="CategoryTable-title">' + (titulo || 'Valores de referencia') + '</h3>' +
      '</div>' +
      '<div class="CategoryTable-wrapper">' +
        '<table class="CategoryTable">' +
          '<thead>' +
            '<tr>' +
              '<th>Categoría</th>';

    for (var m = 0; m < modalidades.length; m++) {
      var modKey = modalidades[m];
      html += '<th class="CategoryTable-col--mod">' + modLabels[modKey] + '<br><small>hora</small></th>';
      html += '<th class="CategoryTable-col--mod">' + modLabels[modKey] + '<br><small>mensual</small></th>';
    }

    html += '</tr></thead><tbody>';

    for (var i = 0; i < categorias.length; i++) {
      var cat = categorias[i];
      html += '<tr class="CategoryTable-row">' +
        '<td class="CategoryTable-cell CategoryTable-cell--name">' +
          '<strong>' + cat.nombre + '</strong><br><small>' + cat.descripcion + '</small>' +
        '</td>';

      for (var m2 = 0; m2 < modalidades.length; m2++) {
        var modKey2 = modalidades[m2];
        var rates = cat.modalidades[modKey2];
        if (rates) {
          html +=
            '<td class="CategoryTable-cell CategoryTable-cell--editable" ' +
              'data-cat-id="' + cat.id + '" data-modalidad="' + modKey2 + '" data-campo="valor_hora">' +
              formatARS(rates.valor_hora) +
            '</td>' +
            '<td class="CategoryTable-cell CategoryTable-cell--editable" ' +
              'data-cat-id="' + cat.id + '" data-modalidad="' + modKey2 + '" data-campo="valor_mensual">' +
              formatARS(rates.valor_mensual) +
            '</td>';
        } else {
          html +=
            '<td class="CategoryTable-cell CategoryTable-cell--na">—</td>' +
            '<td class="CategoryTable-cell CategoryTable-cell--na">—</td>';
        }
      }

      html += '</tr>';
    }

    html += '</tbody></table></div>';

    container.innerHTML = html;

    // Binding inline edit: click en celda → input temporal
    var celdas = container.querySelectorAll('.CategoryTable-cell--editable');
    for (var ci = 0; ci < celdas.length; ci++) {
      celdas[ci].addEventListener('click', function (e) {
        var celda = e.currentTarget;
        if (celda.querySelector('input')) return; // ya editando

        var currentText = celda.textContent.trim();
        var currentValue = parseFloat(
          currentText.replace(/[^0-9,]/g, '').replace(',', '.')
        ) || 0;

        var input = document.createElement('input');
        input.type = 'number';
        input.step = '0.01';
        input.min = '0.01';
        input.className = 'CategoryTable-input';
        input.value = currentValue;

        celda.textContent = '';
        celda.appendChild(input);
        input.focus();
        input.select();

        function finalize(save) {
          var newVal = save ? parseFloat(input.value) : null;
          if (save && !isNaN(newVal) && newVal > 0) {
            celda.textContent = LD.UI.formatARS(newVal);
            if (typeof editHandler === 'function') {
              editHandler(
                parseInt(celda.getAttribute('data-cat-id'), 10),
                celda.getAttribute('data-modalidad'),
                celda.getAttribute('data-campo'),
                newVal
              );
            }
          } else {
            celda.textContent = currentText;
            if (save) {
              alert('El valor debe ser un número positivo');
            }
          }
        }

        input.addEventListener('blur', function () { finalize(true); });
        input.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); }
          if (ev.key === 'Escape') { ev.preventDefault(); finalize(false); }
        });
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Error display                                                     */
  /* ------------------------------------------------------------------ */
  function showErrors(container, errors) {
    if (!errors || errors.length === 0) {
      var existing = container.querySelector('.Form-errors');
      if (existing) existing.remove();
      return;
    }
    var html = '<div class="Form-errors" role="alert">' +
      '<p class="Form-errors-title">Corregí los siguientes errores:</p>' +
      '<ul class="Form-errors-list">';
    for (var i = 0; i < errors.length; i++) {
      html += '<li>' + errors[i] + '</li>';
    }
    html += '</ul></div>';

    // Remover errores previos
    var existing2 = container.querySelector('.Form-errors');
    if (existing2) existing2.remove();

    container.insertAdjacentHTML('afterbegin', html);
  }

  function showMessage(container, type, text) {
    var className = type === 'error' ? 'Message--error' : 'Message--success';
    var html = '<div class="Message ' + className + '">' + text + '</div>';
    container.insertAdjacentHTML('afterbegin', html);
  }

  /* ------------------------------------------------------------------ */
  /*  Binding de eventos del formulario                                 */
  /* ------------------------------------------------------------------ */
  function bindFormEvents(handlers) {
    var form = document.getElementById('form-liquidacion');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (typeof handlers.onCalcular === 'function') {
        handlers.onCalcular();
      }
    });

    var categoriaSelect = document.getElementById('input-categoria');
    if (categoriaSelect && typeof handlers.onCategoriaChange === 'function') {
      categoriaSelect.addEventListener('change', function () {
        handlers.onCategoriaChange(getFormValues().categoriaId);
      });
    }

    /* Cambio de mes → mostrar/ocultar SAC */
    var mesSelect = document.getElementById('input-mes');
    if (mesSelect) {
      mesSelect.addEventListener('change', function () {
        var mes = parseInt(this.value, 10) || 1;
        var grupoSAC = document.getElementById('grupo-sac');
        if (grupoSAC) {
          grupoSAC.style.display = (mes === 6 || mes === 12) ? '' : 'none';
        }
      });
    }

    /* Cambio de tipo de horas */
    var radiosTipoHoras = document.querySelectorAll('input[name="tipoHoras"]');
    for (var r = 0; r < radiosTipoHoras.length; r++) {
      radiosTipoHoras[r].addEventListener('change', function () {
        var tipo = this.value;
        var grpSem = document.getElementById('grupo-hs-semanales');
        var grpMes = document.getElementById('grupo-hs-mensuales');
        var grpCal = document.getElementById('grupo-calendario');
        if (grpSem) grpSem.style.display = (tipo === 'semanales') ? '' : 'none';
        if (grpMes) grpMes.style.display = (tipo === 'mensuales') ? '' : 'none';
        if (grpCal) grpCal.style.display = (tipo === 'calendario') ? '' : 'none';
        if (typeof handlers.onHorasChange === 'function') handlers.onHorasChange();
      });
    }

    /* Fecha de ingreso → mostrar antigüedad calculada */
    var fechaInput = document.getElementById('input-fecha-ingreso');
    if (fechaInput) {
      fechaInput.addEventListener('change', function () {
        actualizarAntiguedadDisplay();
      });
    }

    /* También al cambiar mes/año */
    if (mesSelect) {
      mesSelect.addEventListener('change', actualizarAntiguedadDisplay);
    }
    var anioSelect = document.getElementById('input-anio');
    if (anioSelect) {
      anioSelect.addEventListener('change', actualizarAntiguedadDisplay);
    }

    /* Días / horas por día → recalcular el detalle de horas del mes */
    if (typeof handlers.onHorasChange === 'function') {
      var diasInputs = document.querySelectorAll('input[name="diasSemana"]');
      for (var dd = 0; dd < diasInputs.length; dd++) diasInputs[dd].addEventListener('change', handlers.onHorasChange);
      var hpd = document.getElementById('input-horas-dia');
      if (hpd) hpd.addEventListener('input', handlers.onHorasChange);
      if (mesSelect) mesSelect.addEventListener('change', handlers.onHorasChange);
      if (anioSelect) anioSelect.addEventListener('change', handlers.onHorasChange);
    }

    var btnGuardar = document.getElementById('btn-guardar-empleada');
    if (btnGuardar && typeof handlers.onGuardarEmpleada === 'function') {
      btnGuardar.addEventListener('click', handlers.onGuardarEmpleada);
    }

    /* Cambio de período → cambia la escala aplicable */
    if (typeof handlers.onPeriodoChange === 'function') {
      if (mesSelect) mesSelect.addEventListener('change', handlers.onPeriodoChange);
      if (anioSelect) anioSelect.addEventListener('change', handlers.onPeriodoChange);
    }
  }

  function actualizarAntiguedadDisplay() {
    var fechaInput = document.getElementById('input-fecha-ingreso');
    var helper = document.getElementById('antiguedad-calculada');
    if (!fechaInput || !helper) return;
    var mes = parseInt(document.getElementById('input-mes').value, 10) || 1;
    var anio = parseInt(document.getElementById('input-anio').value, 10) || 2026;
    var años = calcularAntiguedadDesdeFecha(fechaInput.value, mes, anio);
    if (años > 0) {
      var pct = Math.min(años, 20);
      helper.textContent = 'Antigüedad: ' + años + ' año' + (años !== 1 ? 's' : '') + ' → ' + pct + '% (desde sep/2020)';
      helper.className = 'Form-helper Form-helper--visible';
    } else if (fechaInput.value) {
      helper.textContent = 'Antigüedad: 0 años — aún no cumple un año desde sep/2020';
      helper.className = 'Form-helper Form-helper--visible';
    } else {
      helper.textContent = '';
      helper.className = 'Form-helper';
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Binding de eventos de la tabla de categorías                      */
  /* ------------------------------------------------------------------ */
  function bindCategoryEvents(handlers) {
    var exportBtn = document.getElementById('btn-export-json');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        if (typeof handlers.onExportJSON === 'function') handlers.onExportJSON();
      });
    }

    var importInput = document.getElementById('btn-import-json');
    if (importInput) {
      importInput.addEventListener('change', function (e) {
        if (e.target.files.length > 0 && typeof handlers.onImportJSON === 'function') {
          handlers.onImportJSON(e.target.files[0]);
        }
        // Reset para permitir re-importar el mismo archivo
        e.target.value = '';
      });
    }

    var resetBtn = document.getElementById('btn-reset-defaults');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (typeof handlers.onResetDefaults === 'function') {
          if (confirm('¿Restaurar valores default de AFIP? Esto descartará cualquier cambio manual.')) {
            handlers.onResetDefaults();
          }
        }
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Utilidades                                                        */
  /* ------------------------------------------------------------------ */
  function scrollTo(elementId) {
    var el = document.getElementById(elementId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ------------------------------------------------------------------ */
  /*  Indicador de escala vigente                                       */
  /* ------------------------------------------------------------------ */
  function fechaCorta(iso) {
    if (!iso) return '—';
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function renderEstadoEscala(container, estado, escala) {
    if (!container) return;
    var tipo = 'ok';
    var texto;
    var ultima = LD.Categories.nombrePeriodo(estado.ultimoPeriodo);

    if (estado.descarga === 'pendiente') {
      tipo = 'info';
      texto = 'Buscando la escala vigente…';
    } else if (estado.origen === 'importada') {
      tipo = 'info';
      texto = 'Usando una tabla importada manualmente (última escala: ' + ultima + ').';
    } else if (estado.desactualizada) {
      tipo = 'warning';
      texto = 'La escala no se verifica desde el ' + fechaCorta(estado.ultimaVerificacion) +
        '. Revisá que no haya un aumento nuevo antes de pagar.';
    } else if (estado.descarga === 'error') {
      tipo = 'info';
      texto = 'Sin conexión: se usa la última escala guardada (' + ultima + ', verificada el ' +
        fechaCorta(estado.ultimaVerificacion) + ').';
    } else {
      texto = 'Escala actualizada automáticamente · última publicada: ' + ultima +
        ' · verificada el ' + fechaCorta(estado.ultimaVerificacion);
    }

    var detalle = escala
      ? '<span class="EscalaEstado-detalle">Para el período elegido se aplica <strong>' +
          LD.Categories.nombrePeriodo(escala.periodo) + '</strong>' +
          (escala.resolucion ? ' (' + escala.resolucion + ')' : '') + '.</span>'
      : '';
    var editada = estado.editada
      ? '<span class="EscalaEstado-detalle">Hay valores editados a mano en esta sesión.</span>'
      : '';

    container.className = 'EscalaEstado EscalaEstado--' + tipo;
    container.innerHTML = '<span class="EscalaEstado-texto">' + texto + '</span>' + detalle + editada;
  }

  return {
    formatARS: formatARS,
    renderForm: renderForm,
    getFormValues: getFormValues,
    validateForm: validateForm,
    renderResults: renderResults,
    renderCategoryTable: renderCategoryTable,
    showErrors: showErrors,
    showMessage: showMessage,
    bindFormEvents: bindFormEvents,
    bindCategoryEvents: bindCategoryEvents,
    renderEstadoEscala: renderEstadoEscala,
    scrollTo: scrollTo,
    calcularAntiguedadDesdeFecha: calcularAntiguedadDesdeFecha,
    mostrarDetalleHoras: function (texto) {
      var el = document.getElementById('horas-calendario-detalle');
      if (el) el.textContent = texto || '';
    },
    mostrarEmpleadaGuardada: function (texto) {
      var el = document.getElementById('empleada-guardada');
      if (el) el.textContent = texto;
    },
    actualizarAntiguedadDisplay: actualizarAntiguedadDisplay
  };
})();
