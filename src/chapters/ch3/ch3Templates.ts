import type { FlowEdge, FlowNode } from '../../types/flow';
import type { LabConfigs } from '../../types/state';

export type Ch3Mode = LabConfigs['ch3Mode'];
export type Ch3PresetId = 'invoice_ocr' | 'support_ticket' | 'earnings_memo';
export type Ch3InputChannel = 'text_only' | 'inline_bytes' | 'files_api';

export type SchemaFieldType = 'string' | 'integer' | 'number' | 'boolean' | 'string_array';

export interface SchemaFieldSpec {
  key: string;
  label: string;
  type: SchemaFieldType;
  required: boolean;
  description: string;
  enumValues?: string[];
  unitHint?: string;
}

export interface Ch3Preset {
  id: Ch3PresetId;
  title: string;
  shortLabel: string;
  sourceTag: string;
  recommendedChannel: Ch3InputChannel;
  recommendedFileName: string;
  recommendedMimeType: string;
  schemaClassName: string;
  summary: string;
  dirtyInput: string;
  promptOnlyInstruction: string;
  schemaInstruction: string;
  fields: SchemaFieldSpec[];
  /** Gemini v1beta REST OpenAPI JSON Schema */
  apiResponseSchema: Record<string, unknown>;
  /** Pydantic v2 snippet defining the schema */
  pydanticDefinition: string;
  /** Broken realistic prompt-only output demonstrating real failure modes */
  brokenOutput: string;
  brokenFailureHighlights: string[];
  /** Clean locked output matching the schema 100% */
  lockedOutput: string;
  /** Optional second realistic failure mode shown in schema contrast notes */
  dfPreviewTitle: string;
}

export interface SchemaValidationIssue {
  field: string;
  kind: 'missing' | 'type_mismatch' | 'enum_mismatch' | 'array_item_type' | 'root_type';
  expected: string;
  actual: string;
  message: string;
}

export interface ValidationOutcome {
  status: 'pass' | 'syntax_error' | 'validation_error';
  stageReached: 'parse' | 'schema' | 'dataframe';
  syntaxErrorMessage?: string;
  syntaxDiagnostics: string[];
  parsedObject?: Record<string, unknown>;
  issues: SchemaValidationIssue[];
  extraKeys: string[];
}

