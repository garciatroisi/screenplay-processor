# screenplay-processor

POC para DEV-325: leer guiones en PDF y sacar su estructura (escenas, personajes, diálogo) usando las posiciones reales del texto. Incluye el estudio de formato sobre un corpus de 300 guiones y una UI para ver cómo se parsea cada página.

## Uso

```bash
yarn install
yarn dev                      # backend en :3001 y frontend en http://localhost:5199, arrastrá un PDF
yarn measure <carpeta-pdfs>   # métricas del corpus en backend/metrics-ts/ (per_script.csv, summary.json)
yarn test
yarn typecheck
```

Node 24: el backend corre el TS directo con type stripping, sin build.

## Estructura

Dos workspaces de yarn, espejo de liquid-os y liquid-studio:

```
backend/src/
  main.ts                 servidor HTTP: POST /api/parse
  modules/
    screenplay-parsing/   PDF → líneas con posición → layout por guion → líneas tipadas → escenas
    format-study/         métricas por guion y resumen del corpus (yarn measure)
    screenplay-api/       handler de /api/parse y el tipo de la respuesta
frontend/src/modules/format/   UI en React: página renderizada, tipos de línea, escenas, reglas
```

- `screenplay-parsing` no depende de los otros módulos: es lo que se migraría a liquid-os. La entrada es `parseScreenplay(data)` en `utils/parse-screenplay.ts`.
- El frontend llama a `/api` a través del proxy de Vite y lee los tipos de la respuesta desde el backend con el alias `@backend/*`.

Los PDFs del corpus y su texto extraído no están en el repo (tienen copyright).
