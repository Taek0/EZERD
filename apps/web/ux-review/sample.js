import {
  addTableReference,
  createEmptyNativeDocument,
  createNativeColumn,
  createNativeTable,
  defaultDatabaseContext,
  nativeColumnTypeDisplay,
} from '@ezerd/model';
import { projectEntry } from '../src/features/projects/project-entry';

export const all = '__tables__';
const db = defaultDatabaseContext('postgresql');
const domains = [
  ['member', '회원', '#4875c9', '회원 계정과 연락처'],
  ['sales', '주문', '#118677', '주문 내역과 주문별 상품'],
  ['catalog', '상품', '#8961bd', '판매 상품과 가격'],
];
const tables = [
  [
    'customers',
    '고객',
    'member',
    0,
    0,
    [
      ['id', '고객 번호', 'bigint'],
      ['name', '이름'],
      ['email', '이메일'],
      ['phone', '연락처'],
      ['joined_at', '가입일', 'date'],
    ],
  ],
  [
    'orders',
    '주문',
    'sales',
    524,
    0,
    [
      ['id', '주문 번호', 'bigint'],
      ['customer_id', '고객 번호', 'bigint', 'customers'],
      ['status', '주문 상태'],
      ['total_amount', '결제 금액', 'integer'],
      ['ordered_at', '주문일', 'date'],
    ],
  ],
  [
    'order_items',
    '주문 항목',
    'sales',
    524,
    362,
    [
      ['id', '항목 번호', 'bigint'],
      ['order_id', '주문 번호', 'bigint', 'orders'],
      ['product_id', '상품 번호', 'bigint', 'products'],
      ['quantity', '수량', 'integer'],
      ['unit_price', '판매 단가', 'integer'],
    ],
  ],
  [
    'products',
    '상품',
    'catalog',
    0,
    362,
    [
      ['id', '상품 번호', 'bigint'],
      ['name', '상품명'],
      ['sku', '상품 코드'],
      ['price', '기본 가격', 'integer'],
      ['stock', '재고 수량', 'integer'],
    ],
  ],
];
let doc = {
  ...createEmptyNativeDocument(db),
  tables: [],
  columns: [],
  keys: [],
  tableRelations: [],
};
doc.domains = domains.map(([id, name, color, description], i) => {
  doc.layout.nodes.push({
    id: 'node-' + id,
    objectId: id,
    viewId: 'overview',
    x: i * 300,
    y: 0,
    width: 250,
    height: 205,
  });
  return { id, name, color, description };
});
for (const [id, logical, domain, , , fields] of tables) {
  const table = createNativeTable(db, id, domain);
  table.canvasDisplay = { showComment: false, showNullable: true };
  table.physical.name = id;
  table.logical.name = logical;
  doc.tables.push(table);
  for (const [name, label, type = 'text', target] of fields) {
    const column = createNativeColumn(db, table, id + '-' + name);
    column.physical.name = name;
    column.physical.type.typeId = 'postgresql:' + type;
    column.logical.name = label;
    column.logical.semanticType = type === 'date' ? '날짜' : type === 'text' ? '문자' : '숫자';
    column.logical.required = true;
    doc.columns.push(column);
    if (name === 'id')
      doc.keys.push({
        id: 'key-' + id,
        tableId: id,
        scope: 'both',
        kind: 'primary',
        name: 'pk_' + id,
        columnIds: [column.id],
      });
    if (target)
      doc.tableRelations.push({
        id: 'rel-' + column.id,
        sourceTableId: id,
        targetTableId: target,
        scope: 'both',
        logical: { name: label, cardinality: 'one-to-many', required: true },
        physical: {
          name: 'fk_' + name,
          sourceColumnIds: [column.id],
          targetColumnIds: [target + '-id'],
          onDelete: 'NO ACTION',
          onUpdate: 'NO ACTION',
        },
      });
  }
}
for (const [id, , , x, y] of tables) doc = addTableReference(doc, id, all, { x, y });
const date = '2026-12-12T01:00:00Z';
export const entry = projectEntry({
  protocolVersion: 2,
  project: {
    id: '00000000-0000-4000-8000-000000000001',
    workspaceId: '00000000-0000-4000-8000-000000000002',
    name: '스토어 주문 관리',
    status: 'active',
    version: 1,
    databaseKind: db.kind,
    databaseProfileId: db.profileId,
    databaseRevision: 1,
    createdAt: date,
    updatedAt: date,
  },
  sequence: 1,
  sourceDocument: doc,
  native: { status: 'available', document: doc, issues: [], migrationIssues: [] },
});
export const sample = entry.document;
export const project = {
  ...entry.snapshot.project,
  preview: {
    tableCount: sample.tables.length,
    relationCount: sample.tableRelations.length,
    tables: sample.tables.slice(0, 2).map((t) => ({
      name: t.physical.name,
      columns: sample.columns
        .filter((c) => c.tableId === t.id)
        .slice(0, 3)
        .map((c) => ({
          name: c.physical.name,
          type: nativeColumnTypeDisplay(c.physical.type, []),
          primaryKey: c.physical.name === 'id',
        })),
    })),
  },
};