export const CH3_PRESETS: Ch3Preset[] = [
  {
    id: 'invoice_ocr',
    title: '雜亂發票 OCR 文字',
    shortLabel: '發票 OCR',
    sourceTag: '掃描收據 / PDF',
    recommendedChannel: 'inline_bytes',
    recommendedFileName: 'invoice_scan.jpg',
    recommendedMimeType: 'image/jpeg',
    schemaClassName: 'InvoiceSummary',
    summary: '模擬 OCR 掃描後夾雜換行、統一編號、千分位逗號與雜訊符號的台灣電子發票明細。',
    dirtyInput: `【掃描文字｜解析度 150dpi】
*** 雲端運算股份有 限公司 ***
統一編: 83492017  日期 2026/10/14 14:22
發票號碼: AB-94827105   (買受人存查聯)
品項明細---
1. Gemini API 呼叫額度 (Flash)   NT$3,200
2. Context Cache 儲存費 (12hr)   NT$800
3. 營業稅 (5%)                    NT$200
合計金額:::  NT$ 4,200 元整  (已含稅 / 信用卡末四碼 4419)
備註：本發票列印模糊，部分字元可能有誤`,
    promptOnlyInstruction:
      '請從以下雜亂的發票 OCR 文字中擷取 vendor（字串）、invoice_no（字串）、total_twd（整數金額）、tax_included（布林）、items（字串陣列），並只輸出 JSON 格式。',
    schemaInstruction:
      '請解析以下雜亂的發票 OCR 文字，嚴格依據提供的 Schema 填入廠商名稱、發票號碼、含稅新台幣整數金額、是否含稅與品項清單。',
    fields: [
      {
        key: 'vendor',
        label: '廠商名稱',
        type: 'string',
        required: true,
        description: '完整公司名稱（移除多餘空白）',
      },
      {
        key: 'invoice_no',
        label: '發票號碼',
        type: 'string',
        required: true,
        description: '例如 AB-94827105',
      },
      {
        key: 'total_twd',
        label: '含稅總金額',
        type: 'integer',
        required: true,
        description: '整數新台幣（不可含 NT$ 或逗號）',
        unitHint: 'TWD',
      },
      {
        key: 'tax_included',
        label: '是否含稅',
        type: 'boolean',
        required: true,
        description: '布林值 true / false',
      },
      {
        key: 'items',
        label: '品項清單',
        type: 'string_array',
        required: true,
        description: '明細品項字串陣列',
      },
    ],
    apiResponseSchema: {
      type: 'OBJECT',
      properties: {
        vendor: { type: 'STRING', description: '完整廠商名稱' },
        invoice_no: { type: 'STRING', description: '電子發票號碼，如 AB-94827105' },
        total_twd: { type: 'INTEGER', description: '含稅總金額（整數新台幣）' },
        tax_included: { type: 'BOOLEAN', description: '金額是否已含營業稅' },
        items: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: '發票上的品項名稱清單',
        },
      },
      required: ['vendor', 'invoice_no', 'total_twd', 'tax_included', 'items'],
      propertyOrdering: ['vendor', 'invoice_no', 'total_twd', 'tax_included', 'items'],
    },
    pydanticDefinition: `class InvoiceSummary(BaseModel):
    vendor: str = Field(description="完整廠商名稱")
    invoice_no: str = Field(description="電子發票號碼，如 AB-94827105")
    total_twd: int = Field(description="含稅總金額（整數新台幣）")
    tax_included: bool = Field(description="金額是否已含營業稅")
    items: list[str] = Field(description="發票上的品項名稱清單")`,
    brokenOutput: `好的，以下為您整理好的發票 JSON 結果：
\`\`\`json
{
  "vendor": "雲端運算股份有限公司",
  "invoice_no": "AB-94827105",
  "total_twd": "4,200",
  "tax_included": "已含稅",
  "items": ["Gemini API 呼叫額度 (Flash)", "Context Cache 儲存費 (12hr)", "營業稅 (5%)"]
}
\`\`\`
備註：total_twd 已保留千分位格式方便財務閱讀，如要匯入資料庫請自行轉為整數。`,
    brokenFailureHighlights: [
      '外層包裹 Markdown ```json 程式碼圍欄',
      '前後夾帶自然語言解釋文字，JSON.parse() 直接拋出 SyntaxError',
      '就算手動剝掉圍欄，total_twd 是字串 "4,200" 而非整數 4200',
      'tax_included 是中文 "已含稅" 而非布林 true',
    ],
    lockedOutput: JSON.stringify(
      {
        vendor: '雲端運算股份有限公司',
        invoice_no: 'AB-94827105',
        total_twd: 4200,
        tax_included: true,
        items: [
          'Gemini API 呼叫額度 (Flash)',
          'Context Cache 儲存費 (12hr)',
          '營業稅 (5%)',
        ],
      },
      null,
      2
    ),
    dfPreviewTitle: 'df_invoices（可直接寫入 BigQuery / SQL）',
  },
  {
    id: 'support_ticket',
    title: '客服客訴工單',
    shortLabel: '客服工單',
    sourceTag: 'Webhook / Email',
    recommendedChannel: 'text_only',
    recommendedFileName: 'ticket_attachment.png',
    recommendedMimeType: 'image/png',
    schemaClassName: 'SupportTicketTriage',
    summary: '夾雜情緒化描述、錯誤碼、訂單編號與重複追問的真實客訴文字，需分流給工程或帳務團隊。',
    dirtyInput: `主旨: 急!! 扣款兩次而且登入一直轉圈圈!!!
寄件者: lin.dev@example.tw  時間: 2026-10-15 09:04
內容:
哈囉客服，我昨天晚上升級 Pro 方案（訂單 ORD-88412），信用卡簡訊跳兩筆 NT$690，
然後今天早上一按「匯出報表」就噴 502 Bad Gateway，重新整理還是卡住。
拜託今天中午以前幫我退掉重複扣款並修好報表，不然我團隊簡報要開天窗了！
---
Forwarded message: 上週也有反應過一次 PDF 上傳失敗 (ticket #old-912)`,
    promptOnlyInstruction:
      '請把這封客訴信分類並只回傳 JSON，欄位包含：order_id（字串）、category（billing/bug/account）、severity（low/medium/high/critical）、refund_required（布林）、duplicate_charge_twd（整數金額）、action_items（字串陣列）。',
    schemaInstruction:
      '請分析這封客服客訴工單，判斷分類、嚴重等級、是否需退款、一句話摘要與待辦清單，嚴格符合指定 Schema。',
    fields: [
      {
        key: 'order_id',
        label: '關聯訂單編號',
        type: 'string',
        required: true,
        description: '如 ORD-88412',
      },
      {
        key: 'category',
        label: '問題分類',
        type: 'string',
        required: true,
        description: '僅限 billing / bug / account',
        enumValues: ['billing', 'bug', 'account'],
      },
      {
        key: 'severity',
        label: '嚴重等級',
        type: 'string',
        required: true,
        description: '僅限 low / medium / high / critical',
        enumValues: ['low', 'medium', 'high', 'critical'],
      },
      {
        key: 'refund_required',
        label: '是否需退款',
        type: 'boolean',
        required: true,
        description: '布林值 true / false',
      },
      {
        key: 'duplicate_charge_twd',
        label: '重複扣款金額',
        type: 'integer',
        required: true,
        description: '新台幣整數（無則填 0）',
        unitHint: 'TWD',
      },
      {
        key: 'action_items',
        label: '建議處理步驟',
        type: 'string_array',
        required: true,
        description: '工程與客服待辦清單',
      },
    ],
    apiResponseSchema: {
      type: 'OBJECT',
      properties: {
        order_id: { type: 'STRING', description: '訂單編號，例如 ORD-88412' },
        category: {
          type: 'STRING',
          enum: ['billing', 'bug', 'account'],
          description: '工單主要分類',
        },
        severity: {
          type: 'STRING',
          enum: ['low', 'medium', 'high', 'critical'],
          description: '嚴重等級',
        },
        refund_required: { type: 'BOOLEAN', description: '是否涉及退款作業' },
        duplicate_charge_twd: {
          type: 'INTEGER',
          description: '疑似重複扣款金額（新台幣整數，無則為 0）',
        },
        action_items: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: '待處理動作陣列',
        },
      },
      required: [
        'order_id',
        'category',
        'severity',
        'refund_required',
        'duplicate_charge_twd',
        'action_items',
      ],
      propertyOrdering: [
        'order_id',
        'category',
        'severity',
        'refund_required',
        'duplicate_charge_twd',
        'action_items',
      ],
    },
    pydanticDefinition: `class SupportTicketTriage(BaseModel):
    order_id: str = Field(description="訂單編號，例如 ORD-88412")
    category: Literal["billing", "bug", "account"] = Field(description="工單主要分類")
    severity: Literal["low", "medium", "high", "critical"] = Field(description="嚴重等級")
    refund_required: bool = Field(description="是否涉及退款作業")
    duplicate_charge_twd: int = Field(description="疑似重複扣款金額（整數新台幣）")
    action_items: list[str] = Field(description="待處理動作陣列")`,
    // Intentionally valid JSON so learners experience Stage 2 ValidationError (not just SyntaxError!)
    brokenOutput: `{
  "order_id": "ORD-88412",
  "category": "billing_and_bug",
  "severity": "URGENT",
  "refund_required": "yes",
  "action_items": "1. 核對重複扣款並退款 2. 排查 502 Bad Gateway"
}`,
    brokenFailureHighlights: [
      '這次 JSON.parse() 會通過，這正是正式環境最陰險的靜默故障！',
      'category 回傳自創枚舉 "billing_and_bug"，不在允許清單內',
      'severity 回傳 "URGENT" 而非規定的 high / critical',
      '缺少必填欄位 duplicate_charge_twd，且 refund_required 與 action_items 型別錯誤',
    ],
    lockedOutput: JSON.stringify(
      {
        order_id: 'ORD-88412',
        category: 'billing',
        severity: 'high',
        refund_required: true,
        duplicate_charge_twd: 690,
        action_items: [
          '核對訂單 ORD-88412 信用卡授權紀錄並啟動 NT$690 退款',
          '排查匯出報表端點 502 Bad Gateway 錯誤日誌',
          '確認先前 PDF 上傳失敗工單 (#old-912) 是否關聯同一權限問題',
        ],
      },
      null,
      2
    ),
    dfPreviewTitle: 'df_tickets（可直接串接 Zendesk / Jira 路由規則）',
  },
  {
    id: 'earnings_memo',
    title: '財報會議摘錄',
    shortLabel: '財報摘錄',
    sourceTag: '多頁 PDF / 逐字稿',
    recommendedChannel: 'files_api',
    recommendedFileName: 'q3_earnings_report.pdf',
    recommendedMimeType: 'application/pdf',
    schemaClassName: 'EarningsDigest',
    summary: '摘自長篇法說會逐字稿與 PDF 附註，包含億元營收、毛利率百分比、YoY 成長率與風險提示。',
    dirtyInput: `[法說會逐字稿節錄 - 2026 Q3]
CFO：本季合併營收約 184.5 億元，較去年同期成長 21.4%，季增則是持平微增。
毛利率受惠高階 AI 伺服器占比拉升，來到 46.8%（上季為 43.2%）。
不過 Q4 仍須留意匯率波動（USD/TWD 若升破 30.5 影響毛利約 0.6 個百分點）
以及東南亞新廠良率爬坡時程。全年資本支出維持 120 億元不變。`,
    promptOnlyInstruction:
      '請整理這段法說會摘錄為 JSON，欄位包含 quarter、revenue_billion_twd（數字）、gross_margin_pct（數字）、yoy_growth_pct（數字）、capex_billion_twd（數字）、key_risks（字串陣列），不要有多餘文字。',
    schemaInstruction:
      '請從法說會摘錄中擷取季度、營收（億元）、毛利率（%）、YoY 成長率（%）、資本支出（億元）與關鍵風險項目，嚴格遵守 Schema 型別。',
    fields: [
      {
        key: 'quarter',
        label: '財報季度',
        type: 'string',
        required: true,
        description: '例如 2026 Q3',
      },
      {
        key: 'revenue_billion_twd',
        label: '合併營收（億）',
        type: 'number',
        required: true,
        description: '浮點數，單位為億元',
        unitHint: '億 TWD',
      },
      {
        key: 'gross_margin_pct',
        label: '毛利率（%）',
        type: 'number',
        required: true,
        description: '純數字百分比，如 46.8',
        unitHint: '%',
      },
      {
        key: 'yoy_growth_pct',
        label: 'YoY 年增率（%）',
        type: 'number',
        required: true,
        description: '純數字百分比，如 21.4',
        unitHint: '%',
      },
      {
        key: 'capex_billion_twd',
        label: '資本支出（億）',
        type: 'number',
        required: true,
        description: '純數字億元，如 120',
        unitHint: '億 TWD',
      },
      {
        key: 'key_risks',
        label: '關鍵風險提示',
        type: 'string_array',
        required: true,
        description: '條列風險字串陣列',
      },
    ],
    apiResponseSchema: {
      type: 'OBJECT',
      properties: {
        quarter: { type: 'STRING', description: '財報季度，例如 2026 Q3' },
        revenue_billion_twd: { type: 'NUMBER', description: '合併營收（億元新台幣）' },
        gross_margin_pct: { type: 'NUMBER', description: '毛利率百分比數值（不含 % 符號）' },
        yoy_growth_pct: { type: 'NUMBER', description: '年增率百分比數值（不含 % 符號）' },
        capex_billion_twd: { type: 'NUMBER', description: '全年資本支出（億元新台幣）' },
        key_risks: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: '關鍵風險項目清單',
        },
      },
      required: [
        'quarter',
        'revenue_billion_twd',
        'gross_margin_pct',
        'yoy_growth_pct',
        'capex_billion_twd',
        'key_risks',
      ],
      propertyOrdering: [
        'quarter',
        'revenue_billion_twd',
        'gross_margin_pct',
        'yoy_growth_pct',
        'capex_billion_twd',
        'key_risks',
      ],
    },
    pydanticDefinition: `class EarningsDigest(BaseModel):
    quarter: str = Field(description="財報季度，例如 2026 Q3")
    revenue_billion_twd: float = Field(description="合併營收（億元新台幣）")
    gross_margin_pct: float = Field(description="毛利率百分比數值（不含 % 符號）")
    yoy_growth_pct: float = Field(description="年增率百分比數值（不含 % 符號）")
    capex_billion_twd: float = Field(description="全年資本支出（億元新台幣）")
    key_risks: list[str] = Field(description="關鍵風險項目清單")`,
    brokenOutput: `\`\`\`json
{
  "quarter": "2026 Q3",
  "revenue_billion_twd": 184.5,
  "gross_margin_pct": "46.8%",
  "yoy_growth_pct": "+21.4%",
  "capex_billion_twd": 120,
  "key_risks": [
    "匯率波動（USD/TWD 升破 30.5 影響毛利約 0.6%）",
    "東南亞新廠良率爬坡時程",
  ]
}
\`\`\``,
    brokenFailureHighlights: [
      '包含 Markdown ```json 圍欄',
      'key_risks 陣列最後一項出現尾隨逗號 (trailing comma)，標準 JSON 解析器直接崩潰',
      '百分比被輸出成字串 "46.8%" 與 "+21.4%"，無法直接送入 Pandas 運算',
    ],
    lockedOutput: JSON.stringify(
      {
        quarter: '2026 Q3',
        revenue_billion_twd: 184.5,
        gross_margin_pct: 46.8,
        yoy_growth_pct: 21.4,
        capex_billion_twd: 120,
        key_risks: [
          'USD/TWD 匯率升破 30.5 可能影響毛利率約 0.6 個百分點',
          '東南亞新廠良率爬坡時程變數',
        ],
      },
      null,
      2
    ),
    dfPreviewTitle: 'df_earnings（可直接計算 QoQ / YoY 與視覺化）',
  },
];

