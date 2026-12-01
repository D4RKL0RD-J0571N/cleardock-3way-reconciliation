# ClearDock Web Edition

Browser-resident 3-Way Inventory Reconciliation & Goods Receipt Closure Suite built with **React 19, TypeScript, Vite, Tailwind CSS, SheetJS, and JSZip**.

> Read this in Spanish: [README.es.md](README.es.md)

## Capabilities

- **Zero-Upload Client-Side Processing:** Reads `.xlsx` and `.xlsm` workbooks in browser memory with dynamic header detection (`CONTROL DATA` Row 6, `CIERRE RECEP` Row 12, `BASE DE DATOS` BOM table).
- **Interactive Sample Scenarios:** Ready-to-run anonymized containers covering clean closure (`IMP-901`), Cardinal Discrepancies & Revuelto pair (`IMP-909`), and Blind SAP Setup / Pause Mode (`IMP-184`).
- **8 Operational Modules:** Cartons & Packaging (`Bultos`), 360 Material Inspector, Status Matrix (`Semaforo`), Prepack BOM Curve Breakdown, SAP Clipboard Validator, Official Excel & Macro-Safe `.xlsm` Exporter (SHA-256 `xl/vbaProject.bin` check), Physical Binder Checklist, and SAP S/4HANA + EWM Wiki.

## Running Locally

```bash
npm install
npm run dev
```

Runs at `http://localhost:3000`. Configure optional runtime defaults via `web/.env.example`.

## Scripts

```bash
npm run lint   # TypeScript strict check
npm run test   # Core deterministic reconciliation unit tests
npm run build  # Production bundle to web/dist/
```
