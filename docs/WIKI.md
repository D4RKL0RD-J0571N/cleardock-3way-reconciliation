# Wiki Operativa — ClearDock (Conciliación 3-Way de Recepción)

Guía para el operador de la edición de escritorio (WPF .NET 9) y la edición web (React/TypeScript). Resumen técnico en [../README.es.md](../README.es.md); procedimiento ERP completo en [SOP_RECEPCION_SAP.md](SOP_RECEPCION_SAP.md).

## 1. Instalación y Arranque

- **Escritorio Portable (Windows x64):** extrae `cleardock-desktop-win-x64-v1.0.0.zip` o ejecuta `ClearDock.Desktop.exe` desde `dist-portable/win-x64/` (generado con `npm run package:release` o `empaquetar_standalone.bat`). Es un ejecutable autocontenido; no requiere instalar .NET Runtime, Python ni permisos de administrador.
- **Escritorio desde código:** `dotnet run --project src/dotnet/Acr.Desktop`.
- **Edición Web:** `npm --prefix web run dev` en `http://localhost:3000`, o extrae `cleardock-web-v1.0.0.zip` en cualquier servidor estático.

## 2. Flujo de Trabajo Operativo

1. **Control Calidad (QC):** selecciona el libro que contiene la hoja `CONTROL DATA` (conteo físico de muelle) y `BASE DE DATOS` (curvas/BOM).
2. **Plantilla Cierre (Master):** selecciona el libro oficial que contiene `CIERRE RECEP`, `DATOS GENERALES` y `Bultos`. Si ambos libros se seleccionan invertidos o en formato híbrido, ClearDock los detecta y reordena automáticamente por firma de hojas.
3. **Ejecutar Conciliación 3-Way:** la franja superior de KPIs muestra contenedor, pedido PO, estilos auditados (cuadrados vs discrepantes), unidades y bultos facturados frente a físicos, pares revueltos y monto NCR.
4. Revisa las pestañas de diagnóstico, copia las tiras TSV al libro oficial o descarga el `.xlsm` cuadrado con macros preservadas.

En la edición de escritorio, todos los controles incluyen tooltips descriptivos en español e iconos vectoriales.

## 3. Módulos y Pestañas

| Pestaña | Función principal |
|---|---|
| **Cuadre & Bultos** | Concilia bultos descargados (`AS`) vs Packing List (`AW`). El *Modo Estricto Aduanero* valida coincidencia exacta de bultos enteros y complementos. La calculadora interactiva genera la expresión canónica: `NxM +K` (sueltas) o `NxM 1*K` (con bulto complemento). |
| **Ficha 360 Material** | Desglose en 4 tarjetas por SKU: identificación y fila origen; PO 43 y empaque; Factura 41 vs físico; averías, revueltos y NCR. Incluye el reparto de tallas hijas del BOM. |
| **Tabla Semáforo** | Matriz de discrepancias codificada por estado (`ExactMatch`, `Shortage`, `Overage`, `RevueltoCandidate`, `CartonMismatchOnly`, `DamageOnly`, `PendingPart`, `ZeroTotal`). Vinculada a guías SAP. |
| **Explosión Curvas (BOM)** | Selecciona cualquier prepack padre para auditar su reparto proporcional por talla mediante el método de mayor residuo (la suma de tallas siempre iguala al físico). |
| **Validador SAP (Portapapeles)** | Pega tablas crudas copiadas desde SAP GUI (`ME80FN`, `MB51`, `SE16N`). Neutraliza ceros a la izquierda, protege códigos alfanuméricos (`1E2`), normaliza `(48)` a `-48` y `$-50.00` a `-50.00`, y genera TSV limpio para Excel. |
| **Copiar a Excel & Exportar** | Genera Tira 1 (`AS:AT`) y Tira 2 (`AW:AY`) listas para pegar desde fila 13 de `CIERRE RECEP`, previsualiza `AU` y `AZ`, y exporta el `.xlsm` preservando `xl/vbaProject.bin` con verificación SHA-256. |
| **Checklist de Expediente Físico** | Lista interactiva de documentos del expediente con barra de progreso y suspensión automática de NCR en montaje a ciegas. |
| **SAP & Wiki** | Catálogo offline de transacciones SAP S/4HANA + EWM (`ME80FN`, `MB51`, `SE16N`, `VL31N`, `RFUI`, `/SCWM/MON`, `/SCWM/PACK`, `MM60`, `MIGO`), guías diagnósticas y SOP. |

## 4. Reglas Deterministas del Motor

- **Regla Cardinal:** un faltante en un material y un sobrante en otro jamás se compensan entre sí en los totales globales. Si empatan en magnitud se sugieren como *Revuelto Candidato* con enlace mutuo, manteniendo intactas ambas discrepancias para trazabilidad financiera.
- **Exclusión de Sin Movimiento (`0 total`):** las filas con cero declarado, cero físico y cero daño se excluyen por defecto de Tira 1, Tira 2 y la hoja `Bultos` para no ensuciar el pegado.
- **Resolución Segura de Contenedor:** ignora etiquetas numéricas de resumen (como filas de *Faltante Importación = 288*) y aplica fallback robusto por nombre de archivo (`IMP-###`).
- **Layout #4:** cuando la hoja de calidad omite la columna de bultos complemento, el motor aplica rescate matemático determinista sin descartar unidades.

## 5. Protocolo de Montaje a Ciegas (Modo Pausa)

Cuando el libro de cierre solo posee cantidades facturadas (sin QC, sin `ZDESCARGA` ni packing list, o con conteo físico total en cero):

1. ClearDock activa automáticamente el estado **Modo Pausa / Montaje a Ciegas** con banner de advertencia.
2. Agrega la alerta `[MONTAJE A CIEGAS]` al resumen de auditoría.
3. Bloquea la emisión de Notas de Crédito (NCR) en `$0.00` y marca la documentación física de `Bultos` como pendiente hasta que el muelle entregue el conteo real.

Para probar este escenario, respalda un cierre existente y deja en cero `CONTROL DATA` o las columnas físicas `H`, `AS`, `AT`, `AW`.

## 6. Resolución de Problemas Frecuentes

| Síntoma | Causa y acción recomendada |
|---|---|
| El archivo es `.xls` binario heredado | ClearDock soporta `.xlsx` y `.xlsm` (OpenXML). Abre y guarda el archivo como `.xlsx` antes de auditar. |
| Hojas `ESQUEMA ALISTO` inflan Partes B | Resuelto en `v1.0.0`: las hojas auxiliares de esquema/alisto se ignoran al detectar particiones físicas. |
| Texto de empaque ilegible al seleccionar fila | Resuelto en la interfaz WPF mediante contraste explícito en celdas seleccionadas. |
| Dudas sobre movimientos SAP EWM (`427`/`522`/`711`) | Consulta [SOP_RECEPCION_SAP.md](SOP_RECEPCION_SAP.md) o la pestaña **SAP & Wiki**. |