export const CH3_MULTIMODAL_NODES: FlowNode[] = [
  {
    id: 'source',
    label: '多模態原始檔案',
    sublabel: 'JPG / PNG / PDF / 音訊 / 影片',
    x: 20,
    y: 96,
    width: 170,
    height: 66,
    tone: 'default',
  },
  {
    id: 'inline',
    label: 'Part.from_bytes',
    sublabel: 'Inline Base64 (< 20 MB)',
    x: 245,
    y: 34,
    width: 175,
    height: 64,
    tone: 'info',
  },
  {
    id: 'files_api',
    label: 'client.files.upload',
    sublabel: 'Files API (≤ 2 GB / 48h)',
    x: 245,
    y: 158,
    width: 175,
    height: 64,
    tone: 'thinking',
  },
  {
    id: 'tokenize',
    label: 'Multimodal Tokenize',
    sublabel: '視覺 / 音訊 / 頁面切片',
    x: 478,
    y: 96,
    width: 180,
    height: 66,
    tone: 'warning',
  },
  {
    id: 'dataframe',
    label: 'Structured DataFrame',
    sublabel: 'response.parsed → Pandas',
    x: 710,
    y: 96,
    width: 180,
    height: 66,
    tone: 'accent',
  },
];

export const CH3_MULTIMODAL_EDGES: FlowEdge[] = [
  { id: 'e-src-inline', from: 'source', to: 'inline', label: '< 20MB' },
  { id: 'e-src-files', from: 'source', to: 'files_api', label: '大型 / 重用' },
  { id: 'e-inline-tok', from: 'inline', to: 'tokenize', label: '單次夾帶' },
  { id: 'e-files-tok', from: 'files_api', to: 'tokenize', label: 'File URI' },
  { id: 'e-tok-df', from: 'tokenize', to: 'dataframe', label: 'Schema' },
];

