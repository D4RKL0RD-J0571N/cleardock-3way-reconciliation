# Procedimiento Operativo Estándar (SOP): Recepción SAP S/4HANA + EWM y Cierre 3-Way

**Propósito:** Estandarizar la secuencia operativa completa desde la inspección física y descargas en SAP S/4HANA (Retail + Embedded EWM) hasta la auditoría 3-Way, gestión de Notas de Crédito (`NCR 40...`), limpieza de pedidos de traslado (`45...`) y archivo del expediente.  
**Arquitectura:** Agnóstica, aplicable a cualquier Centro de Distribución (ej. `DC01`), almacén y red multi-proveedor.  
**Documentos Relacionados:** [Wiki Operativa y Guía](WIKI.md) | [Notas de Versión](RELEASE_NOTES_DEMO.md) | [README](../README.es.md)

---

```mermaid
flowchart TD
    subgraph S1["1. PRE-RECEPCION Y CONSULTAS SAP"]
        A["ME80FN: Extraer PO 43... y Factura 41..."] --> B["SE16N (EINA/MAST/STPO): Cruzar Estilos y Curvas BOM"]
        B --> C["MB51 / MM60: Ingresos Mov 101-102 y Costo Unitario"]
    end

    subgraph S2["2. INSPECCION EN ANDEN Y CONTROL DE CALIDAD"]
        D["Apertura 16 Puntos, Marchamo y Evidencia Fotografica"] --> E["Descarga Fisica y Conteo: Enteros + Complementos"]
        E --> F["Separacion de Bultos y Hojas de Alisto (Partes A/B/C)"]
        F --> G["Control de Calidad + ZDESCARGA / EWM Monitor"]
    end

    subgraph S3["3. AUDITORIA 3-WAY EN CLEARDOCK"]
        H["Cargar Control de Calidad + Plantilla CIERRE RECEP"]
        H --> I{"Motor Determinista"}
        I -->|"Sin QC fisico"| P["Modo Pausa / Montaje a Ciegas (NCR bloqueado)"]
        I -->|"Faltante / Averia"| J["Flujo NCR EWM (PACK -> RFUI -> MON -> ME21N 40...)"]
        I -->|"Cuadrado (0 Dif)"| K["Tiras AS:AT / AW:AY o .xlsm Macro-Safe"]
    end

    subgraph S4["4. SAP EWM, DESPACHO Y EXPEDIENTE"]
        L["VL31N / /SCWM/RFUI / /SCWM/DIFF_ANALYZER (711/712)"]
        K --> M["Limpieza Traslados 45... (ME80FN + ME23N F7) y Cierre Despacho"]
        M --> N["Expediente Fisico Documentado y Respaldo Financiero"]
    end

    S1 --> S2 --> S3 --> S4
```

---

## 1. Diccionario de Prefijos y Objetos SAP (S/4HANA + Embedded EWM)

| Prefijo / Movimiento | Objeto ERP / EWM | Descripción Operativa |
|---|---|---|
| `43...` | Orden de Compra (PO) | Pedido emitido al proveedor internacional con cantidades y precios negociados. |
| `41...` | Factura / Pedido Nac. | Documento comercial nacionalizado (DUA) que respalda la importación (relación 1:N posible con contenedores dobles). |
| `45...` | Pedido de Traslado (STO) | Pedidos de distribución interna desde centro de distribución hacia tiendas o puntos de venta. |
| `40...` | Devolución / NCR Proveedor | Pedido de devolución/crédito (`ME21N`) por unidades faltantes o dañadas de origen. |
| `18...` | Entrega Entrante (EE) | Documento logístico (`VL31N`) que habilita la descarga y putaway en EWM. |
| `80...` | Handling Unit (HU / UMp) | Unidad de manipulación de empaque/ajuste en `/SCWM/PACK` y `/SCWM/RFUI`. |
| Mov `101` / `102` | Entrada / Anulación MM-IM | Contabilización neta de inventario recibido (`Neto = Mov 101 - Mov 102`). |
| Mov `641` | Salida por Traslado | Mercancía despachada/facturada en tránsito hacia tiendas (`CIERRE DESP`). |
| Mov `711` / `712` | Baja / Alza EWM | Ajustes de diferencias de inventario desde `/SCWM/DIFF_ANALYZER` (baja o compensación en almacén). |

---

## 2. Consultas Clave en SAP GUI

### 2.1. `ME80FN` y `ME23N`: Órdenes de Compra, Facturación y Limpieza de `45...`
- **Carga masiva:** en `Documento de compras` usa selección múltiple (`Shift + F4`) para pegar listas de POs `43...` o facturas `41...`.
- **Unidad de Medida (`UMP`):** verifica si el pedido opera en `PRK` (Prepack/surtido) o `UN` (pieza suelta) para evitar errores de orden de magnitud.
- **Sanitización previa a Excel:** pasa cualquier tabla ALV copiada de SAP por el **Validador SAP** de ClearDock antes de pegarla en macros VBA para evitar conversión a notación científica (`1.00E+09`) o pérdida de signos negativos.
- **Eliminación de posiciones en Traslados `45...`:** consulta en `ME80FN` filtrando material y sin tope (`Ctd. máx.` vacía), abre el pedido `45...` en `ME23N`, cambia a edición con `F7`, marca las posiciones obsoletas, pulsa borrar (papelera), confirma el icono en columna estado y guarda (`Ctrl+S`).

