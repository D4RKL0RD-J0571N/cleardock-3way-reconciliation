<p align="center">
  <img src="docs/images/hero-banner.png" alt="ClearDock - Motor de Conciliación 3-Way" width="100%" />
</p>

<h1 align="center">ClearDock — Conciliación 3-Way de Inventarios</h1>

<p align="center">
  <strong>Motor determinista de auditoría 3-Way para Órdenes de Compra (PO), Facturación Aduanera y Recepción Física en Muelle.</strong>
</p>

<p align="center">
  <a href="https://github.com/D4RKL0RD-J0571N/cleardock-3way-reconciliation/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/cleardock-3way-reconciliation/ci.yml?branch=main&label=CI&style=flat-square" alt="CI Status" /></a>
  <a href="https://github.com/D4RKL0RD-J0571N/cleardock-3way-reconciliation/releases"><img src="https://img.shields.io/badge/version-v1.0.0-0284C7?style=flat-square" alt="Release v1.0.0" /></a>
  <img src="https://img.shields.io/badge/Web-React%2019%20%2B%20TypeScript-38BDF8?style=flat-square" alt="React 19 + TypeScript" />
  <img src="https://img.shields.io/badge/Desktop-.NET%209%20WPF-512BD4?style=flat-square" alt=".NET 9 WPF" />
  <img src="https://img.shields.io/badge/CLI-Python%203.10%2B-10B981?style=flat-square" alt="Python 3.10+" />
  <img src="https://img.shields.io/badge/Privacidad-100%25%20Local-0F766E?style=flat-square" alt="100% Local" />
</p>

<p align="center">
  <a href="README.md">English</a> |
  <strong>Español</strong> |
  <a href="web/README.es.md">Edición Web</a> |
  <a href="docs/README.md">Índice Documental</a> |
  <a href="docs/SOP_RECEPCION_SAP.md">SOP SAP S/4HANA y EWM</a> |
  <a href="docs/WIKI.md">Wiki Operativa</a>
</p>

---

## Descripción General

ClearDock automatiza el cruce de inventarios durante la recepción de contenedores e importaciones. Ejecuta reglas deterministas 100% en memoria local (navegador con React/TypeScript, escritorio nativo Windows con .NET 9 WPF o CLI en Python) sobre tres fuentes:

1. **Órdenes de Compra (`PO 43...`):** Cantidades y prepacks (`PRK`) solicitados al proveedor.
2. **Factura / Pedido de Nacionalización (`Pedido 41...` / Packing List):** Unidades declaradas, costos unitarios y bultos teóricos (`AW:AY`).
3. **Control de Calidad en Muelle (`CONTROL DATA` / Curvas `BASE DE DATOS`):** Descarga física real por bultos enteros, complementos, sueltas y desglose por talla.

No envía archivos a servidores externos ni requiere conexión en la nube.

---

## Capacidades Clave

| Capacidad | Descripción | Reglas y Controles |
|---|---|---|
| **Matriz Semáforo 3-Way** | Cruza `PO 43`, `Factura 41` y `QC` en contenedores simples o divididos (`Parte A`, `B`, `C`) sin límite de filas. | **Regla Cardinal:** faltantes y sobrantes de materiales distintos jamás se compensan entre sí. |
| **Motor de Bultos y Empaque** | Concilia descarga física (`ZDESCARGA`) vs Packing List (`AW:AY`) con modos Muelle Consolidado y Estricto Aduanero. | Distingue complementos (`8*48 1*36` = 9 bultos) de sueltas (`8*48 +36` = 8 bultos) y rescata hojas Layout #4. |
| **Explosión de Curvas (BOM)** | Reparte unidades recibidas del padre hacia sus SKUs hijos según proporciones `MAST`/`STPO`. | Aplica método de mayor residuo para que la suma de tallas coincida exactamente con el físico. |
| **Detección de Montaje a Ciegas** | Identifica plantillas que solo poseen factura sin conteo físico de muelle (`declarado > 0` y `físico == 0`). | Activa Modo Pausa, bloquea Notas de Crédito (NCR) en `$0.00` y emite alerta `[MONTAJE A CIEGAS]`. |
| **Exportador `.xlsm` Macro-Safe y TSV** | Genera tiras instantáneas (`AS:AT`, `AW:AY`) y libros oficiales `.xlsm` con fórmulas `H`, `AU` y hoja `Bultos` reparadas. | Preserva `xl/vbaProject.bin` íntegro verificando el hash SHA-256 antes y después de exportar. |
| **Validador SAP y Catálogo EWM** | Sanitiza tablas pegadas desde SAP GUI (`ME80FN`, `MB51`, `SE16N`) e incluye referencia SAP S/4HANA + EWM. | Conserva signos negativos (`$-50.00`, `(48)`), quita ceros de relleno y protege códigos alfanuméricos (`1E2`). |

