export interface SapTransactionEntry {
  code: string;
  title: string;
  objectKind: 'StandardTransaction' | 'ZTransaction' | 'SapTable';
  purpose: string;
  whenToUse: string;
  navigationPath?: string;
  inputs?: string[];
  outputs?: string[];
  epistemicTier: 'OfficialSapDoc' | 'CompanyVerified';
}

export interface SapDiagnosticGuide {
  guideId: string;
  title: string;
  problemSummary: string;
  affectedObjects: string[];
  targetDiscrepancyType: 'Shortage' | 'Overage' | 'RevueltoCandidate';
  transactionCodes: string[];
  investigationSteps: string[];
}

export const SAP_TRANSACTIONS: SapTransactionEntry[] = [
  {
    code: 'ME80FN',
    title: 'General Evaluations for Purchase Orders',
    objectKind: 'StandardTransaction',
    purpose:
      'Historial completo de pedidos de compra, entregas entrantes e historial de movimientos por material o proveedor.',
    whenToUse:
      'Investigar discrepancias de cantidades facturadas vs recibidas o revisar el historial de recepciones anteriores del PO.',
    navigationPath: 'SAP Menu -> Logística -> Gestión de materiales -> Compras -> Pedido -> Evaluaciones -> ME80FN',
    inputs: ['Número de Pedido (PO 43...)', 'Material', 'Centro (DC01)', 'Fechas de documento'],
    outputs: ['Historial de pedidos', 'Entregas asociadas', 'Historial de modificaciones'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'SE16N',
    title: 'General Table Display',
    objectKind: 'StandardTransaction',
    purpose:
      'Consulta directa de tablas de base de datos SAP (EKKO, EKPO, EINA, MAST, STPO) para verificación de datos maestros y compras.',
    whenToUse:
      'Verificar registros de info de compras (EINA), listas de materiales (MAST/STPO) o parámetros técnicos del pedido.',
    navigationPath: 'Transacción directa /nSE16N',
    inputs: ['Nombre de tabla', 'Filtros de campo (EBELN, MATNR, WERKS)'],
    outputs: ['Filas de base de datos crudas'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'MB51',
    title: 'Material Document List',
    objectKind: 'StandardTransaction',
    purpose:
      'Listado de documentos de material (movimientos 101, 102, 103, 105, 501) por material, centro o almacén.',
    whenToUse:
      'Rastrear entradas de mercancías exactas contabilizadas para un contenedor o verificar si una entrega ya fue ingresada.',
    navigationPath:
      'Logística -> Gestión de materiales -> Gestión de stocks -> Entorno -> Información de stocks -> Documentos de material',
    inputs: ['Material', 'Centro DC01', 'Clase de movimiento (101)', 'Fecha de contabilización'],
    outputs: ['Documentos de material', 'Cantidades', 'Unidad de medida', 'Usuario'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'VL31N',
    title: 'Create Inbound Delivery',
    objectKind: 'StandardTransaction',
    purpose: 'Creación de la entrega entrante previa a la recepción física.',
    whenToUse:
      'Generar el documento de entrega entrante a partir de un pedido de compra para habilitar la descarga en almacén.',
    navigationPath:
      'Logística -> Logistics Execution -> Entrada de mercancías -> Para entrega entrante -> Crear -> Documento individual',
    inputs: ['Número de pedido (PO)', 'Proveedor', 'Fecha de entrega'],
    outputs: ['Número de Entrega Entrante (18...)'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'RFUI',
    title: 'Radio Frequency Mobile UI',
    objectKind: 'StandardTransaction',
    purpose:
      'Interfaz para terminales de radiofrecuencia en almacén (EWM/WM) para confirmación de descarga, conteo y asignación de HU.',
    whenToUse: 'Confirmar tareas de descarga por contenedor y verificar unidades de manipulación (Handling Units - HU).',
    navigationPath: 'Transacción directa /nRFUI o terminal RF',
    inputs: ['Número de Tarea de Almacén', 'Handling Unit (HU)', 'Ubicación de destino'],
    outputs: ['Confirmación de tarea', 'Estado de stock'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'MIGO',
    title: 'Goods Movement',
    objectKind: 'StandardTransaction',
    purpose: 'Contabilización de entrada de mercancías (movimiento 101) referida a Pedido o Entrega Entrante.',
    whenToUse: 'Ejecutar la recepción formal de inventario tras finalizar la conciliación y revisión de calidad.',
    navigationPath: 'Logística -> Gestión de materiales -> Gestión de stocks -> Movimiento de mercancías -> MIGO',
    inputs: ['Operación: Entrada de mercancías (A01)', 'Referencia: Pedido (R01) o Entrega (R08)', 'Cantidades verificadas'],
    outputs: ['Documento de material generado', 'Contabilización de stock en almacén'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'ME21N',
    title: 'Create Purchase Order',
    objectKind: 'StandardTransaction',
    purpose: 'Creación de pedidos de compra.',
    whenToUse: 'Consultar estructura estándar de pedidos.',
    navigationPath: 'Compras -> Pedido -> Crear -> ME21N',
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'ME22N',
    title: 'Change Purchase Order',
    objectKind: 'StandardTransaction',
    purpose: 'Modificación de pedidos de compra.',
    whenToUse: 'Verificar historial de cambios o adiciones de posiciones al pedido.',
    navigationPath: 'Compras -> Pedido -> Modificar -> ME22N',
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'ME23N',
    title: 'Display Purchase Order',
    objectKind: 'StandardTransaction',
    purpose: 'Visualización detallada de pedidos de compra (PO 43...).',
    whenToUse: 'Consultar el detalle de posiciones, curva de tallas/colores, cantidades pedidas y estatus de entrega.',
    navigationPath: 'Compras -> Pedido -> Visualizar -> ME23N',
    inputs: ['Número de pedido (EBELN)'],
    outputs: ['Detalle de posiciones', 'Precios', 'Condiciones de entrega'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: '/SCWM/MON',
    title: 'EWM Warehouse Monitor',
    objectKind: 'StandardTransaction',
    purpose: 'Monitor central de almacén en SAP Embedded EWM para seguimiento de entregas entrantes (EE), tareas y HU.',
    whenToUse: 'Auditar bultos/cartones descargados en andén, tareas abiertas (427 -> 522) y conciliación física.',
    navigationPath: 'SAP Menu -> EWM -> Supervisión -> Monitor de almacén -> /SCWM/MON',
    inputs: ['Número de almacén', 'Entrega Entrante (EE)', 'Handling Unit (HU)'],
    outputs: ['Reporte de bultos, tareas y HU exportable a Excel'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: '/SCWM/PACK',
    title: 'EWM Packing Station',
    objectKind: 'StandardTransaction',
    purpose: 'Empaque y reempaque de unidades de manipulación (HU) en estación de recibo y revisión.',
    whenToUse: 'Consolidar bultos complementos, ajustar cantidades por HU o preparar devoluciones/NCR.',
    navigationPath: 'SAP Menu -> EWM -> Ejecución -> Empaque -> /SCWM/PACK',
    inputs: ['Puesto de trabajo', 'HU origen', 'Material / Cantidad'],
    outputs: ['HU actualizadas listas para ubicación (putaway)'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'MM60',
    title: 'Materials List',
    objectKind: 'StandardTransaction',
    purpose: 'Consulta masiva de catálogo de materiales, costos estándar, precios y unidad de medida por centro.',
    whenToUse: 'Validar precio unitario de factura y unidad de medida base para cuantificar notas de crédito (NCR).',
    navigationPath: 'SAP Menu -> Logística -> Gestión de materiales -> Maestro de materiales -> Otros -> MM60',
    inputs: ['Centro (DC01)', 'Rango de Materiales', 'Grupo de artículos'],
    outputs: ['Listado maestro de precios y parámetros de material'],
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'EINA',
    title: 'Purchasing Info Record - General Data',
    objectKind: 'SapTable',
    purpose: 'Tabla que almacena datos generales del registro de info de compras (relación material-proveedor).',
    whenToUse: 'Consultar códigos de material del proveedor, empaques y tolerancias de exceso/defecto.',
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'MAST',
    title: 'Material to BOM Link',
    objectKind: 'SapTable',
    purpose: 'Tabla que vincula materiales con listas de materiales (BOM).',
    whenToUse: 'Investigar si un material compuesto o prepack tiene desgloses en subcomponentes.',
    epistemicTier: 'OfficialSapDoc',
  },
  {
    code: 'STPO',
    title: 'BOM Items',
    objectKind: 'SapTable',
    purpose: 'Posiciones de lista de materiales que detallan los componentes y cantidades de un conjunto.',
    whenToUse: 'Validar curvas de tallas o componentes hijos en sets preempacados.',
    epistemicTier: 'OfficialSapDoc',
  },
];

export const SAP_DIAGNOSTIC_GUIDES: SapDiagnosticGuide[] = [
  {
    guideId: 'DIAG-01-FALTANTE',
    title: 'Investigación de Material Faltante (Shortage)',
    problemSummary: 'Diferencia negativa entre las unidades físicas recibidas vs unidades declaradas en factura.',
    affectedObjects: ['PO_43', 'MATERIAL', 'CONTAINER'],
    targetDiscrepancyType: 'Shortage',
    transactionCodes: ['ME80FN', 'ME23N', 'MB51'],
    investigationSteps: [
      '1. Verificar si existen bultos complementos o cajas en otra tarima no reportadas en el conteo inicial.',
      '2. En ME23N / ME80FN, revisar si el proveedor facturó la cantidad completa o si hubo aviso de embarque parcial (ASN).',
      '3. Consultar MB51 con movimiento 101 para asegurar que no se haya ingresado previamente por otra entrega.',
      '4. Si la diferencia persiste tras revisión física en andén, clasificar formalmente como FALTANTE y adjuntar en el cierre.',
    ],
  },
  {
    guideId: 'DIAG-02-SOBRANTE',
    title: 'Investigación de Material Sobrante (Overage)',
    problemSummary: 'Diferencia positiva con unidades físicas excedentes respecto a la factura del proveedor.',
    affectedObjects: ['PO_43', 'MATERIAL', 'CONTAINER'],
    targetDiscrepancyType: 'Overage',
    transactionCodes: ['ME23N', 'SE16N'],
    investigationSteps: [
      "1. Confirmar en ME23N la pestaña 'Entrega' para verificar la tolerancia de exceso de suministro (Overdelivery Tolerance).",
      "2. Verificar si el material sobrante corresponde a un 'Revuelto' compensatorio de otro material de la misma familia.",
      '3. En caso de ser exceso genuino fuera de tolerancia, notificar a Compras para ampliación de pedido o separación en almacén.',
    ],
  },
  {
    guideId: 'DIAG-03-REVUELTO',
    title: 'Investigación y Confirmación de Material Revuelto (Cross-Pack)',
    problemSummary: 'Par compensatorio entre materiales de la misma curva donde uno falta y el otro sobra en igual magnitud.',
    affectedObjects: ['PO_43', 'MATERIAL', 'CONTAINER'],
    targetDiscrepancyType: 'RevueltoCandidate',
    transactionCodes: ['SE16N', 'ME23N'],
    investigationSteps: [
      '1. Verificar que la suma neta de unidades entre el par coincida (neto cero o cercano a cero).',
      '2. Consultar EINA/STPO para comprobar si ambos materiales comparten la misma orden de empaque o proveedor.',
      '3. Documentar ambos materiales en el Cierre con la etiqueta REVUELTO y su contraparte de referencia sin alterar el pedido original.',
    ],
  },
];
