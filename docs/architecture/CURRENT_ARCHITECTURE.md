# Current Architecture — ClearDock

## 1. Multi-Edition Shared Ruleset

```
              +-------------------------- shared deterministic rules ---------------------------+
  QC .xlsm -->| read -> classify (Cardinal Rule) -> BOM split -> packaging -> strips/Bultos ->  |--> closure .xlsm
  Closure  -->|                                                                                 |    (VBA SHA-256 verified)
              +---------------------------------------------------------------------------------+
  src/dotnet  (C# .NET 9 WPF, primary desktop)     web/ (React/TS, browser-only)     src/*.py (Python CLI/Streamlit)
```

## 2. Desktop Solution (`src/dotnet/Acr.sln`, `net9.0` / `net9.0-windows`)

| Project | Responsibility | Key Types |
|---|---|---|
| `Acr.Core` | Pure domain with zero filesystem I/O (guarded by `CoreIsolationTests`) | `DiscrepancyClassifier`, `QuantityEngine`, `BomAllocationService`, `SapClipboardSanitizer`, `DailyLogLifecycleValidator`, `HistoricalIdentityMatcher`, `OperationalSafetyPolicy`, `SapKnowledge/*` |
| `Acr.Infrastructure` | OpenXML streaming I/O and orchestration | `QcReader`, `ClosureTemplateReader`, `WorkbookSignatureScanner`, `ReceivingPipeline`, `ClosureExporter`, `FormulaIntegrityAuditor`, `DailyLogRepository`, `OperationalSafetyGuard`, `AtomicFileTransaction`, `DefaultSapCatalog` |
| `Acr.Desktop` | WPF (`ClearDock.Desktop`) + MVVM; single `MainViewModel`, `MainWindow.xaml` with 8 tabs | Commands for file browsing, 3-way reconciliation, strip copy, SAP clipboard sanitize, macro-safe export, SAP catalog search |
| `Acr.Tests` | xUnit automated test suite (203 tests) | Domain isolation, OpenXML parsing, Layout #4 hardening, blind receiving, macro SHA-256 preservation, ViewModel behavior |

### Reconciliation Pipeline (`ReceivingPipeline.Execute`)

1. **Signature Detection:** `WorkbookSignatureScanner` classifies each workbook (`QcInspection`, `ReceivingClosure`, `HybridQcAndClosure`); swapped QC/Closure inputs are automatically corrected.
2. **Streaming Parse:** `QcReader` reads `CONTROL DATA` (header row 6), `BASE DE DATOS` (BOM ratios), and container parts (`PARTE A/B/C`) ignoring auxiliary `ESQUEMA`/`ALISTO` sheets. `ClosureTemplateReader` reads `DATOS GENERALES` and `CIERRE RECEP` (header row 12, data from row 13+, no 500-row cap).
3. **Deterministic Classification:** `DiscrepancyClassifier.CompareMerchandise` classifies `ExactMatch`, `Shortage`, `Overage`, `RevueltoCandidate`, `CartonMismatchOnly`, `DamageOnly`, `UnexpectedItem`, `MissingItem`, `PendingPart`, `ZeroTotal`, and `BlindSetup` while strictly upholding the Cardinal Discrepancy Rule.
4. **Enrichment:** Largest-remainder child SKU allocation (`BomAllocationService`), canonical packaging synthesis (`NxM 1*K` vs `NxM +K`), and NCR monetary valuation (blocked to `0` during blind setups).
5. **Safe Output:** Generates `Bultos` presentation rows, TSV copy strips (`AS:AT`, `AW:AY`), and optional macro-safe `.xlsm` export guarded by `xl/vbaProject.bin` SHA-256 verification and atomic file transactions.

## 3. Web Edition (`web/src`)

100% browser-resident React 19 + TypeScript + Tailwind CSS + SheetJS + JSZip engine:
- **Core modules:** `utils/excelParser.ts`, `utils/discrepancyClassifier.ts`, `utils/quantityEngine.ts`, `utils/sanitizer.ts`, `utils/validator.ts`, `utils/engine.ts`, `utils/macroSafeXlsmExporter.ts`, `utils/i18n.ts`.
- **UI modules:** `FileExplorerView`, `KpiHeaderBar`, and 8 feature tabs (`BultosTab`, `InspectorTab`, `SemaforoTab`, `CurvesTab`, `SapValidatorTab`, `ExcelExportTab`, `ChecklistTab`, `SapWikiTab`).
- **Configuration:** Supports runtime customization via `VITE_APP_NAME`, `VITE_APP_SUBTITLE`, and `VITE_DEFAULT_LANG`.

## 4. Python CLI & Streamlit Legacy Edition (`src/*.py`, `app.py`, `cli.py`)

Headless batch CLI (`cli.py`, `generar_cierre_oficial.py`) and local Streamlit dashboard (`app.py`) reading paths from `CLEARDOCK_DATA_DIR` / `CLEARDOCK_CORPUS_DIR` environment variables. Useful for scripted audits; the C# Desktop and React Web editions contain the latest parity fixes.

## 5. Build, Verification & Release Packaging

`npm run package:release` (`scripts/package-release.mjs`) executes:
1. Full lint/build check (`npm run lint`)
2. `.NET` and Web unit tests (`npm test`)
3. Production web bundle (`npm --prefix web run build`)
4. Self-contained Windows x64 single-file desktop publish (`dotnet publish`)
5. Versioned ZIP archive creation (`cleardock-web-v<version>.zip`, `cleardock-desktop-win-x64-v<version>.zip`) and `SHA256SUMS.txt` generation in `release/`.