---

## Vista Previa de Interfaz

<table>
  <tr>
    <td width="50%">
      <img src="docs/images/screen-bultos.png" alt="Auditoría de Bultos y Empaque" />
      <p align="center"><strong>Cuadre &amp; Bultos</strong> — Modo Conteo de Muelle vs Estricto Aduanero, calculadora canónica y hoja <code>Bultos</code> 1 a 1.</p>
    </td>
    <td width="50%">
      <img src="docs/images/screen-semaforo.png" alt="Matriz de Conciliación 3-Way" />
      <p align="center"><strong>Tabla Semáforo</strong> — Control cardinal de discrepancias, sugerencias de pares Revuelto y filtros por contenedor.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/images/screen-inspector.png" alt="Ficha 360 del Material" />
      <p align="center"><strong>Ficha 360 Material</strong> — Desglose en cuatro tarjetas (Identificación, PO 43, Factura 41, Saldos NCR) y tallas hijas.</p>
    </td>
    <td width="50%">
      <img src="docs/images/screen-export.png" alt="Exportador Excel Oficial Macro-Safe" />
      <p align="center"><strong>Exportación Oficial a Excel</strong> — Tiras <code>AS:AT</code> y <code>AW:AY</code> listas para pegar y descarga <code>.xlsm</code> con verificación SHA-256.</p>
    </td>
  </tr>
</table>

---

## Flujo Operativo

```mermaid
flowchart TD
    A["Control de Calidad (.xlsm / .xlsx)\nCONTROL DATA + BASE DE DATOS"] --> C["Detección Automática por Firma de Hojas"]
    B["Plantilla Oficial (.xlsm / .xlsx)\nCIERRE RECEP + DATOS GENERALES"] --> C
    C --> D{"Existe Conteo Físico?"}
    D -->|"No (Solo Factura)"| E["Modo Pausa / Montaje a Ciegas\nNCR Bloqueada en $0.00"]
    D -->|"Si"| F["Motor de Conciliación 3-Way\nRegla Cardinal + Revueltos + BOM"]
    F --> G["Auditoría de Bultos\nEnteros + Complementos vs Sueltas"]
    G --> H["Revisión Interactiva\nBultos / Ficha 360 / Semáforo / SAP"]
    H --> I["Entregables\nTiras AS:AT y AW:AY + Libro .xlsm Macro-Safe (SHA-256)"]
```

## Arquitectura Multi-Edición

```mermaid
flowchart LR
    subgraph Inputs["Libros Locales y Portapapeles SAP"]
      W1["Libro Control de Calidad"]
      W2["Plantilla CIERRE RECEP (.xlsm)"]
      W3["Tabla SAP GUI (ME80FN / MB51 / EWM)"]
    end

    subgraph Core["Núcleo Determinista Compartido"]
      R1["Sanitizador y Escáner de Firmas"]
      R2["QuantityEngine y Reparto BOM"]
      R3["DiscrepancyClassifier (Regla Cardinal)"]
    end

    subgraph Editions["Ediciones Ejecutables"]
      E1["Edición Web\nReact 19 + TS + SheetJS + JSZip"]
      E2["Edición Escritorio\nC# .NET 9 WPF + OpenXML"]
      E3["Python CLI y Streamlit\nAuditoría Batch y Pytest"]
    end

    subgraph Outputs["Salidas de Cierre"]
      O1["Cierre .xlsm Macro-Safe"]
      O2["Tiras TSV AS:AT y AW:AY"]
      O3["NCR y Checklist Físico"]
    end

    W1 --> R1
    W2 --> R1
    W3 --> R1
    R1 --> R2 --> R3
    R3 --> E1
    R3 --> E2
    R3 --> E3
    E1 --> O1
    E2 --> O1
    E1 --> O2
    E2 --> O2
    E3 --> O3
```

