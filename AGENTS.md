# Liquidación Doméstica — AGENTS.md

## Project Overview

App web liviana (HTML + CSS + JS vanilla) para liquidar sueldos de empleadas
domésticas en Argentina. Calcula el salario en base a horas trabajadas, valor
hora (según categoría AFIP), antigüedad, y conceptos adicionales.

## Stack

| Layer | Tech |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (ES6+) vanilla |
| Runtime | Cualquier browser moderno — sin build, sin dependencias |
| Storage | `localStorage` para persistir configuraciones |

## Architecture

Single-page application con módulos JS separados por responsabilidad:

```
/
├── index.html          # Entry point
├── css/
│   └── styles.css      # Estilos
├── js/
│   ├── app.js          # Coordinador / controlador
│   ├── calculator.js   # Lógica de liquidación
│   ├── categories.js   # Categorías y valores AFIP
│   ├── storage.js      # localStorage
│   └── ui.js           # Manipulación del DOM
├── data/
│   └── afip-defaults.json  # Tabla de valores AFIP default
└── AGENTS.md
```

## Conventions

- **Nombres**: `kebab-case` para archivos, `camelCase` para funciones/variables JS
- **Clases CSS**: `suit-case` (Componente--modificador)
- **JS Modules**: usar IIFE o module pattern — sin bundlers
- **Comentarios**: solo cuando el código no es obvio. Nada de `// suma total`
- **Sin librerías externas**: ni jQuery, ni React, ni Tailwind. CSS vanilla
- **Responsive**: que funcione en mobile (CUIT, consultas rápidas desde el celu)

## Valores AFIP

La app debe traer valores por default de la tabla oficial de empleadas
domésticas (personal de casas particulares), pero permitir editarlos
manualmente o importar una tabla nueva. Datos clave:

- **Categorías**: Supervisor/a, Personal con tareas específicas, Caseros/as,
  Asistencia y cuidados de personas, Personal para tareas generales
- **Valor hora**: según categoría y modalidad (con/sin retiro)
- **Antigüedad**: 1% por año trabajado (máximo 20% según convenio)
- **Actualizaciones**: AFIP actualiza trimestralmente; la app debe facilitar
  la actualización manual de la tabla

## SDD Settings

- `strict_tdd: false` (sin test runner por ahora)
- Live server: usar cualquier extensión VS Code (Live Server) o Python
  `http.server` para desarrollo local
- Primer change: estructura base + cálculo principal
- Review y validación manual (comparar con calculadoras oficiales)

## Actualización de escalas (automática)

`data/afip-defaults.json` es la fuente de verdad. La app lo descarga en cada
apertura (GitHub Pages), lo guarda en caché para uso offline y elige la escala
según el **mes liquidado** (última escala con `periodo <= mes`).

Esquema (v8):

```json
{
  "version": 7,
  "lastUpdated": "AAAA-MM-DD",          // último cambio de valores
  "ultimaVerificacion": "AAAA-MM-DD",   // última revisión (aunque no haya cambios)
  "escalas": [
    { "periodo": "AAAA-MM", "resolucion": "Res. CNTCP X/AAAA — Anexo N", "categorias": [ ... ] }
  ],
  "categorias": [ ... ],                 // copia de la última escala (compatibilidad)
  "feriados": { "AAAA": [ { "fecha": "AAAA-MM-DD", "nombre": "..." } ], "noLaborables": [ ... ] }
}
```

Procedimiento mensual:
1. Buscar si la CNTCP publicó una escala nueva (Boletín Oficial / ARCA casas particulares).
2. Confirmar los valores con **dos fuentes independientes** antes de cargarlos.
3. Agregar una entrada en `escalas` por cada mes nuevo (no borrar las anteriores),
   actualizar `categorias`, `lastUpdated` y `ultimaVerificacion`.
4. Si no hay cambios, actualizar solo `ultimaVerificacion` (si no, la app avisa a los 40 días).
5. Mantener sincronizada la constante `EMBEBIDO` de `js/categories.js` (fallback offline).
6. Si cambia JS o CSS, subir el `?v=` de los `<script>` y del CSS en `index.html` (GitHub Pages cachea 10 minutos).
7. Antes de fin de año, cargar en `feriados` los del año siguiente (fecha ya trasladada) y los días no laborables.

## Horas, feriados, antigüedad y SAC

- **Días fijos de la semana** (`tipoHoras: 'calendario'`): horas del mes = días reales del mes en que trabaja × horas por día.
  Los feriados nacionales que caen en esos días se pagan igual (se cuentan). Los días no laborables se informan pero no se descuentan.
- **Antigüedad** (ARCA, Res. CNTCP 2/2021): 1% por año desde sep/2020; ingresos anteriores cobran el 1% desde sep/2021 (+1% cada septiembre).
  El adicional por zona desfavorable integra la base.
- **SAC** (junio y diciembre): 50% de la mejor remuneración del semestre × meses/6. Con días fijos, la app compara los meses
  del semestre que tienen escala cargada; los meses trabajados se toman de la fecha de ingreso si el campo queda vacío.
- **Datos de la empleada**: se guardan solo en `localStorage` del navegador. El repo es público: no subir datos personales.