### 2.2. `SE16N` (`EINA`, `MAST`, `STPO`) y `MM60`: Maestros, Curvas y Costos
- **`EINA`:** vincula el código de estilo de proveedor (`IDNLF`) con el material interno (`MATNR`).
- **`MAST` y `STPO`:** vinculan prepacks padre con sus componentes hijos/tallas y ratio `MENGE` (curva).
- **`MM60`:** valida precios estándar y unidad de medida base para cuantificar Notas de Crédito (`NCR`).

### 2.3. Monitor EWM y Movimientos (`MB51`, `/SCWM/MON`, `/SCWM/PACK`, `/SCWM/RFUI`)
- **`MB51`:** valida el ingreso neto `Mov 101 - Mov 102` por centro logístico.
- **`/SCWM/MON`:** monitor central EWM para consultar entregas entrantes (`EE`), HUs, tareas abiertas y exportar inventario físico limpio.
- **Secuencia de Nota de Crédito (`NCR 40...`) en EWM + MM:**
  1. **`/SCWM/PACK`:** en puesto de empaque (`AC03`), crea la HU de ajuste para mermas/NCR dentro de ubicación de ajustes.
  2. **`/SCWM/RFUI` (427 y 522):** con `427` extrae la cantidad afectada hacia la HU de ajuste; con `522` traslada la HU hacia zona de `NOTAS DE CREDITO` (`Y999`).
  3. **`/SCWM/MON`:** ajusta clase de stock a bloqueado/calidad según regla local (`F1 -> Q3`, o transición `F2 -> F1 -> Q3`).
  4. **`MM60` + `ME21N`:** verifica costo y moneda, crea pedido de devolución a proveedor (`40...` con indicador de importación) y adjunta el soporte documental completo.

---

## 3. Descarga Física, Particiones y Reglas de Muelle

1. **Inspección de apertura:** verificación física de contenedor (16 puntos estructurales, marchamo intacto y registro fotográfico escalonado).
2. **Enteros vs. Complementos vs. Sueltas:**
   - Expresión canónica `8*48 1*36`: 8 cajas cerradas de 48 + 1 caja complemento de 36 (`9` bultos físicos).
   - Expresión `8*48 +36`: 8 cajas de 48 + 36 unidades sueltas sin caja adicional (`8` bultos físicos).
3. **Particiones (`PARTE A / B / C`) y Hojas de Alisto:**
   - Solo los materiales físicamente descargados en el contenedor activo llevan cantidades en `AS:AT` y `AW:AY`; los pendientes de otra partición permanecen en `0`.
   - Las hojas auxiliares `ESQUEMA` o `ALISTO` no representan contenedores independientes sin confirmación física.
4. **Suma multi-almacén:** siempre conciliar con la columna consolidada `TOTAL DE UNIDADES` (Alisto Central + Reserva/Resurtido + Especiales).

---

## 4. Prevención Automática en ClearDock

| Riesgo operativo en Excel | Causa habitual | Control determinista en ClearDock |
|---|---|---|
| Columnas desplazadas en QC | Inserción manual de `Tarima` o `Ubicación`. | Detección dinámica por encabezados en fila 6 (`CONTROL DATA`) y fila 12 (`CIERRE RECEP`). |
| Fórmulas borradas (`Col H`, `Col AU`) | Sobreescritura manual durante ajustes rápidos. | Regeneración automática de `=+G-J-N-O+L+P+Q` y `=+AT-H` al exportar `.xlsm`. |
| Compensación indebida de errores | Sumar sobrante de un estilo contra faltante de otro. | Regla Cardinal estricta: nunca compensa; sugiere pares *Revuelto Candidato*. |
| Reclamo NCR prematuro (Montaje a Ciegas) | Análisis sobre plantilla con solo factura sin conteo físico. | Activa `Modo Pausa`, bloquea NCR a `$0.00` y advierte `[MONTAJE A CIEGAS]`. |
| Corrupción de macros VBA | Exportadores genéricos que destruyen `vbaProject.bin`. | Preservación binaria exacta con verificación SHA-256 pre y post exportación. |

---

## 5. Checklist del Expediente Físico

1. Carátula de importación (`IMP-XXX`), proveedor y fecha de recepción.
2. Resumen de `DATOS GENERALES` (`PO 43...`, `Factura 41...`, bultos teóricos vs recibidos).
3. Carátula balanceada de `CIERRE RECEP` (diferencias en cero o reclamo justificado).
4. Soporte de Nota de Crédito (`PARA N.C RECEP.` / `40...` si aplica).
5. Respaldo de ingreso SAP (`MB51` / `/SCWM/MON`).
6. Detalle oficial de hoja `Bultos` y empaque canónico.
7. Copia de declaración aduanera (`DUA`) e informe fotográfico/control de calidad.
