/* Liquidación Doméstica — calculator.js
   Funciones puras de liquidación: básico, antigüedad, suma NR, SAC, vacaciones, zona desfavorable
   Sin side effects, sin DOM, sin storage */

var LD = window.LD || {};

LD.Calculator = (function () {
  'use strict';

  function redondear(v) {
    return Math.round(v * 100) / 100;
  }

  /**
   * Calcula el básico.
   * tipoHoras: 'semanales' | 'mensuales'
   * Si es semanales: < 24h → valor_hora × horas_mes ; ≥ 24h → valor_mensual
   * Si es mensuales: úsalas directamente para valor_hora o valor_mensual según threshold
   */
  function calcularBasico(categoriaId, modalidad, horasSemanales, horasMensuales, tipoHoras, tabla) {
    if (!tabla || !Array.isArray(tabla)) return 0;
    if (!modalidad) return 0;

    var cat = null;
    for (var i = 0; i < tabla.length; i++) {
      if (tabla[i].id === categoriaId) { cat = tabla[i]; break; }
    }
    if (!cat) return 0;

    var rates = cat.modalidades[modalidad];
    if (!rates) return 0;

    if (tipoHoras === 'calendario') {
      // horasMensuales = horas reales del mes (incluye feriados pagos). Desde 24 h semanales rige el mensual
      if ((parseFloat(horasSemanales) || 0) >= 24) return rates.valor_mensual;
      return redondear(rates.valor_hora * (parseFloat(horasMensuales) || 0));
    }

    if (tipoHoras === 'mensuales') {
      var hm = parseFloat(horasMensuales) || 0;
      return redondear(rates.valor_hora * hm);
    }

    // tipoHoras === 'semanales' (default)
    var hs = parseFloat(horasSemanales) || 0;
    if (hs < 24) {
      var horasMes = redondear(hs * 52 / 12);
      return redondear(rates.valor_hora * horasMes);
    } else {
      return rates.valor_mensual;
    }
  }

  /**
   * Horas reales de un mes según los días de la semana trabajados.
   * diasSemana: array de 0 (domingo) a 6 (sábado). horasPorDia: número.
   * feriados: mapa { 'AAAA-MM-DD': nombre } — si un feriado cae en día de trabajo se paga igual.
   * noLaborables: mapa — se informan pero se cuentan como día trabajado (son optativos).
   */
  function horasDelMes(anio, mes, diasSemana, horasPorDia, feriados, noLaborables) {
    var res = { dias: 0, horas: 0, horasSemanales: 0, feriadosPagos: [], noLaborables: [] };
    var hpd = parseFloat(horasPorDia) || 0;
    if (!Array.isArray(diasSemana) || diasSemana.length === 0 || hpd <= 0) return res;
    var ultimo = new Date(anio, mes, 0).getDate();
    for (var d = 1; d <= ultimo; d++) {
      var dow = new Date(anio, mes - 1, d).getDay();
      if (diasSemana.indexOf(dow) === -1) continue;
      var iso = anio + '-' + (mes < 10 ? '0' : '') + mes + '-' + (d < 10 ? '0' : '') + d;
      res.dias++;
      if (feriados && feriados[iso]) res.feriadosPagos.push({ fecha: iso, nombre: feriados[iso] });
      else if (noLaborables && noLaborables[iso]) res.noLaborables.push({ fecha: iso, nombre: noLaborables[iso] });
    }
    res.horas = redondear(res.dias * hpd);
    res.horasSemanales = redondear(diasSemana.length * hpd);
    return res;
  }

  /**
   * Antigüedad: 1% por año, máx 20%
   */
  function calcularAntiguedad(basico, anios) {
    var a = parseInt(anios, 10) || 0;
    var pct = Math.min(a, 20);
    return redondear(basico * pct / 100);
  }

  /**
   * Zona desfavorable: 31% del básico (solo provincias del sur)
   */
  function calcularZonaDesfavorable(basico) {
    return redondear(basico * 0.31);
  }

  /**
   * Suma no remunerativa según horas semanales.
   * Los montos se leen desde categories.js (actualizables vía data/afip-defaults.json)
   */
  function calcularSumaNoRemunerativa(horasSemanales) {
    var brackets = (LD.Categories.getSnrBrackets && LD.Categories.getSnrBrackets()) || [];
    var hs = parseFloat(horasSemanales) || 0;

    for (var i = 0; i < brackets.length; i++) {
      var b = brackets[i];
      var minOk = (b.minHoras === undefined || hs >= b.minHoras);
      var maxOk = (b.maxHoras === undefined || hs < b.maxHoras);
      // Para el último bracket sin maxHoras (≥ 16h)
      if (b.minHoras !== undefined && b.maxHoras === undefined && hs >= b.minHoras) {
        return b.monto;
      }
      if (minOk && maxOk) {
        return b.monto;
      }
    }
    return 4000; // fallback seguro
  }

  /**
   * SAC proporcional: (mejor_salario / 2) × (meses_trabajados / 6)
   */
  function calcularSAC(mejorSalario, mesesTrabajados) {
    var meses = parseInt(mesesTrabajados, 10) || 0;
    if (meses <= 0) return 0;
    return redondear((mejorSalario / 2) * (meses / 6));
  }

  /**
   * Vacaciones según LCT:
   *   < 5 años → 14 días
   *   5-9 años → 21 días
   *   10-19 años → 28 días
   *   ≥ 20 años → 35 días
   *   Valor: (básico / 25) × días
   */
  function calcularVacaciones(basico, antiguedadAnios) {
    var anios = parseInt(antiguedadAnios, 10) || 0;
    var dias;
    if (anios < 5) dias = 14;
    else if (anios < 10) dias = 21;
    else if (anios < 20) dias = 28;
    else dias = 35;
    return redondear((basico / 25) * dias);
  }

  /**
   * Cálculo completo de liquidación.
   * input: { categoriaId, modalidad, horasSemanales, horasMensuales, tipoHoras,
   *          antiguedadAnios, sumaNR, zonaDesfavorable, vacaciones, sacMeses,
   *          mejorSalarioSemestral, otroImporte, otroLabel }
   * tabla: array de categorías desde categories.js
   */
  function calcularSueldo(inputs, tabla) {
    if (!inputs || !tabla) {
      return { error: 'Faltan datos de entrada o tabla de categorías' };
    }

    var modalidad = inputs.modalidad || 'con_retiro';
    var tipoHoras = inputs.tipoHoras || 'semanales';

    var basico = calcularBasico(
      inputs.categoriaId, modalidad,
      inputs.horasSemanales, inputs.horasMensuales, tipoHoras, tabla
    );

    var zonaDesfavorable = inputs.zonaDesfavorable
      ? calcularZonaDesfavorable(basico)
      : 0;

    // ARCA: el adicional por zona desfavorable integra la base de la antigüedad
    var antiguedad = calcularAntiguedad(redondear(basico + zonaDesfavorable), inputs.antiguedadAnios);
    var subtotal = redondear(basico + antiguedad + zonaDesfavorable);

    var horasParaSNR = (tipoHoras === 'calendario')
      ? (parseFloat(inputs.horasSemanales) || 0)
      : (tipoHoras === 'mensuales')
      ? redondear(inputs.horasMensuales * 12 / 52)
      : (parseFloat(inputs.horasSemanales) || 0);

    var sumaNR = inputs.sumaNR
      ? calcularSumaNoRemunerativa(horasParaSNR)
      : 0;

    var baseSAC = subtotal;

    /* Mejor sueldo del semestre — si el usuario ingresó uno mayor al actual, se usa para SAC */
    var mejorSalarioSemestral = (inputs.mejorSalarioSemestral && parseFloat(inputs.mejorSalarioSemestral) > 0)
      ? redondear(parseFloat(inputs.mejorSalarioSemestral))
      : 0;

    var baseSACReal = (mejorSalarioSemestral > baseSAC) ? mejorSalarioSemestral : baseSAC;
    var sacUsaMejorSalario = (mejorSalarioSemestral > baseSAC);

    var sac = (inputs.sacMeses && parseInt(inputs.sacMeses, 10) > 0)
      ? calcularSAC(baseSACReal, inputs.sacMeses)
      : 0;

    var vacaciones = inputs.vacaciones
      ? calcularVacaciones(basico, inputs.antiguedadAnios)
      : 0;

    var otroImporte = (inputs.otroImporte && parseFloat(inputs.otroImporte) > 0)
      ? redondear(parseFloat(inputs.otroImporte))
      : 0;

    var total = redondear(subtotal + sumaNR + sac + vacaciones + otroImporte);

    return {
      basico: basico,
      antiguedad: antiguedad,
      subtotal: subtotal,
      zonaDesfavorable: zonaDesfavorable,
      baseSAC: baseSACReal,
      sumaNR: sumaNR,
      sac: sac,
      sacUsaMejorSalario: sacUsaMejorSalario,
      vacaciones: vacaciones,
      otroImporte: otroImporte,
      otroLabel: (otroImporte > 0 && inputs.otroLabel) ? inputs.otroLabel : '',
      total: total
    };
  }

  return {
    redondear: redondear,
    calcularBasico: calcularBasico,
    calcularAntiguedad: calcularAntiguedad,
    calcularZonaDesfavorable: calcularZonaDesfavorable,
    calcularSumaNoRemunerativa: calcularSumaNoRemunerativa,
    calcularSAC: calcularSAC,
    calcularVacaciones: calcularVacaciones,
    horasDelMes: horasDelMes,
    calcularSueldo: calcularSueldo
  };
})();
