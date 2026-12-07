# screenplay

Proyecto mínimo para explorar [ScreenPy](https://github.com/drwiner/ScreenPy) como
etapa de pre-chunking: convierte guiones en PDF a texto, los parsea en segmentos
tipados y ordenados (`shot_heading`, `stage_direction`, `dialogue`, `transition`),
y los visualiza jerárquicamente.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install --no-deps "screenpy @ git+https://github.com/drwiner/ScreenPy.git"
brew install poppler   # da pdftotext, usado para extraer texto de los PDFs
```

Se instala ScreenPy con `--no-deps` a propósito: sus dependencias declaradas
incluyen `spacy`/`sense2vec`/`torch` que sólo usa el módulo VSD (verb sense
disambiguation), no el parser estructural que necesitamos. `pyparsing` +
`pydantic` alcanzan.

## Uso

1. Poné tus guiones en PDF en `in0/`.
2. Extraé texto preservando el layout (crítico: el parser detecta diálogo vs.
   acción por indentación):
   ```bash
   for f in in0/*.pdf; do
     pdftotext -layout "$f" "raw_txt/$(basename "${f%.pdf}").txt"
   done
   ```
3. Parseá:
   ```bash
   python parse_screenplays.py
   ```
   Genera un JSON por guion en `out/`, con la lista completa de segmentos en
   orden original, cada uno con `id`, `type`, `content`, `parent_segment_id` /
   `child_segment_ids` (para agrupar por escena) y los campos propios del tipo
   (`heading`, `dialogue`, `transition`).
4. Visualizá jerárquicamente:
   ```bash
   open viewer.html
   ```
   Cargá cualquier `out/*.json` (drag & drop o click) para ver el guion
   agrupado por escena, con diálogo, acción y headings coloreados por tipo,
   y filtros por tipo de elemento.

## Fix aplicado sobre ScreenPy

El parser original de ScreenPy tiene un bug de clasificación: revisa "¿es un
shot heading?" antes que "¿es diálogo?", y su heurística de heading acepta
*cualquier línea en mayúsculas* como heading válido (usa el texto sobrante
como `subject` de fallback). Resultado con guiones reales: ~90% de los
segmentos terminaban mal clasificados como `shot_heading` y el diálogo casi
no se detectaba.

`parse_screenplays.py` define `StrictScreenplayParser`, que sobreescribe
`_parse_shot_heading` para exigir un location type real (`INT.`/`EXT.`), un
shot-type reconocido, o un heading `ANGLE`, en vez de aceptar cualquier texto
en mayúsculas. Esto no toca el paquete instalado, sólo el comportamiento en
este proyecto.

## Limitaciones conocidas

- **Calidad depende de la fuente del PDF.** Guiones tipeados en formato
  industria (Courier, columnas fijas para acción/personaje/diálogo) parsean
  bien. PDFs que son en realidad páginas web impresas (una sola sangría
  uniforme para todo) rompen la heurística de indentación — el parser no
  puede distinguir personaje de diálogo. Ejemplo en esta prueba: `Moonstruck`.
- `is_shot_type` de ScreenPy matchea por substring, no por palabra completa
  (p. ej. "WIDE-EYED" contiene "WIDE"), así que ocasionalmente una línea de
  acción en mayúsculas se cuela como heading. Poco frecuente, no se corrigió
  para no sobre-ingenierizar el heurístico.
- No se probó el módulo VSD (verb sense disambiguation) de ScreenPy — está
  fuera del alcance de esta etapa de pre-chunking.

## Estructura

```
screenplay/
├── in0/                   # PDFs de entrada
├── raw_txt/                # texto extraído con pdftotext -layout
├── out/                    # JSON parseado, uno por guion
├── parse_screenplays.py    # parser + fix de clasificación
├── viewer.html             # visor jerárquico standalone (sin server)
└── requirements.txt
```