export interface MultimodalComparisonRow {
  dimension: string;
  inlineLabel: string;
  filesApiLabel: string;
}

export const CH3_MULTIMODAL_TABLE: MultimodalComparisonRow[] = [
  {
    dimension: 'SDK 寫法',
    inlineLabel: 'types.Part.from_bytes(data=..., mime_type=...)',
    filesApiLabel: 'uploaded = client.files.upload(file="report.pdf")',
  },
  {
    dimension: '建議檔案上限',
    inlineLabel: '整筆請求 < 20 MB（圖片、短音檔、小型截圖）',
    filesApiLabel: '單檔最高 2 GB（多頁 PDF、長錄音、高畫質影片）',
  },
  {
    dimension: '重複查詢成本',
    inlineLabel: '每次請求都須重傳 Base64，頻寬與序列化耗時高',
    filesApiLabel: '雲端保留 48 小時，同一 File URI 可跨多輪重複提問',
  },
  {
    dimension: '前處理與狀態',
    inlineLabel: '免等待，適合低延遲 Webhook / 即時收據辨識',
    filesApiLabel: '大型影片上傳後需確認狀態轉為 ACTIVE 再呼叫',
  },
  {
    dimension: '搭配 Schema 建議',
    inlineLabel: '單張發票圖片 → InvoiceSummary',
    filesApiLabel: '整份財報 PDF → EarningsDigest 批次轉 DataFrame',
  },
];

