<p align="center">
  <img src="docs/images/hero-banner.png" alt="ClearDock - 3-Way Inventory Reconciliation Engine" width="100%" />
</p>

<h1 align="center">ClearDock — 3-Way Inventory Reconciliation</h1>

<p align="center">
  <strong>Deterministic 3-Way Supply Chain Audit Engine for Purchase Orders (PO), Customs Invoices, and Warehouse Dock Receipts.</strong>
</p>

<p align="center">
  <a href="https://github.com/D4RKL0RD-J0571N/cleardock-3way-reconciliation/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/cleardock-3way-reconciliation/ci.yml?branch=main&label=CI&style=flat-square" alt="CI Status" /></a>
  <a href="https://github.com/D4RKL0RD-J0571N/cleardock-3way-reconciliation/releases"><img src="https://img.shields.io/badge/release-v1.0.0-0284C7?style=flat-square" alt="Release v1.0.0" /></a>
  <img src="https://img.shields.io/badge/Web-React%2019%20%2B%20TypeScript-38BDF8?style=flat-square" alt="React 19 + TypeScript" />
  <img src="https://img.shields.io/badge/Desktop-.NET%209%20WPF-512BD4?style=flat-square" alt=".NET 9 WPF" />
  <img src="https://img.shields.io/badge/CLI-Python%203.10%2B-10B981?style=flat-square" alt="Python 3.10+" />
  <img src="https://img.shields.io/badge/Privacy-100%25%20Local-0F766E?style=flat-square" alt="100% Local" />
</p>

<p align="center">
  <strong>English</strong> |
  <a href="README.es.md">Espanol</a> |
  <a href="web/README.md">Web Edition</a> |
  <a href="docs/README.md">Documentation Index</a> |
  <a href="docs/SOP_RECEPCION_SAP.md">SAP S/4HANA &amp; EWM SOP</a> |
  <a href="docs/WIKI.md">Operator Wiki</a>
</p>

---

## Overview

ClearDock eliminates manual spreadsheet cross-checking during container receiving and inventory closure. It deterministically reconciles three operational data sources completely offline inside browser memory (React/TypeScript), on the desktop (.NET 9 WPF), or via scripted CLI (Python):

1. **Purchase Orders (`PO 43...`)**: Requested unit and prepack (`PRK`) quantities from international vendors.
2. **Customs & Nationalization Invoice (`Order 41...` / Packing List)**: Billed quantities, declared unit costs, and carton expectations (`AW:AY`).
3. **Physical Dock Inspection (`CONTROL DATA` / Quality Control)**: Unloaded full cartons, complement cartons, loose units, and prepack size-curve breakdowns (`BASE DE DATOS`).

All processing happens strictly locally with zero external uploads or telemetry.

---

## Core Capabilities

| Capability | Description | Engine Rules & Safeguards |
|---|---|---|
| **3-Way Reconciliation Matrix** | Reconciles `PO 43`, `Order 41`, and Dock QC across multi-part containers (`Part A`, `Part B`, `Part C`) without row caps. | Enforces the **Cardinal Discrepancy Rule**: shortages and overages never cancel each other across distinct materials. |
| **Canonical Carton & Packaging Engine** | Audits physical dock cartons (`ZDESCARGA`) against vendor packing lists (`AW:AY`) with Dock Count vs. Strict Customs toggles. | Distinguishes full+complement (`8*48 1*36` = 9 boxes) from loose units (`8*48 +36` = 8 boxes) and rescues Layout #4 sheets. |
| **Prepack BOM Curve Explosion** | Distributes parent prepack receipts across child size SKUs using Bill of Materials (`MAST` / `STPO` ratios). | Uses the Largest-Remainder allocation method so child SKU totals always match physical parent receipts. |
| **Blind Receiving Protection** | Detects invoice-only templates uploaded before dock counting finishes (`declared > 0` and `physical == 0`). | Activates Pause Mode, locks Credit Note (`NCR`) claims at `$0.00`, flags `[MONTAJE A CIEGAS]`, and updates the binder checklist. |
| **Macro-Safe `.xlsm` & TSV Exporter** | Generates instant TSV strips (`AS:AT`, `AW:AY`) and squared closure `.xlsm` workbooks with repaired formulas (`H`, `AU`, `Bultos`). | Preserves `xl/vbaProject.bin` verbatim and validates SHA-256 checksums pre- and post-export. |
| **SAP Clipboard Sanitizer & Catalog** | Cleans raw SAP GUI tables (`ME80FN`, `MB51`, `SE16N`) and provides an offline S/4HANA + Embedded EWM reference. | Restores negative signs (`$-50.00`, `(48)`), neutralizes SAP zero-padding, and protects alphanumeric codes (`1E2`). |

