# Known Limitations — ClearDock

## 1. Input Formats & Workbook Assumptions

- **Supported Excel formats:** ClearDock reads and writes `.xlsx` and `.xlsm` (OpenXML). Binary legacy `.xls` files (OLE2/BIFF), PDFs (digital or scanned), Outlook emails (`.msg` / `.eml`), and warehouse photos are not ingested directly and must be converted or summarized into the QC / Closure Excel workbooks prior to import.
- **Sheet signatures:** Automated detection expects `CONTROL DATA` / `BASE DE DATOS` (Quality Control) and `CIERRE RECEP` / `DATOS GENERALES` (Closure workbook) or a combined hybrid workbook containing both sets of tabs.

## 2. Operational & Functional Scope

- **Blind receiving detection:** Triggered when declared invoiced units are greater than zero while physical dock units equal zero (or no QC/ZDESCARGA/packing list input is present). Partially tallied containers are audited normally under the assumption that uncounted items are genuine shortages or pending partitions.
- **Phase 2 dispatch reconciliation (`CIERRE DESP`):** Schema awareness and `Mov 641` fields exist in domain models for future expansion, while active automated reconciliation targets Phase 1 Receiving Closure (`PO 43` vs. `Order 41` vs. `Dock QC`).
- **No direct live SAP RFC/OData connection:** By design for air-gapped and security-sensitive warehouse environments, ERP tables (`ME80FN`, `MB51`, `SE16N`, `/SCWM/MON`) are imported via Excel workbooks or cleaned in the offline SAP Clipboard Validator rather than connecting live credentials to ERP hosts.

## 3. Runtime & Distribution Constraints

- **Web edition memory limits:** All parsing and macro-safe `.xlsm` zip reassembly run locally inside browser RAM for strict data privacy; unusually massive multi-megabyte workbooks depend on browser tab memory limits.
- **Desktop target:** `ClearDock.Desktop` targets `.NET 9` (`net9.0-windows`) WPF and produces a self-contained Windows x64 single-file executable. Cross-platform Linux/macOS users should use the browser-based Web Edition or Python CLI.
- **Code signing:** Release binaries produced by CI are reproducible and verified via `SHA256SUMS.txt`, but are unsigned; Windows SmartScreen may display an unknown-publisher prompt on first launch unless signed with an organizational certificate.
- **Python legacy parity:** `src/*.py` preserves the core Python engine and 55 unit tests, whereas newer edge-case hardenings (`IMP-207` Layout #4 complement rescue, largest-remainder BOM rounding, hybrid workbook signature swapping, and full blind-receiving UI state) live primarily in the C# Desktop and React Web editions.
