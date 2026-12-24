/* Liquidación Doméstica — categories.js
   Escalas salariales por período (CNTCP / ARCA).
   - Al abrir la app descarga data/afip-defaults.json (publicado en GitHub Pages) y lo guarda en caché.
   - Sin conexión usa la última escala descargada; si nunca hubo descarga, la embebida acá.
   - Cada liquidación usa la escala vigente para el mes liquidado, no la última. */

var LD = window.LD || {};

LD.Categories = (function () {
  'use strict';

  var DATA_URLS = (function () {
    var urls = [];
    if (/^https?:$/.test(location.protocol)) urls.push('data/afip-defaults.json');
    urls.push('https://admmferreyra-boop.github.io/liquidacion-domestica/data/afip-defaults.json');
    return urls;
  })();

  var CACHE_KEY = 'escalas';
  var DIAS_ALERTA = 40; // si la escala no se verificó en este plazo, se avisa

  /* Fallback offline — actualizar junto con data/afip-defaults.json */
  var EMBEBIDO = {
    lastUpdated: '2026-12-08',
    ultimaVerificacion: '2026-12-24',
    feriados: {
      "nota": "Feriados nacionales: si caen en un día de trabajo se pagan igual aunque no se trabaje. Los días no laborables son optativos para el empleador y no se suman solos.",
      "2026": [
        {
          "fecha": "2026-01-01",
          "nombre": "Año Nuevo"
        },
        {
          "fecha": "2026-02-16",
          "nombre": "Carnaval"
        },
        {
          "fecha": "2026-02-17",
          "nombre": "Carnaval"
        },
        {
          "fecha": "2026-03-24",
          "nombre": "Día de la Memoria"
        },
        {
          "fecha": "2026-04-02",
          "nombre": "Malvinas"
        },
        {
          "fecha": "2026-04-03",
          "nombre": "Viernes Santo"
        },
        {
          "fecha": "2026-05-01",
          "nombre": "Día del Trabajador"
        },
        {
          "fecha": "2026-05-25",
          "nombre": "Revolución de Mayo"
        },
        {
          "fecha": "2026-06-15",
          "nombre": "Paso a la Inmortalidad de Güemes (trasladado)"
        },
        {
          "fecha": "2026-06-20",
          "nombre": "Paso a la Inmortalidad de Belgrano"
        },
        {
          "fecha": "2026-07-09",
          "nombre": "Día de la Independencia"
        },
        {
          "fecha": "2026-08-17",
          "nombre": "Paso a la Inmortalidad de San Martín"
        },
        {
          "fecha": "2026-10-12",
          "nombre": "Día del Respeto a la Diversidad Cultural"
        },
        {
          "fecha": "2026-11-23",
          "nombre": "Día de la Soberanía Nacional (trasladado)"
        },
        {
          "fecha": "2026-12-08",
          "nombre": "Inmaculada Concepción de María"
        },
        {
          "fecha": "2026-12-25",
          "nombre": "Navidad"
        }
      ],
      "2027": [
        {
          "fecha": "2027-01-01",
          "nombre": "Año Nuevo"
        },
        {
          "fecha": "2027-02-08",
          "nombre": "Carnaval"
        },
        {
          "fecha": "2027-02-09",
          "nombre": "Carnaval"
        },
        {
          "fecha": "2027-03-24",
          "nombre": "Día de la Memoria"
        },
        {
          "fecha": "2027-03-26",
          "nombre": "Viernes Santo"
        },
        {
          "fecha": "2027-04-02",
          "nombre": "Malvinas"
        },
        {
          "fecha": "2027-05-01",
          "nombre": "Día del Trabajador"
        },
        {
          "fecha": "2027-05-25",
          "nombre": "Revolución de Mayo"
        },
        {
          "fecha": "2027-06-20",
          "nombre": "Paso a la Inmortalidad de Belgrano"
        },
        {
          "fecha": "2027-06-21",
          "nombre": "Paso a la Inmortalidad de Güemes (trasladado)"
        },
        {
          "fecha": "2027-07-09",
          "nombre": "Día de la Independencia"
        },
        {
          "fecha": "2027-08-16",
          "nombre": "Paso a la Inmortalidad de San Martín (trasladado)"
        },
        {
          "fecha": "2027-10-11",
          "nombre": "Día del Respeto a la Diversidad Cultural (trasladado)"
        },
        {
          "fecha": "2027-12-08",
          "nombre": "Inmaculada Concepción de María"
        },
        {
          "fecha": "2027-12-25",
          "nombre": "Navidad"
        }
      ],
      "noLaborables": [
        {
          "fecha": "2026-03-23",
          "nombre": "Día no laborable turístico"
        },
        {
          "fecha": "2026-04-02",
          "nombre": "Jueves Santo"
        },
        {
          "fecha": "2026-07-10",
          "nombre": "Día no laborable turístico"
        },
        {
          "fecha": "2026-12-07",
          "nombre": "Día no laborable turístico"
        },
        {
          "fecha": "2027-03-25",
          "nombre": "Jueves Santo"
        }
      ],
      "pendientes": "2027: Día de la Soberanía (sáb 20/11) puede trasladarse por decreto; días turísticos 2027 aún no definidos al 24/12/2026."
    },
    escalas: [
      {
        "periodo": "2026-11",
        "resolucion": "Res. CNTCP 6/2026 rect. 7/2026 — Anexo 4",
        "categorias": [
          {
            "id": 1,
            "nombre": "Supervisor/a",
            "descripcion": "Coordinación y control de tareas",
            "modalidades": {
              "con_retiro": {
                "valor_hora": 4923.44,
                "valor_mensual": 614186.76
              },
              "sin_retiro": {
                "valor_hora": 5339.08,
                "valor_mensual": 677369.7
              }
            }
          },
          {
            "id": 2,
            "nombre": "Tareas específicas",
            "descripcion": "Personal con tareas específicas",
            "modalidades": {
              "con_retiro": {
                "valor_hora": 4695.59,
                "valor_mensual": 574828.75
              },
              "sin_retiro": {
                "valor_hora": 5093.82,
                "valor_mensual": 633158.89
              }
            }
          },
          {
            "id": 3,
            "nombre": "Caseros/as",
            "descripcion": "Personal para tareas de casería",
            "modalidades": {
              "sin_retiro": {
                "valor_hora": 4447.11,
                "valor_mensual": 562284.09
              }
            }
          },
          {
            "id": 4,
            "nombre": "Cuidado de personas",
            "descripcion": "Asistencia y cuidados de personas",
            "modalidades": {
              "con_retiro": {
                "valor_hora": 4447.11,
                "valor_mensual": 562284.09
              },
              "sin_retiro": {
                "valor_hora": 4918.66,
                "valor_mensual": 619810.8
              }
            }
          },
          {
            "id": 5,
            "nombre": "Tareas generales",
            "descripcion": "Personal para tareas generales",
            "modalidades": {
              "con_retiro": {
                "valor_hora": 4170.52,
                "valor_mensual": 511639.37
              },
              "sin_retiro": {
                "valor_hora": 4447.11,
                "valor_mensual": 562284.09
              }
            }
          }
        ]
      },
      {
        "periodo": "2026-12",
        "resolucion": "Res. CNTCP 6/2026 rect. 7/2026 — Anexo 5",
        "categorias": [
          {
            "id": 1,
            "nombre": "Supervisor/a",
            "descripcion": "Coordinación y control de tareas",
            "modalidades": {
              "con_retiro": {
                "valor_hora": 5002.21,
                "valor_mensual": 624013.75
              },
              "sin_retiro": {
                "valor_hora": 5424.5,
                "valor_mensual": 688207.61
              }
            }
          },
          {
            "id": 2,
            "nombre": "Tareas específicas",
            "descripcion": "Personal con tareas específicas",
            "modalidades": {
              "con_retiro": {
                "valor_hora": 4770.72,
                "valor_mensual": 584026.01
              },
              "sin_retiro": {
                "valor_hora": 5175.33,
                "valor_mensual": 643289.43
              }
            }
          },
          {
            "id": 3,
            "nombre": "Caseros/as",
            "descripcion": "Personal para tareas de casería",
            "modalidades": {
              "sin_retiro": {
                "valor_hora": 4518.27,
                "valor_mensual": 571280.64
              }
            }
          },
          {
            "id": 4,
            "nombre": "Cuidado de personas",
            "descripcion": "Asistencia y cuidados de personas",
            "modalidades": {
              "con_retiro": {
                "valor_hora": 4518.27,
                "valor_mensual": 571280.64
              },
              "sin_retiro": {
                "valor_hora": 4997.36,
                "valor_mensual": 629727.77
              }
            }
          },
          {
            "id": 5,
            "nombre": "Tareas generales",
            "descripcion": "Personal para tareas generales",
            "modalidades": {
              "con_retiro": {
                "valor_hora": 4237.25,
                "valor_mensual": 519825.6
              },
              "sin_retiro": {
                "valor_hora": 4518.27,
                "valor_mensual": 571280.64
              }
            }
          }
        ]
      }
    ]
  };

  var base = null;        // datos oficiales normalizados { escalas, ultimaVerificacion, ... }
  var escalas = null;     // copia de trabajo (admite ediciones manuales)
  var origen = 'embebida';
  var estadoDescarga = 'pendiente'; // pendiente | ok | error
  var listeners = [];

  var snrBrackets = [];
  var aumentosProgramados = [];

  /* ------------------------------------------------------------------ */
  /*  Utilidades                                                        */
  /* ------------------------------------------------------------------ */
  function clonar(x) { return JSON.parse(JSON.stringify(x)); }

  function claveP(mes, anio) {
    return anio + '-' + (mes < 10 ? '0' : '') + mes;
  }

  function hoyISO() {
    var d = new Date();
    return claveP(d.getMonth() + 1, d.getFullYear()) + '-' + (d.getDate() < 10 ? '0' : '') + d.getDate();
  }

  function diasEntre(isoA, isoB) {
    var a = new Date(isoA + 'T00:00:00');
    var b = new Date(isoB + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }

  function validarCategorias(cats) {
    if (!Array.isArray(cats) || cats.length === 0) return 'El array "categorias" no puede estar vacío';
    for (var i = 0; i < cats.length; i++) {
      var cat = cats[i];
      if (typeof cat.id !== 'number' || cat.id < 1 || cat.id > 5) return 'Categoría #' + (i + 1) + ': id debe ser número entre 1 y 5';
      if (!cat.nombre || typeof cat.nombre !== 'string') return 'Categoría #' + (i + 1) + ': nombre requerido';
      if (!cat.modalidades || typeof cat.modalidades !== 'object') return 'Categoría #' + (i + 1) + ': modalidades requerido';
      for (var mod in cat.modalidades) {
        if (!cat.modalidades.hasOwnProperty(mod)) continue;
        var r = cat.modalidades[mod];
        if (typeof r.valor_hora !== 'number' || r.valor_hora <= 0) return 'Categoría #' + (i + 1) + ' (' + mod + '): valor_hora inválido';
        if (typeof r.valor_mensual !== 'number' || r.valor_mensual <= 0) return 'Categoría #' + (i + 1) + ' (' + mod + '): valor_mensual inválido';
      }
    }
    return null;
  }

  /* Acepta el esquema nuevo (escalas[]) y el viejo (categorias[]) */
  function normalizar(data) {
    if (!data || typeof data !== 'object') return { error: 'JSON inválido' };
    var lista;
    if (Array.isArray(data.escalas) && data.escalas.length > 0) {
      lista = data.escalas;
    } else if (Array.isArray(data.categorias)) {
      var p = data.periodo || (data.lastUpdated ? data.lastUpdated.substring(0, 7) : null) || hoyISO().substring(0, 7);
      lista = [{ periodo: p, resolucion: data.fuente || 'Tabla importada', categorias: data.categorias }];
    } else {
      return { error: 'El archivo debe contener "escalas" o "categorias"' };
    }
    for (var i = 0; i < lista.length; i++) {
      if (!/^\d{4}-\d{2}$/.test(lista[i].periodo || '')) return { error: 'Escala #' + (i + 1) + ': periodo debe tener formato AAAA-MM' };
      var err = validarCategorias(lista[i].categorias);
      if (err) return { error: 'Escala ' + lista[i].periodo + ': ' + err };
    }
    lista = clonar(lista).sort(function (a, b) { return a.periodo < b.periodo ? -1 : 1; });
    return {
      escalas: lista,
      lastUpdated: data.lastUpdated || null,
      ultimaVerificacion: data.ultimaVerificacion || data.lastUpdated || null,
      sumaNoRemunerativa: data.sumaNoRemunerativa,
      aumentos: data.aumentos,
      feriados: data.feriados || null
    };
  }

  function ultimoPeriodo(d) { return d.escalas[d.escalas.length - 1].periodo; }

  /* ¿b es más nuevo que a? Prioriza el último período y luego la fecha de verificación */
  function esMasNuevo(b, a) {
    if (!a) return true;
    if (ultimoPeriodo(b) !== ultimoPeriodo(a)) return ultimoPeriodo(b) > ultimoPeriodo(a);
    return (b.ultimaVerificacion || '') > (a.ultimaVerificacion || '');
  }

  function aplicarBase(d, nuevoOrigen) {
    if (!d.feriados && base && base.feriados) d.feriados = base.feriados;
    base = d;
    escalas = clonar(d.escalas);
    origen = nuevoOrigen;
    if (d.sumaNoRemunerativa && Array.isArray(d.sumaNoRemunerativa.brackets)) snrBrackets = d.sumaNoRemunerativa.brackets;
    if (Array.isArray(d.aumentos)) aumentosProgramados = d.aumentos;
  }

  function notificar() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](getEstado()); } catch (e) { console.warn('[Categories] listener:', e); }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Carga y actualización automática                                  */
  /* ------------------------------------------------------------------ */
  function cargar() {
    if (base !== null) return;
    aplicarBase(normalizar(EMBEBIDO), 'embebida');

    var cache = LD.Storage ? LD.Storage.load(CACHE_KEY, null) : null;
    if (cache) {
      var c = normalizar(cache);
      if (!c.error && esMasNuevo(c, base)) aplicarBase(c, 'cache');
    }

    descargar(0);
  }

  function descargar(idx) {
    if (idx >= DATA_URLS.length || typeof fetch !== 'function') {
      estadoDescarga = 'error';
      notificar();
      return;
    }
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);

    fetch(DATA_URLS[idx] + '?_=' + Date.now(), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (json) {
        clearTimeout(timer);
        var d = normalizar(json);
        if (d.error) throw new Error(d.error);
        estadoDescarga = 'ok';
        // La remota es la fuente de verdad salvo que el caché sea más nuevo (p. ej. URL vieja)
        if (origen !== 'importada' && (origen !== 'cache' || !esMasNuevo(base, d))) {
          aplicarBase(d, 'remota');
          if (LD.Storage) LD.Storage.save(CACHE_KEY, json);
        }
        notificar();
      })
      .catch(function (e) {
        clearTimeout(timer);
        console.warn('[Categories] No se pudo descargar ' + DATA_URLS[idx] + ':', e.message);
        descargar(idx + 1);
      });
  }

  /* ------------------------------------------------------------------ */
  /*  Consulta de escalas                                               */
  /* ------------------------------------------------------------------ */

  /* Devuelve la escala vigente para el mes liquidado (la última publicada con período <= mes) */
  function getEscala(mes, anio) {
    cargar();
    var clave = claveP(mes, anio);
    var elegida = null;
    for (var i = 0; i < escalas.length; i++) {
      if (escalas[i].periodo <= clave) elegida = escalas[i];
    }
    var aviso = null;
    if (!elegida) {
      elegida = escalas[0];
      aviso = 'No hay escala cargada para ' + nombrePeriodo(clave) + '. Se usa la más antigua disponible (' + nombrePeriodo(elegida.periodo) + ').';
    } else if (elegida.periodo !== clave && clave > ultimoPeriodo(base)) {
      var hoy = hoyISO().substring(0, 7);
      if (clave > hoy) {
        aviso = 'Todavía no hay escala publicada para ' + nombrePeriodo(clave) + '. Se usa la vigente de ' + nombrePeriodo(elegida.periodo) + '.';
      } else if (necesitaVerificacion()) {
        aviso = 'La escala no se verificó en los últimos ' + DIAS_ALERTA + ' días: podría haber un aumento para ' + nombrePeriodo(clave) + ' que todavía no está cargado.';
      }
    }
    return {
      periodo: elegida.periodo,
      resolucion: elegida.resolucion || '',
      categorias: clonar(elegida.categorias),
      aviso: aviso
    };
  }

  function nombrePeriodo(clave) {
    var meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    var p = clave.split('-');
    return meses[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }

  function necesitaVerificacion() {
    if (!base.ultimaVerificacion) return true;
    return diasEntre(base.ultimaVerificacion, hoyISO()) > DIAS_ALERTA;
  }

  function getEstado() {
    cargar();
    return {
      origen: origen,                         // remota | cache | embebida | importada
      descarga: estadoDescarga,               // pendiente | ok | error
      ultimoPeriodo: ultimoPeriodo(base),
      ultimaVerificacion: base.ultimaVerificacion,
      desactualizada: necesitaVerificacion(),
      editada: JSON.stringify(escalas) !== JSON.stringify(base.escalas)
    };
  }

  function onActualizacion(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  /* Categorías de la última escala (para armar el formulario) */
  function getAll() {
    cargar();
    return clonar(escalas[escalas.length - 1].categorias);
  }

  function getById(id) {
    var cats = getAll();
    for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i];
    return null;
  }

  /* Edición manual de un valor en la escala de un período (solo en memoria) */
  function update(id, modalidad, campo, valor, periodo) {
    cargar();
    var esc = null;
    for (var i = 0; i < escalas.length; i++) if (escalas[i].periodo === periodo) esc = escalas[i];
    if (!esc) esc = escalas[escalas.length - 1];
    for (var j = 0; j < esc.categorias.length; j++) {
      if (esc.categorias[j].id === id) {
        if (!esc.categorias[j].modalidades[modalidad]) esc.categorias[j].modalidades[modalidad] = {};
        esc.categorias[j].modalidades[modalidad][campo] = valor;
        notificar();
        return true;
      }
    }
    return false;
  }

  function importJSON(jsonData) {
    var d = normalizar(jsonData);
    if (d.error) return { exito: false, error: d.error };
    aplicarBase(d, 'importada');
    notificar();
    return { exito: true };
  }

  function exportJSON() {
    cargar();
    return JSON.stringify({
      version: 8,
      lastUpdated: base.lastUpdated,
      ultimaVerificacion: base.ultimaVerificacion,
      escalas: escalas,
      exportedAt: new Date().toISOString()
    }, null, 2);
  }

  /* Descarta ediciones manuales y vuelve a la escala oficial cargada */
  function resetToDefaults() {
    cargar();
    escalas = clonar(base.escalas);
    notificar();
  }

  function aplicarAumentos(tabla, mes, anio) {
    var factor = 1;
    for (var i = 0; i < aumentosProgramados.length; i++) {
      var aum = aumentosProgramados[i];
      if (anio > aum.anio || (anio === aum.anio && mes >= aum.mes)) factor *= (1 + aum.porcentaje / 100);
    }
    if (factor === 1) return tabla;
    var ajustada = clonar(tabla);
    for (var k = 0; k < ajustada.length; k++) {
      for (var mod in ajustada[k].modalidades) {
        if (!ajustada[k].modalidades.hasOwnProperty(mod)) continue;
        var r = ajustada[k].modalidades[mod];
        r.valor_hora = Math.round(r.valor_hora * factor * 100) / 100;
        r.valor_mensual = Math.round(r.valor_mensual * factor * 100) / 100;
      }
    }
    return ajustada;
  }

  /* Feriados nacionales del año como mapa { 'AAAA-MM-DD': nombre }. null si el año no está cargado */
  function getFeriados(anio) {
    cargar();
    var f = base.feriados || EMBEBIDO.feriados;
    var lista = f && f[String(anio)];
    if (!Array.isArray(lista)) return null;
    var mapa = {};
    for (var i = 0; i < lista.length; i++) mapa[lista[i].fecha] = lista[i].nombre;
    return mapa;
  }

  function getNoLaborables(anio) {
    cargar();
    var f = base.feriados || EMBEBIDO.feriados;
    var mapa = {};
    var lista = (f && f.noLaborables) || [];
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].fecha.indexOf(String(anio)) === 0) mapa[lista[i].fecha] = lista[i].nombre;
    }
    return mapa;
  }

  cargar();

  return {
    getFeriados: getFeriados,
    getNoLaborables: getNoLaborables,
    getAll: getAll,
    getById: getById,
    getEscala: getEscala,
    getEstado: getEstado,
    onActualizacion: onActualizacion,
    nombrePeriodo: nombrePeriodo,
    update: update,
    importJSON: importJSON,
    exportJSON: exportJSON,
    resetToDefaults: resetToDefaults,
    aplicarAumentos: aplicarAumentos,
    getSnrBrackets: function () { return snrBrackets; },
    getAumentos: function () { return aumentosProgramados; }
  };
})();
