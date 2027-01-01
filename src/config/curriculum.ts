export type ChapterId = 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6';
export type RouteId = 'overview' | ChapterId;

export interface CurriculumUnit {
  id: string;
  anchor: string;
  title: string;
  summary: string;
}

export interface ChapterMeta {
  id: ChapterId;
  number: string;
  shortTitle: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  supportsLiveMode: boolean;
  notebookFile?: string;
  learningGoals: string[];
  units: CurriculumUnit[];
  previewSnippetTitle: string;
  previewSnippet: string;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'ch1',
    number: 'CH 01',
    shortTitle: '生態系分工與連動',
    title: 'Gemini 生態系分工與連動',
    summary: '釐清六大官方工具的定位矩陣、適用邊界與常見踩雷選法，建立端到端接力工作流。',
    estimatedMinutes: 15,
    supportsLiveMode: false,
    learningGoals: [
      '區分 App/Gems、Deep Research、NotebookLM、AI Studio、API+Colab、CLI/Antigravity 邊界',
      '依資料規模與自動化需求挑選最佳工具接力路線',
      '完成 Deep Research → NotebookLM → AI Studio 實戰串接清單',
    ],
    units: [
      { id: 'matrix', anchor: 'ch1-matrix', title: '六大工具定位矩陣與避坑點', summary: '輸入上限、資料隱私、可自動化程度與典型誤用對照。' },
      { id: 'decision-lab', anchor: 'ch1-decision-lab', title: '互動實驗：生態系決策樹', summary: '點選 6+ 真實工程情境，高亮最佳接力路線與踩雷路徑。' },
      { id: 'workflow-card', anchor: 'ch1-workflow-card', title: '雲端接力引導卡', summary: '步驟式演練 Deep Research → NotebookLM → AI Studio 工作流。' },
    ],
    previewSnippetTitle: 'ch1_ecosystem_check.py',
    previewSnippet: `from google import genai

# 僅在需要自動化、批次處理或整合進系統時切入 Gemini API
client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="列出 Deep Research、NotebookLM 與 AI Studio 各自最適合的一句話定位。",
)
print(response.text)`,
  },
  {
    id: 'ch2',
    number: 'CH 02',
    shortTitle: '模型參數與思考機制',
    title: '模型參數與思考機制（Thinking & Sampling）',
    summary: '掌握 system_instruction、temperature、top_p、max_output_tokens 與 thinking_budget / thinking_level 的因果關係。',
    estimatedMinutes: 20,
    supportsLiveMode: true,
    learningGoals: [
      '理解 temperature 與 top_p 如何共同影響機率分佈與幻覺風險',
      '掌握 ThinkingConfig(thinking_budget=..., include_thoughts=True) 與 Gemini 3.x thinking_level 對照',
      '量化思考 Token 對延遲與輸出成本的影響',
    ],
    units: [
      { id: 'sampling', anchor: 'ch2-sampling', title: '取樣參數與系統指令交互作用', summary: '拆解 temperature、top_p、max_output_tokens 與 system_instruction。' },
      { id: 'thinking', anchor: 'ch2-thinking', title: 'ThinkingConfig 思考預算機制', summary: '思考 Token 如何計費、分離 thought summary 與多輪 signature。' },
      { id: 'detective-lab', anchor: 'ch2-detective-lab', title: '互動實驗：AI 偵探審訊室', summary: '調整滑桿或啟動 Break-it Toggle，觀察證詞嚴謹度與 Thought 變化。' },
    ],
    previewSnippetTitle: 'ch2_thinking_config.py',
    previewSnippet: `from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="嫌犯說案發時他在搭末班高鐵，但票根時間與監視器差 18 分鐘，請推理破綻。",
    config=types.GenerateContentConfig(
        system_instruction="你是冷靜嚴謹的刑事偵探，僅根據證據條列推理，禁止臆測。",
        temperature=0.2,
        top_p=0.9,
        max_output_tokens=1024,
        thinking_config=types.ThinkingConfig(
            thinking_budget=1024,
            include_thoughts=True,
        ),
        # Gemini 3.x 對照：改用 thinking_level="HIGH"
    ),
)

for part in response.candidates[0].content.parts:
    if getattr(part, "thought", False):
        print("[THOUGHT]\\n", part.text)
    elif part.text:
        print("[ANSWER]\\n", part.text)`,
  },
  {
    id: 'ch3',
    number: 'CH 03',
    shortTitle: '結構化輸出與多模態',
    title: '結構化輸出與多模態解析',
    summary: '使用 Pydantic response_schema 徹底消除 JSON 解析崩潰，並處理圖片、PDF 與大型多媒體輸入。',
    estimatedMinutes: 25,
    supportsLiveMode: true,
    notebookFile: 'ch3_structured_multimodal.ipynb',
    learningGoals: [
      '用 Pydantic BaseModel 鎖定 response_schema 並直接存取 response.parsed',
      '區分 inline bytes (Part.from_bytes) 與 Files API (client.files.upload)',
      '在 Colab 將發票/財報 PDF 解析為乾淨的 Pandas DataFrame',
    ],
    units: [
      { id: 'schema', anchor: 'ch3-schema', title: 'Pydantic Schema 強制輸出', summary: '為何純文字 Prompt 要求 JSON 總會在正式環境炸裂。' },
      { id: 'multimodal', anchor: 'ch3-multimodal', title: '圖片與 PDF 多模態輸入管道', summary: 'inline Part.from_bytes 與 client.files.upload 的選用基準。' },
      { id: 'break-lab', anchor: 'ch3-break-lab', title: '互動實驗：Schema 破壞對比實驗室', summary: '切換純文字 Prompt vs. Schema 鎖定，實跑 JSON.parse() 觀察崩潰差異。' },
    ],
    previewSnippetTitle: 'ch3_structured_schema.py',
    previewSnippet: `from pydantic import BaseModel, Field
from google import genai
from google.genai import types

class InvoiceSummary(BaseModel):
    vendor: str = Field(description="廠商名稱")
    total_twd: int = Field(description="含稅總金額（整數新台幣）")
    items: list[str] = Field(description="品項清單")

client = genai.Client()
# 大型 PDF 請先透過 client.files.upload(file="invoice.pdf") 上傳
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="擷取以下明細：雲端運算股份有限公司，總計 NT$4,200，項目：API 用量、快取儲存",
    config=types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=InvoiceSummary,
    ),
)

parsed: InvoiceSummary = response.parsed
print(parsed.vendor, parsed.total_twd)`,
  },
  {
    id: 'ch4',
    number: 'CH 04',
    shortTitle: '工具調用與原生擴充',
    title: '工具調用與原生能力擴充',
    summary: '深入追蹤 Function Calling 雙向迴圈、原生 Google Search Grounding 聯網查證與 Code Execution 沙盒運算。',
    estimatedMinutes: 25,
    supportsLiveMode: true,
    notebookFile: 'ch4_tools_and_grounding.ipynb',
    learningGoals: [
      '掌握 Function Calling 的請求、執行、Part.from_function_response 回傳與 thought_signature 保留',
      '活用原生 GoogleSearch 與 CodeExecution 工具避免自行造輪子',
      '解讀 grounding_metadata 來源引用與可驗證性',
    ],
    units: [
      { id: 'function-calling', anchor: 'ch4-function-calling', title: 'Function Calling 完整生命週期', summary: '解析 function_calls 與原樣回傳 model content 的關鍵細節。' },
      { id: 'native-tools', anchor: 'ch4-native-tools', title: 'Google Search Grounding 與 Code Execution', summary: '原生工具宣告語法、計費與複合查詢設計模式。' },
      { id: 'trace-lab', anchor: 'ch4-trace-lab', title: '互動實驗：節點追蹤動畫沙盒', summary: '單步／慢動作播放 6 節點 JSON 封包流向（支援 Live Mode 查證）。' },
    ],
    previewSnippetTitle: 'ch4_tools_grounding.py',
    previewSnippet: `from google import genai
from google.genai import types

client = genai.Client()

def get_usd_twd_rate() -> dict:
    """查詢目前 USD 兌 TWD 模擬匯率。"""
    return {"pair": "USD/TWD", "rate": 31.85}

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="查詢 USD/TWD 匯率並用程式計算 1,000 USD 每年 6% 複利 5 年後折合新台幣。",
    config=types.GenerateContentConfig(
        tools=[
            types.Tool(google_search=types.GoogleSearch()),
            types.Tool(code_execution=types.CodeExecution()),
        ]
    ),
)
print(response.text)`,
  },
  {
    id: 'ch5',
    number: 'CH 05',
    shortTitle: '長文本記憶與成本',
    title: '長文本記憶與成本最佳化',
    summary: '量化 Context Window、Implicit / Explicit Context Caching 與 Batch API 的計費差異，避開「開快取反而更貴」的陷阱。',
    estimatedMinutes: 20,
    supportsLiveMode: false,
    notebookFile: 'ch5_caching_and_tokens.ipynb',
    learningGoals: [
      '用 client.models.count_tokens 精準預估前綴大小與是否跨越快取門檻',
      '比較 Implicit Caching（免費自動）與 Explicit Caching（TTL 儲存費）適用時機',
      '搭配 Batch API 享 50% 非同步折扣降低離線工作月費',
    ],
    units: [
      { id: 'caching', anchor: 'ch5-caching', title: 'Implicit vs. Explicit Context Caching', summary: '最低 Token 門檻（2,048 / 4,096）與每小時儲存費陷阱。' },
      { id: 'batch', anchor: 'ch5-batch', title: 'Batch API 與計費結構', summary: '50% 折扣條件、24h SLA 與 JSONL cachedContent 搭配方式。' },
      { id: 'cost-lab', anchor: 'ch5-cost-lab', title: '互動實驗：Token 成本與臨界點模擬器', summary: '即時圖表比較四種方案月費，標示顯式快取損益平衡點。' },
    ],
    previewSnippetTitle: 'ch5_explicit_cache.py',
    previewSnippet: `from google import genai
from google.genai import types

client = genai.Client()
large_doc = "長篇技術手冊內容..." * 600  # 須超過模型最低門檻（2.5 系列為 2,048 tokens）

token_info = client.models.count_tokens(
    model="gemini-2.5-flash",
    contents=[large_doc],
)
print("Prefix tokens:", token_info.total_tokens)

cache = client.caches.create(
    model="gemini-2.5-flash",
    config=types.CreateCachedContentConfig(
        display_name="handbook_cache",
        system_instruction="嚴格依據手冊條文回答問題。",
        contents=[large_doc],
        ttl="3600s",
    ),
)

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="整理第三章的安全檢核清單。",
    config=types.GenerateContentConfig(cached_content=cache.name),
)
print(response.text)`,
  },
  {
    id: 'ch6',
    number: 'CH 06',
    shortTitle: 'Agent、MCP 與 Skills',
    title: 'Agent 架構、MCP 協定與 Skills 規範',
    summary: '設計安全可控的多代理分工、遵循最小權限原則的 MCP 工具接入，與符合 Progressive Disclosure 的 SKILL.md 藍圖。',
    estimatedMinutes: 25,
    supportsLiveMode: false,
    learningGoals: [
      '判斷何時用單一模型工作流即可、何時才需要 Planner / Executor / Reviewer 多代理',
      '評估 MCP 工具讀寫與 Shell 權限邊界，避免過度授權',
      '撰寫符合漸進式揭露原則的標準 SKILL.md 範本',
    ],
    units: [
      { id: 'multi-agent', anchor: 'ch6-multi-agent', title: '單一工作流 vs. 多代理分工', summary: 'Planner、Executor、Reviewer 交接契約與終止條件設計。' },
      { id: 'mcp-skills', anchor: 'ch6-mcp-skills', title: 'MCP 安全協定與 SKILL.md 漸進揭露', summary: '把肥大系統提示拆解為按需載入的結構化技能包。' },
      { id: 'blueprint-lab', anchor: 'ch6-blueprint-lab', title: '互動實驗：Agent / Skill 藍圖沙盒', summary: '組裝角色卡與 MCP 工具卡，模擬死迴圈／過權檢測並匯出 SKILL.md。' },
    ],
    previewSnippetTitle: 'SKILL.md（結構範本）',
    previewSnippet: `---
name: api-contract-reviewer
description: 檢查後端 API 變更是否破壞前後端型別契約；僅於 PR 或 schema 修改時觸發。
---
# API Contract Reviewer

1. **觸發時機**：偵測到 OpenAPI / Pydantic Schema / TypeScript DTO 變更。
2. **讀取範圍（最小權限）**：僅存取 diff 與對應 schema 檔，禁止執行部署指令。
3. **驗證輸出**：回傳 Breaking Change 清單、影響端點與修復建議。
4. **終止條件**：Reviewer 標記 PASS 或重試達 2 次即交還人類審查。`,
  },
];

export const CHAPTER_MAP: Record<ChapterId, ChapterMeta> = CHAPTERS.reduce(
  (acc, ch) => {
    acc[ch.id] = ch;
    return acc;
  },
  {} as Record<ChapterId, ChapterMeta>
);

export function isChapterId(value: string): value is ChapterId {
  return value in CHAPTER_MAP;
}
