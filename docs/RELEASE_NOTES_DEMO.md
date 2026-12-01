# ClearDock v1.0.0 Release Notes

Initial public release uniting the **Web Edition (React 19 / TypeScript / Vite)**, the **Desktop Edition (.NET 9 WPF)**, and the legacy **Python CLI / Streamlit Engine** under a clean, privacy-first, deterministic architecture.

## Highlights in v1.0.0

- **Total Cross-Edition Parity:** Shared mathematical rules across `ClearDock Web` and `ClearDock Desktop` covering 3-Way Matching (`PO 43`, `Invoice 41`, `Dock QC`), Cardinal Discrepancy enforcement, Largest-Remainder BOM curve explosion, and dual carton presentation modes (Dock Count vs. Strict Customs).
- **Macro-Safe `.xlsm` Exporter with SHA-256 Integrity:** Patches `CIERRE RECEP` (`AS:AT`, `AW:AY`), repairs cleared `H` and `AU` formulas, synchronizes the `Bultos` sheet 1-to-1, and verifies `xl/vbaProject.bin` SHA-256 digest before and after generation.
- **Blind Receiving Protection (Pause Mode):** Automatically detects invoice-only setups without dock quality control (`declared > 0 && physical == 0`), locks NCR claims at `$0.00`, warns operators with `[MONTAJE A CIEGAS]`, and adjusts the physical binder checklist.
- **Edge-Case Hardening:**
  - Safe import ID extraction (never overwritten by non-zero summary counters such as `288`).
  - Layout #4 mathematical complement-carton rescue when QC omits explicit complement columns.
  - Automatic exclusion of auxiliary `ESQUEMA` / `ALISTO` tabs from container-partition detection.
  - Streaming reader without arbitrary 500-row limits.
  - Defensive `SapClipboardSanitizer` preserving alphanumeric SKUs (`1E2`), decoding numeric scientific notation (`1.455102001E+09`), and keeping negative currency signs (`$-50.00`, `(48)`).
- **SAP S/4HANA & Embedded EWM Knowledge Base:** Added `/SCWM/MON`, `/SCWM/PACK`, and `MM60` alongside `ME80FN`, `SE16N`, `MB51`, `VL31N`, `RFUI`, and `MIGO`, backed by the updated SOP covering RFUI `427`/`522`, `/SCWM/DIFF_ANALYZER` (`711`/`712`), and return PO `40...` workflows.
- **Zero Data Leaks & Configurable Runtime:** All sample datasets are synthetic; local paths, defaults, and branding use explicit environment variables (`.env.example`, `CLEARDOCK_*`, `VITE_*`).
- **Automated Verification & Release Pipeline:**
  - `.NET` test suite: **203 passing tests** across `Acr.Core`, `Acr.Infrastructure`, and `Acr.Desktop`.
  - Web unit test suite: deterministic Node test runner validating sanitization, packaging grammar, Cardinal Rules, and blind setup.
  - Python test suite: **55 passing tests** (with 3 optional corpus tests skipped cleanly when local sample directory is absent).
  - Cross-platform `npm run package:release` producing versioned `.zip` archives and `SHA256SUMS.txt`, wired to GitHub Actions CI and Release workflows.
