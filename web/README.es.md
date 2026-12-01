# ClearDock — Edición Web

Suite de Conciliación 3-Way de Inventarios y Cierre de Recepción ejecutada 100% en el navegador con **React 19, TypeScript, Vite, Tailwind CSS, SheetJS y JSZip**.

> Versión en inglés: [README.md](README.md)

## Capacidades Principales

- **Procesamiento Local en Navegador (.xlsm / .xlsx):** Detección dinámica de encabezados (`CONTROL DATA` fila 6, `CIERRE RECEP` fila 12), explosión de curvas desde `BASE DE DATOS`, soporte para Layout #4 y detección automática de montaje a ciegas.
- **Escenarios de Demostración Anonimizados:** Contenedores listos para probar (`IMP-901` cierre limpio, `IMP-909` discrepancias cardinales y par revuelto, `IMP-184` modo pausa sin QC).
- **8 Módulos Operativos:** Cuadre & Bultos, Ficha 360 de Material, Tabla Semáforo, Explosión de Curvas (BOM), Validador de Portapapeles SAP, Exportador Excel & `.xlsm` Macro-Safe (verificación SHA-256 de VBA), Checklist físico y Enciclopedia SAP S/4HANA + EWM.

## Ejecución Local

```bash
npm install
npm run dev
```

Disponible en `http://localhost:3000`. Consulta `web/.env.example` para personalizar título, subtítulo o idioma inicial (`VITE_DEFAULT_LANG`).

## Scripts

```bash
npm run lint   # Validación estricta de tipos TypeScript
npm run test   # Pruebas unitarias deterministas en Node
npm run build  # Compilación de producción en web/dist/
```