---

## Interface Preview

<table>
  <tr>
    <td width="50%">
      <img src="docs/images/screen-bultos.png" alt="Cartons and Packaging Audit" />
      <p align="center"><strong>Cartons &amp; Packaging Audit</strong> — Dock Count vs. Strict Customs, canonical strings, and 1-to-1 <code>Bultos</code> sheet projection.</p>
    </td>
    <td width="50%">
      <img src="docs/images/screen-semaforo.png" alt="3-Way Status Semaforo Matrix" />
      <p align="center"><strong>Status Semaforo Matrix</strong> — Cardinal variance tracking, Revuelto pair hints, and pending container part isolation.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/images/screen-inspector.png" alt="360 Material Inspector" />
      <p align="center"><strong>360 Material Inspector</strong> — Four-card style breakdown covering PO 43, Invoice 41, dock units, NCR impact, and BOM sizes.</p>
    </td>
    <td width="50%">
      <img src="docs/images/screen-export.png" alt="Official Excel and Macro-Safe Export" />
      <p align="center"><strong>Official Excel Export</strong> — Live <code>AS:AT</code> and <code>AW:AY</code> strips plus SHA-256 verified macro-safe <code>.xlsm</code> download.</p>
    </td>
  </tr>
</table>

---

## Operational Workflow

```mermaid
flowchart TD
    A["Quality Control (.xlsm / .xlsx)\nCONTROL DATA + BASE DE DATOS"] --> C["Signature & Header Auto-Detection"]
    B["Official Closure Template (.xlsm / .xlsx)\nCIERRE RECEP + DATOS GENERALES"] --> C
    C --> D{"Physical Tally Present?"}
    D -->|"No (Invoice Only)"| E["Pause Mode / Blind Receiving\nNCR Locked at $0.00"]
    D -->|"Yes"| F["3-Way Matching Engine\nCardinal Rule + Revuelto Pairing + BOM Split"]
    F --> G["Carton Reconciliation\nFull + Complement vs Loose Units"]
    G --> H["Interactive Review\nBultos / 360 Inspector / Semaforo / SAP Validator"]
    H --> I["Outputs\nTSV Strips (AS:AT & AW:AY) + Macro-Safe .xlsm (VBA SHA-256)"]
```

## Multi-Edition Architecture

```mermaid
flowchart LR
    subgraph Inputs["Local Workbooks & SAP Exports"]
      W1["QC Inspection Workbook"]
      W2["Closure Template (.xlsm)"]
      W3["SAP GUI Clipboard (ME80FN / MB51 / EWM)"]
    end

    subgraph Core["Shared Deterministic Domain Rules"]
      R1["Sanitizer & Signature Scanner"]
      R2["QuantityEngine & BOM Largest Remainder"]
      R3["DiscrepancyClassifier (Cardinal Rule)"]
    end

    subgraph Editions["Execution Runtimes"]
      E1["Web Edition\nReact 19 + TS + SheetJS + JSZip"]
      E2["Desktop Edition\nC# .NET 9 WPF + OpenXML"]
      E3["Python CLI & Streamlit\nBatch Audits & Pytest Suite"]
    end

    subgraph Outputs["Audit Deliverables"]
      O1["Macro-Safe .xlsm Closure"]
      O2["AS:AT & AW:AY Paste Strips"]
      O3["NCR & Physical Binder Checklist"]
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

## Quickstart

### 1. Web Edition (Browser-Only, Cross-Platform)

Prerequisites: **Node.js 22+**.

```bash
npm --prefix web ci
npm run dev
```

Open `http://localhost:3000`. Built-in anonymized sample containers (`IMP-901`, `IMP-909`, `IMP-184`) let you audit scenarios immediately without external files. Optional customization flags live in [`web/.env.example`](web/.env.example).

### 2. Desktop Edition (.NET 9 WPF — Windows)

Prerequisites: **.NET 9 SDK** (for building from source) or download the standalone self-contained `.exe` from GitHub Releases.

