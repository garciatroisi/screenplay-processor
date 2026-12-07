# screenplay-processor

POC para DEV-325: leer guiones en PDF y sacar su estructura (escenas, personajes, diálogo) usando las posiciones reales del texto. Incluye el estudio de formato sobre un corpus de 300 guiones y una UI para ver cómo se parsea cada página.

## Uso

```bash
yarn install
yarn ui                       # UI en http://localhost:5173, arrastrá un PDF
yarn measure <carpeta-pdfs>   # métricas del corpus en metrics-ts/ (per_script.csv, summary.json)
yarn test
yarn typecheck
```

Node 24: el código TS corre directo con type stripping, sin build.

## Estructura

```
src/modules/
  screenplay-parsing/   PDF → líneas con posición → layout por guion → líneas tipadas → escenas
  format-study/         métricas por guion y resumen del corpus (yarn measure)
  viewer-api/           plugin de Vite que expone el parser a la UI (POST /api/parse)
ui/src/modules/format/  UI en React: página renderizada, tipos de línea, escenas, reglas
```

`screenplay-parsing` no depende de los otros dos: es lo que se migraría a liquid-os. La entrada es `parseScreenplay(data)` en `utils/parse-screenplay.ts`.

Los PDFs del corpus y su texto extraído no están en el repo (tienen copyright).