---

## Inicio Rápido

### 1. Edición Web (100% Navegador, Multiplataforma)

Requisitos: **Node.js 22+**.

```bash
npm --prefix web ci
npm run dev
```

Abre `http://localhost:3000`. Incluye contenedores de demostración anonimizados (`IMP-901`, `IMP-909`, `IMP-184`) para pruebas inmediatas. Variables opcionales en [`web/.env.example`](web/.env.example).

### 2. Edición de Escritorio (.NET 9 WPF — Windows)

Requisitos: **.NET 9 SDK** (para compilar) o el ejecutable portable desde GitHub Releases.

```bash
# Compilar solución completa
dotnet build src/dotnet/Acr.sln -c Release

# Ejecutar interfaz de escritorio
dotnet run --project src/dotnet/Acr.Desktop

# Publicar ejecutable único portable Windows x64
dotnet publish src/dotnet/Acr.Desktop/Acr.Desktop.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:EnableWindowsTargeting=true -o dist-portable/win-x64
```

Variables de entorno opcionales documentadas en [`.env.example`](.env.example).

### 3. CLI en Python

```bash
python -m pip install -r requirements.txt
python cli.py --qc ruta/al/qc.xlsx --cierre ruta/al/cierre.xlsm
```

---

## Scripts Disponibles

| Comando | Alcance | Propósito |
|---|---|---|
| `npm run dev` | Web | Inicia servidor local Vite en el puerto `3000`. |
| `npm run lint` | Web + .NET | Ejecuta `tsc --noEmit` y compila la solución `.NET 9` en Release. |
| `npm test` | .NET + Web | Ejecuta las `203` pruebas xUnit de `Acr.Tests` y las pruebas deterministas web. |
| `npm run build` | Web + .NET | Genera bundle web (`web/dist/`) y binarios Release `.NET`. |
| `npm run package:release` | Unificado | Ejecuta verificaciones, compila web y escritorio portable, empaca `.zip` y calcula `SHA256SUMS.txt`. |
| `python -m pytest tests -q` | Python | Ejecuta la batería unitaria en Python (`55 passed`). |

---

## Releases y Verificación de Integridad

Cada etiqueta Git `v*` ejecuta `.github/workflows/release.yml` y publica automáticamente:

- `cleardock-web-v<version>.zip` — Bundle estático de la edición Web.
- `cleardock-desktop-win-x64-v<version>.zip` — Ejecutable Windows x64 autocontenido (`ClearDock.Desktop.exe`).
- `SHA256SUMS.txt` — Sumas de verificación SHA-256.

```powershell
# Verificación en Windows PowerShell
Get-FileHash cleardock-desktop-win-x64-v1.0.0.zip -Algorithm SHA256
```

---

## Estructura del Proyecto

<details>
<summary>Desplegar árbol del repositorio</summary>

```text
cleardock-3way-reconciliation/
├── .github/workflows/         # Flujos CI y publicación de Releases
├── docs/                      # SOP SAP S/4HANA + EWM, Wiki, arquitectura e imágenes
├── scripts/                   # Empaquetado multiplataforma y cálculo SHA-256
├── src/
│   ├── dotnet/                # Acr.Core, Acr.Infrastructure, Acr.Desktop y Acr.Tests
│   └── *.py                   # Módulos del motor Python
├── web/                       # Aplicación React 19 + TypeScript + Vite + Tailwind
├── tests/                     # Suite pytest
├── .env.example               # Variables de entorno documentadas
├── .gitignore                 # Excluye artefactos de build, release, secretos y datos
└── package.json               # Orquestación unificada v1.0.0
```

</details>