```bash
# Build solution
dotnet build src/dotnet/Acr.sln -c Release

# Launch Desktop WPF app
dotnet run --project src/dotnet/Acr.Desktop

# Or publish single-file standalone Windows x64 executable (~65 MB, no runtime required)
dotnet publish src/dotnet/Acr.Desktop/Acr.Desktop.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:EnableWindowsTargeting=true -o dist-portable/win-x64
```

Optional runtime path configuration environment variables are documented in [`.env.example`](.env.example).

### 3. Python CLI & Legacy Suite

Prerequisites: **Python 3.10+**.

```bash
python -m pip install -r requirements.txt
python cli.py --qc path/to/qc.xlsx --cierre path/to/closure.xlsm
```

---

## Available Scripts

| Command | Scope | Purpose |
|---|---|---|
| `npm run dev` | Web | Starts the Vite development server on port `3000`. |
| `npm run lint` | Web + .NET | Runs `tsc --noEmit` strict typechecking and `dotnet build -c Release`. |
| `npm test` | .NET + Web | Runs all `203` xUnit tests in `Acr.Tests` and Web deterministic core tests. |
| `npm run build` | Web + .NET | Builds the production Vite bundle (`web/dist/`) and Release .NET binaries. |
| `npm run package:release` | Unified | Runs lint, tests, web build, Windows x64 single-file publish, `.zip` packaging, and `SHA256SUMS.txt`. |
| `python -m pytest tests -q` | Python | Runs Python unit tests (`55 passed` offline; local corpus tests skip cleanly when absent). |

---

## Releases & Verification

Every Git tag matching `v*` triggers `.github/workflows/release.yml`, producing reproducible release archives in GitHub Releases:

- `cleardock-web-v<version>.zip` — Static browser-only Web Edition bundle (`web/dist/`).
- `cleardock-desktop-win-x64-v<version>.zip` — Self-contained `ClearDock.Desktop.exe` for Windows x64 (no .NET install needed).
- `SHA256SUMS.txt` — SHA-256 digests for archive integrity verification.

Verify downloaded release archives before running:

```bash
# Linux / macOS / Git Bash
sha256sum -c SHA256SUMS.txt
```

```powershell
# Windows PowerShell
Get-FileHash cleardock-desktop-win-x64-v1.0.0.zip -Algorithm SHA256
```

---

## Project Structure

<details>
<summary>Expand repository layout</summary>

```text
cleardock-3way-reconciliation/
├── .github/
│   └── workflows/
│       ├── ci.yml                     # Automated Web, Python, and .NET CI pipeline
│       └── release.yml                # Tag-triggered GitHub Release & checksum publisher
├── docs/
│   ├── images/                        # Hero banner & anonymized UI screenshots
│   ├── architecture/                  # System architecture reference
│   ├── quality/                       # Scope & known limitations
│   ├── SOP_RECEPCION_SAP.md           # SAP S/4HANA + Embedded EWM goods receipt SOP
│   ├── WIKI.md                        # Operator guide (ES)
│   └── RELEASE_NOTES_DEMO.md          # v1.0.0 changelog
├── scripts/
│   └── package-release.mjs            # Cross-platform build, publish, ZIP, and SHA-256 tool
├── src/
│   ├── dotnet/
│   │   ├── Acr.sln                    # .NET 9 Solution
│   │   ├── Acr.Core/                  # Pure deterministic domain & SAP knowledge models
│   │   ├── Acr.Infrastructure/        # Streaming OpenXML readers, exporter & safety guard
│   │   ├── Acr.Desktop/               # Windows WPF Desktop UI (ClearDock.Desktop)
│   │   └── Acr.Tests/                 # xUnit parity & hardening test suite (203 tests)
│   └── *.py                           # Legacy Python engine modules
├── web/
│   ├── public/                        # PWA manifest & vector icon
│   ├── src/
│   │   ├── components/                # 8 interactive reconciliation workspace views
│   │   ├── data/                      # Anonymized demo containers & SAP T-Code catalog
│   │   ├── types/                     # TypeScript domain contracts
│   │   └── utils/                     # Parser, classifier, BOM, sanitizer & XLSM exporter
│   └── tests/                         # Node deterministic unit test suite
├── tests/                             # Python pytest suite
├── .env.example                       # Root environment template
├── .gitignore                         # Excludes build, release, secrets & local data
└── package.json                       # Unified workspace scripts (v1.0.0)
```

</details>
