import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const require = createRequire(import.meta.url);
const distRoot = resolve(process.cwd(), '.test-dist');

const { cleanMaterialCode, cleanNumber, cleanString } = require(
  resolve(distRoot, 'utils', 'sanitizer.js')
);
const { formatPackagingExpression, parsePackagingExpression } = require(
  resolve(distRoot, 'utils', 'quantityEngine.js')
);
const { classifyAllDiscrepancies, isItemZeroTotal } = require(
  resolve(distRoot, 'utils', 'discrepancyClassifier.js')
);
const { computeSummary } = require(resolve(distRoot, 'utils', 'engine.js'));

function buildItem(overrides = {}) {
  return {
    source_row: 13,
    material_code: 'MAT-100',
    vendor_material: 'ST-100',
    description: 'STANDARD GARMENT',
    category: 'CABALLEROS',
    order_po_43: 'PO-4300',
    quantity_po_43_prk: 10,
    quantity_po_43_units: 120,
    quantity_inv_41_prk: 10,
    quantity_inv_41_units: 120,
    received_real_units: 120,
    curve_total: 12,
    unit_cost: 5,
    container_part: 'A',
    sap_mov_101: 0,
    sap_mov_641: 0,
    children: [],
    faltante: 0,
    danado: 0,
    sobrante: 0,
    revuelto: 0,
    revuelto_saliendo: 0,
    revuelto_destino: '',
    revuelto_entrando: 0,
    revuelto_origen: '',
    is_zero_total: false,
    discrepancy_type: 'ExactMatch',
    discrepancy_label: 'CUADRADO (0 DIF)',
    status: 'LIMPIO',
    ncr_amount: 0,
    observations: '',
    bultos_descarga: 10,
    unidades_descarga: 120,
    bultos_packing_list: 10,
    unidades_packing_list: 120,
    empaque_str: '10*12',
    canonical_packaging: '10*12',
    bultos_str: '10',
    um: 'PRK',
    bultos_enteros: 10,
    unidades_por_bulto_entero: 12,
    bultos_complementos: 0,
    unidades_por_box: 0,
    unidades_por_bulto_comp: 0,
    loose_units: 0,
    unidades_por_bulto: 12,
    dif_bultos: 0,
    quantity_flags: [],
    is_blind_setup: false,
    ...overrides,
  };
}

test('sanitizer preserves negative currency values and SAP alphanumeric SKUs', () => {
  assert.equal(cleanNumber('$-50.00'), -50);
  assert.equal(cleanNumber('(1,250.50)'), -1250.5);
  assert.equal(cleanMaterialCode('1.455102001E+09'), '1455102001');
  assert.equal(cleanMaterialCode('1E2'), '1E2');
  assert.equal(cleanString('  A\u00a0  B  '), 'A B');
});

test('quantity engine distinguishes complement cartons vs loose units', () => {
  const complement = parsePackagingExpression('8*48 1*36');
  assert.equal(complement.total_boxes, 9);
  assert.equal(complement.total_units, 420);
  assert.equal(complement.has_loose, false);

  const loose = parsePackagingExpression('8*48 +36');
  assert.equal(loose.total_boxes, 8);
  assert.equal(loose.total_units, 420);
  assert.equal(loose.loose_units, 36);
  assert.equal(loose.has_loose, true);

  assert.equal(
    formatPackagingExpression({
      fullCartons: 8,
      unitsPerFull: 48,
      compCartons: 1,
      unitsInComp: 36,
      looseUnits: 0,
      curveTotal: 12,
      isZeroTotal: false,
    }),
    '8*48 1*36'
  );
  assert.equal(
    formatPackagingExpression({
      fullCartons: 0,
      unitsPerFull: 0,
      compCartons: 0,
      unitsInComp: 0,
      looseUnits: 0,
      curveTotal: 12,
      isZeroTotal: true,
    }),
    '0'
  );
});

test('classifier enforces Cardinal Discrepancy Rule and ZeroTotal exclusion', () => {
  const zeroItem = buildItem({
    material_code: 'MAT-000',
    quantity_inv_41_prk: 0,
    quantity_inv_41_units: 0,
    received_real_units: 0,
    bultos_descarga: 0,
    unidades_descarga: 0,
    bultos_packing_list: 0,
    unidades_packing_list: 0,
  });
  zeroItem.is_zero_total = isItemZeroTotal(zeroItem);

  const shortageItem = buildItem({
    material_code: 'MAT-SHORT',
    quantity_inv_41_units: 120,
    received_real_units: 72,
    faltante: 48,
  });
  const overageItem = buildItem({
    material_code: 'MAT-OVER',
    quantity_inv_41_units: 120,
    received_real_units: 168,
    sobrante: 48,
  });

  const items = [zeroItem, shortageItem, overageItem];
  const stats = classifyAllDiscrepancies(items, false);
  const summary = computeSummary(items, { import_id: 'TEST-01' }, stats);

  assert.equal(zeroItem.discrepancy_type, 'ZeroTotal');
  assert.equal(shortageItem.discrepancy_type, 'RevueltoCandidate');
  assert.equal(overageItem.discrepancy_type, 'RevueltoCandidate');
  assert.equal(stats.revueltoPairsCount, 1);
  assert.equal(stats.totalShortageUnits, 48);
  assert.equal(stats.totalOverageUnits, 48);
  assert.equal(summary.active_styles_count, 2);
  assert.equal(summary.zero_total_count, 1);
});

test('blind setup blocks NCR claims and marks summary as PAUSA', () => {
  const blindItem = buildItem({
    material_code: 'MAT-BLIND',
    quantity_inv_41_units: 240,
    received_real_units: 0,
    bultos_descarga: 0,
    unidades_descarga: 0,
    bultos_packing_list: 0,
    unidades_packing_list: 0,
    is_blind_setup: true,
  });
  const stats = classifyAllDiscrepancies([blindItem], true);
  const summary = computeSummary([blindItem], { import_id: 'BLIND-01' }, stats);

  assert.equal(blindItem.discrepancy_type, 'BlindSetup');
  assert.equal(blindItem.ncr_amount, 0);
  assert.equal(summary.is_blind_setup, true);
  assert.equal(summary.status.includes('PAUSA'), true);
});