function diagnoseSyntaxError(raw: string): string[] {
  const trimmed = raw.trim();
  const hints: string[] = [];

  if (!trimmed) {
    hints.push('輸出為空字串，無法進行 JSON 解析');
    return hints;
  }
  if (/```(?:json)?/i.test(trimmed)) {
    hints.push('偵測到 Markdown 程式碼圍欄（```json ... ```），JSON.parse() 無法識別');
  }
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    hints.push('開頭夾帶自然語言開場白或說明文字，非合法 JSON 起始字元');
  }
  if (trimmed.startsWith('{') && !trimmed.endsWith('}')) {
    hints.push('結尾疑似遭截斷或夾帶尾端贅字（非以 } 結尾）');
  }
  if (/,\s*[}\]]/.test(trimmed)) {
    hints.push('偵測到尾隨逗號（trailing comma，例如最後一項多出逗號），不符合嚴格 JSON 規範');
  }
  if (/'[^']+'\s*:/.test(trimmed)) {
    hints.push('偵測到單引號鍵名；JSON 標準強制使用雙引號 "');
  }
  if (hints.length === 0) {
    hints.push('語法結構不符合 RFC 8259 標準，請檢查引號跳脫或括號成對');
  }
  return hints;
}

function describeActualValue(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return `array (${value.length} items)`;
  return `${typeof value} (${JSON.stringify(value)})`;
}

/**
 * Runs REAL browser JSON.parse() followed by strict field-type & enum validation
 * matching the preset's Pydantic schema.
 */
export function validateAgainstPresetSchema(
  rawOutput: string,
  preset: Ch3Preset
): ValidationOutcome {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawOutput);
  } catch (err) {
    return {
      status: 'syntax_error',
      stageReached: 'parse',
      syntaxErrorMessage:
        err instanceof Error ? err.message : '無法解析為合法 JSON',
      syntaxDiagnostics: diagnoseSyntaxError(rawOutput),
      issues: [],
      extraKeys: [],
    };
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      status: 'validation_error',
      stageReached: 'schema',
      syntaxDiagnostics: [],
      issues: [
        {
          field: '$root',
          kind: 'root_type',
          expected: 'object (dict)',
          actual: describeActualValue(parsed),
          message: `根節點必須是 JSON 物件（${preset.schemaClassName}），實際取得 ${Array.isArray(parsed) ? 'Array' : typeof parsed}。`,
        },
      ],
      extraKeys: [],
    };
  }

  const record = parsed as Record<string, unknown>;
  const issues: SchemaValidationIssue[] = [];
  const allowedKeys = new Set(preset.fields.map((f) => f.key));
  const extraKeys = Object.keys(record).filter((k) => !allowedKeys.has(k));

  for (const field of preset.fields) {
    const hasKey = Object.prototype.hasOwnProperty.call(record, field.key);
    const val = record[field.key];

    if (!hasKey || val === undefined || val === null) {
      if (field.required) {
        issues.push({
          field: field.key,
          kind: 'missing',
          expected: field.type,
          actual: hasKey ? String(val) : 'undefined',
          message: `缺少必填欄位「${field.key}」（預期型別：${field.type}）。`,
        });
      }
      continue;
    }

    switch (field.type) {
      case 'string': {
        if (typeof val !== 'string') {
          issues.push({
            field: field.key,
            kind: 'type_mismatch',
            expected: 'string',
            actual: describeActualValue(val),
            message: `欄位「${field.key}」預期為 string，實際收到 ${describeActualValue(val)}。`,
          });
        } else if (field.enumValues && !field.enumValues.includes(val)) {
          issues.push({
            field: field.key,
            kind: 'enum_mismatch',
            expected: field.enumValues.join(' | '),
            actual: JSON.stringify(val),
            message: `欄位「${field.key}」值 ${JSON.stringify(val)} 不在允許枚舉 [${field.enumValues.join(', ')}] 內。`,
          });
        }
        break;
      }
      case 'integer': {
        if (typeof val !== 'number' || !Number.isInteger(val)) {
          issues.push({
            field: field.key,
            kind: 'type_mismatch',
            expected: 'integer',
            actual: describeActualValue(val),
            message: `欄位「${field.key}」預期為整數 int，實際收到 ${describeActualValue(val)}。`,
          });
        }
        break;
      }
      case 'number': {
        if (typeof val !== 'number' || !Number.isFinite(val)) {
          issues.push({
            field: field.key,
            kind: 'type_mismatch',
            expected: 'number (float)',
            actual: describeActualValue(val),
            message: `欄位「${field.key}」預期為數值 float，實際收到 ${describeActualValue(val)}。`,
          });
        }
        break;
      }
      case 'boolean': {
        if (typeof val !== 'boolean') {
          issues.push({
            field: field.key,
            kind: 'type_mismatch',
            expected: 'boolean',
            actual: describeActualValue(val),
            message: `欄位「${field.key}」預期為布林 true/false，實際收到 ${describeActualValue(val)}。`,
          });
        }
        break;
      }
      case 'string_array': {
        if (!Array.isArray(val)) {
          issues.push({
            field: field.key,
            kind: 'type_mismatch',
            expected: 'list[str]',
            actual: describeActualValue(val),
            message: `欄位「${field.key}」預期為字串陣列 list[str]，實際收到 ${describeActualValue(val)}。`,
          });
        } else {
          const badIdx = val.findIndex((item) => typeof item !== 'string');
          if (badIdx !== -1) {
            issues.push({
              field: `${field.key}[${badIdx}]`,
              kind: 'array_item_type',
              expected: 'string',
              actual: describeActualValue(val[badIdx]),
              message: `陣列「${field.key}」索引 ${badIdx} 元素預期為 string，實際收到 ${describeActualValue(val[badIdx])}。`,
            });
          }
        }
        break;
      }
    }
  }

  if (issues.length > 0) {
    return {
      status: 'validation_error',
      stageReached: 'schema',
      syntaxDiagnostics: [],
      parsedObject: record,
      issues,
      extraKeys,
    };
  }

  return {
    status: 'pass',
    stageReached: 'dataframe',
    syntaxDiagnostics: [],
    parsedObject: record,
    issues: [],
    extraKeys,
  };
}

export function buildCh3PythonSnippet(params: {
  preset: Ch3Preset;
  mode: Ch3Mode;
  channel: Ch3InputChannel;
  modelId: string;
}): string {
  const { preset, mode, channel, modelId } = params;
  const escapedText = preset.dirtyInput.replace(/"""/g, '\\"\\"\\"');

  const headerLines = [
    'import json',
    'import pandas as pd',
    'from google import genai',
    'from google.genai import types',
    ...(mode === 'pydantic_schema' ? ['from pydantic import BaseModel, Field'] : []),
    ...(mode === 'pydantic_schema' && preset.id === 'support_ticket'
      ? ['from typing import Literal']
      : []),
    '',
    'client = genai.Client()',
  ];

  const schemaLines =
    mode === 'pydantic_schema' ? ['', preset.pydanticDefinition, ''] : [''];

  let contentsBlock = '';
  if (channel === 'inline_bytes') {
    contentsBlock = `# < 20 MB 圖片或短音檔：直接以 Part.from_bytes 內嵌傳送
with open("${preset.recommendedFileName}", "rb") as f:
    raw_bytes = f.read()

file_part = types.Part.from_bytes(
    data=raw_bytes,
    mime_type="${preset.recommendedMimeType}",
)

prompt = "${mode === 'pydantic_schema' ? preset.schemaInstruction : preset.promptOnlyInstruction}"
contents = [file_part, prompt]`;
  } else if (channel === 'files_api') {
    contentsBlock = `# 大型 PDF、長音訊或影片（上限 2 GB）：使用 Files API 上傳並在 48h 內重複引用
uploaded_file = client.files.upload(file="${preset.recommendedFileName}")
print("File URI:", uploaded_file.uri, "State:", uploaded_file.state)

prompt = "${mode === 'pydantic_schema' ? preset.schemaInstruction : preset.promptOnlyInstruction}"
contents = [uploaded_file, prompt]`;
  } else {
    contentsBlock = `raw_text = """${escapedText}"""
prompt = "${mode === 'pydantic_schema' ? preset.schemaInstruction : preset.promptOnlyInstruction}"
contents = [prompt, raw_text]`;
  }

  const callBlock =
    mode === 'pydantic_schema'
      ? `response = client.models.generate_content(
    model="${modelId}",
    contents=contents,
    config=types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=${preset.schemaClassName},
        temperature=0.0,
    ),
)

# 直接取得已驗證的 Pydantic 實例（型別安全，免寫 regex 剝圍欄）
parsed: ${preset.schemaClassName} = response.parsed
print("Parsed object:", parsed)

# 一行轉為乾淨的 Pandas DataFrame
df = pd.DataFrame([parsed.model_dump()])
print(df)`
      : `response = client.models.generate_content(
    model="${modelId}",
    contents=contents,
    config=types.GenerateContentConfig(
        temperature=0.2,
    ),
)

# 危險寫法：只靠 Prompt 要求 JSON，正式環境極易觸發 JSONDecodeError 或欄位型別飄移
print(response.text)
data = json.loads(response.text)  # 高機率拋出 json.decoder.JSONDecodeError！
df = pd.DataFrame([data])`;

  return [...headerLines, ...schemaLines, contentsBlock, '', callBlock].join('\n');
}
