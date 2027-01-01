import type { FlowEdge, FlowNode } from '../../types/flow';

export type ToolCategory = 'all' | 'research' | 'prototype' | 'automation';

export type EcosystemToolId =
  | 'gemini-app'
  | 'deep-research'
  | 'notebooklm'
  | 'ai-studio'
  | 'gemini-api'
  | 'gemini-cli';

export interface ToolCategoryOption {
  id: ToolCategory;
  label: string;
  description: string;
}

export interface EcosystemTool {
  id: EcosystemToolId;
  name: string;
  subtitle: string;
  category: Exclude<ToolCategory, 'all'>;
  categoryLabel: string;
  positioning: string;
  contextBoundary: string;
  automationLabel: string;
  automationScore: 1 | 2 | 3 | 4 | 5;
  privacyAndQuota: string;
  pitfalls: string;
}

export interface ScenarioRelayStep {
  toolId: EcosystemToolId;
  stepTitle: string;
  detail: string;
  output: string;
}

export interface DecisionScenario {
  id: string;
  title: string;
  shortTag: string;
  problemSummary: string;
  constraints: string[];
  iconKey: 'pdf' | 'news' | 'refactor' | 'prototype' | 'research' | 'sop' | 'video';
  optimalPathIds: EcosystemToolId[];
  activeNodeIds: EcosystemToolId[];
  successNodeIds: EcosystemToolId[];
  activeEdges: FlowEdge[];
  pitfallNodeId: EcosystemToolId;
  pitfallEdges: FlowEdge[];
  optimalSummary: string;
  relaySteps: ScenarioRelayStep[];
  optimalImpact: string;
  pitfallTitle: string;
  pitfallReason: string;
  pitfallSymptoms: string[];
  pitfallTakeaway: string;
}

export const TOOL_CATEGORIES: ToolCategoryOption[] = [
  { id: 'all', label: '全部', description: '檢視完整 6 大工具定位' },
  { id: 'research', label: '無程式研究', description: '探索、整理與團隊知識問答' },
  { id: 'prototype', label: '原型調試', description: 'Prompt、參數與 Schema 驗證' },
  { id: 'automation', label: '系統自動化', description: 'API、批次管線與程式代理' },
];

export const ECOSYSTEM_TOOLS: EcosystemTool[] = [
  {
    id: 'gemini-app',
    name: 'Gemini App / Gems',
    subtitle: '一般對話與自訂助手',
    category: 'research',
    categoryLabel: '無程式研究',
    positioning: '日常草擬、腦力激盪與低門檻團隊共用固定指令助手（Gems）。',
    contextBoundary: '單次對話附件受介面與方案上限限制；長對話後段容易稀釋早期指示。',
    automationLabel: '極低（手動互動）',
    automationScore: 1,
    privacyAndQuota: '個人免費版與 Workspace 企業版條款不同；機敏資料須留意帳號隱私設定與訊息配額。',
    pitfalls: '把需要排程、嚴格 JSON 格式或大量 PDF 引用查證的任務硬塞進單一對話框。',
  },
  {
    id: 'deep-research',
    name: 'Deep Research',
    subtitle: '多步驟聯網研究代理',
    category: 'research',
    categoryLabel: '無程式研究',
    positioning: '針對開放式主題自動規劃搜尋策略、交叉閱讀多站來源並產出結構化報告。',
    contextBoundary: '以公開網頁與即時檢索為主；無法直接掃描企業內網、私有 DB 或受認證頁面。',
    automationLabel: '低（半自動報告）',
    automationScore: 2,
    privacyAndQuota: '依訂閱方案設有每日／每月研究次數配額；敏感內部議題不應放入公開查詢關鍵字。',
    pitfalls: '未覆核引用來源就將報告直接當作最終法規／財務依據，或拿它去解純封閉文件摘要。',
  },
  {
    id: 'notebooklm',
    name: 'NotebookLM',
    subtitle: '封閉來源 Grounded 筆記',
    category: 'research',
    categoryLabel: '無程式研究',
    positioning: '嚴格依據你上傳的 PDF、簡報、逐字稿與連結回答，提供可點擊核對的段落引用。',
    contextBoundary: '支援多份來源集中管理，但受單本筆記來源數量與單檔大小上限規範；較不適合即時聯網搜尋。',
    automationLabel: '低（人工策展協作）',
    automationScore: 2,
    privacyAndQuota: '來源內容預設不用於訓練模型；免費版與 Plus 版在筆記本數量與來源上限有所不同。',
    pitfalls: '企圖用它批次寫入資料庫、產生嚴格 API Schema，或作為高併發系統後端 RAG 引擎。',
  },
  {
    id: 'ai-studio',
    name: 'Google AI Studio',
    subtitle: '開發者 Prompt 實驗室',
    category: 'prototype',
    categoryLabel: '原型調試',
    positioning: '快速調校 System Instruction、Temperature、Thinking Budget、多模態與 JSON Schema 並一鍵匯出 SDK 程式。',
    contextBoundary: '貼近模型完整 Context Window 與 Files API 上傳能力，適合單筆／少量樣本反覆對比。',
    automationLabel: '中（原型與匯出）',
    automationScore: 3,
    privacyAndQuota: '未啟用付費計費專案時，免費層輸入可能依政策用於產品改善；商業敏感資料請綁定付費 API 專案。',
    pitfalls: '在介面手動複製貼上當成正式流程一直跑，或忽略免費層隱私條款直接上傳客戶個資。',
  },
  {
    id: 'gemini-api',
    name: 'Gemini API + Colab',
    subtitle: '程式化管線與批次運算',
    category: 'automation',
    categoryLabel: '系統自動化',
    positioning: '以 google-genai SDK 整合 Pydantic Schema、Context Caching、Batch API 與資料分析腳本，支援正式服務與排程。',
    contextBoundary: '支援百萬級 Token 與 Files API 大型影音／PDF 暫存，需自行實作重試、逾時、Rate Limit 與成本監控。',
    automationLabel: '高（完整 API 整合）',
    automationScore: 5,
    privacyAndQuota: '綁定付費計費層具商用隱私保障；按 Token（含 Thinking Token）與儲存 TTL 計費，須注意 RPM/TPM 配額。',
    pitfalls: 'Prompt 與輸出欄位還沒收斂就直接寫後端管線，或未設定 max_output_tokens 與錯誤重試機制。',
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI / Antigravity',
    subtitle: '終端機與 IDE 代理協作',
    category: 'automation',
    categoryLabel: '系統自動化',
    positioning: '直接讀取本機多檔 Repo、修改程式碼、執行測試／Build 指令，並透過 MCP 與 Skills 擴充工具鏈。',
    contextBoundary: '受限於授權目錄與最小權限策略；不適合處理與程式碼無關的大宗非技術團隊文件問答。',
    automationLabel: '極高（代理迴圈執行）',
    automationScore: 5,
    privacyAndQuota: '依驗證方式套用 API Key 或帳號方案配額；務必控管 Shell 權限與避免將機密金鑰暴露給代理。',
    pitfalls: '對高風險部署指令直接放行自動執行、未設終止條件造成迴圈，或過度工程化簡單 SOP 問答需求。',
  },
];

export const ECOSYSTEM_TOOL_MAP: Record<EcosystemToolId, EcosystemTool> = ECOSYSTEM_TOOLS.reduce(
  (acc, tool) => {
    acc[tool.id] = tool;
    return acc;
  },
  {} as Record<EcosystemToolId, EcosystemTool>
);

export const ECOSYSTEM_FLOW_NODES: FlowNode[] = [
  {
    id: 'deep-research',
    label: 'Deep Research',
    sublabel: '多步聯網研究報告',
    x: 24,
    y: 28,
    width: 164,
    height: 62,
    tone: 'default',
  },
  {
    id: 'notebooklm',
    label: 'NotebookLM',
    sublabel: '封閉來源精準引用',
    x: 254,
    y: 28,
    width: 164,
    height: 62,
    tone: 'default',
  },
  {
    id: 'gemini-api',
    label: 'Gemini API + Colab',
    sublabel: '批次腳本與系統串接',
    x: 714,
    y: 28,
    width: 164,
    height: 62,
    tone: 'default',
  },
  {
    id: 'gemini-app',
    label: 'Gemini App / Gems',
    sublabel: '日常對話與固定助手',
    x: 24,
    y: 156,
    width: 164,
    height: 62,
    tone: 'default',
  },
  {
    id: 'ai-studio',
    label: 'Google AI Studio',
    sublabel: '參數／Schema 原型',
    x: 484,
    y: 92,
    width: 164,
    height: 62,
    tone: 'default',
  },
  {
    id: 'gemini-cli',
    label: 'CLI / Antigravity',
    sublabel: '跨檔重構與測試代理',
    x: 714,
    y: 156,
    width: 164,
    height: 62,
    tone: 'default',
  },
];

export const BASE_ECOSYSTEM_EDGES: FlowEdge[] = [
  { id: 'base-dr-nl', from: 'deep-research', to: 'notebooklm', dashed: true },
  { id: 'base-nl-as', from: 'notebooklm', to: 'ai-studio', dashed: true },
  { id: 'base-as-api', from: 'ai-studio', to: 'gemini-api', dashed: true },
  { id: 'base-as-cli', from: 'ai-studio', to: 'gemini-cli', dashed: true },
  { id: 'base-app-as', from: 'gemini-app', to: 'ai-studio', dashed: true },
];

export const DECISION_SCENARIOS: DecisionScenario[] = [
  {
    id: 'financial-reports',
    title: '分析 30 份財報 PDF 並產出引用筆記',
    shortTag: '封閉文件 · 引用可稽核',
    problemSummary: '需交叉比對多季法人說明會與財報附註，每個數字都必須能回溯原文頁碼，最後再萃取出固定欄位摘要表。',
    constraints: ['30 份 PDF 封閉來源', '必須附引用出處', '後續需表格化比較'],
    iconKey: 'pdf',
    optimalPathIds: ['notebooklm', 'ai-studio'],
    activeNodeIds: ['notebooklm'],
    successNodeIds: ['ai-studio'],
    activeEdges: [
      { id: 'opt-fr-1', from: 'notebooklm', to: 'ai-studio', label: '整理關鍵段落' },
    ],
    pitfallNodeId: 'gemini-app',
    pitfallEdges: [
      { id: 'err-fr-1', from: 'notebooklm', to: 'gemini-app', label: '硬貼全文' },
    ],
    optimalSummary: '先用 NotebookLM 鎖定封閉來源與段落引用，完成人工查核；若需跨季輸出嚴格 CSV/JSON，再把精選章節或摘要交給 AI Studio 鎖定 Schema。',
    relaySteps: [
      {
        toolId: 'notebooklm',
        stepTitle: '匯入 30 份財報 PDF 並交叉提問',
        detail: '集中放入同一筆記本，針對毛利率變化、存貨周轉與重大風險條列提問，逐一點擊引用編號驗證原頁數字。',
        output: '附原文來源錨點的風險與指標筆記',
      },
      {
        toolId: 'ai-studio',
        stepTitle: '在 AI Studio 鎖定結構化比較表',
        detail: '將驗證後的重點摘要與樣本表格貼入 AI Studio，開啟 Structured Outputs 測出穩定的欄位定義（必要時再轉 API）。',
        output: '可重用的 Schema 與 JSON/CSV 摘要',
      },
    ],
    optimalImpact: '幻覺風險顯著降低，團隊審核財報數字時間可縮短至原本的三分之一。',
    pitfallTitle: '把 30 份 PDF 輪流丟進 Gemini App 單一對話框',
    pitfallReason: '一般對話介面缺乏多檔來源索引與逐句引用錨點，對話拉長後會稀釋數字準確度，甚至混入預訓練的舊季度記憶。',
    pitfallSymptoms: [
      '數字看起來合理，但無法快速核對出自哪一份財報第幾頁',
      '第 20 份以後的內容覆蓋前面的指標，跨季比較前後矛盾',
      '無法穩定匯出一致欄位的結構化表格給分析師使用',
    ],
    pitfallTakeaway: '凡是「多檔封閉文件＋要回查原文出處」，第一步永遠先選 NotebookLM。',
  },
  {
    id: 'daily-news-pipeline',
    title: '自動化每日新聞結構化入庫',
    shortTag: '高自動化 · 嚴格 Schema',
    problemSummary: '每天早上自動抓取數十篇產業新聞，擷取公司名、事件類型、情緒分數與摘要後寫入 PostgreSQL / Notion。',
    constraints: ['每日排程無人值守', '強制 JSON 格式', '可重試與監控'],
    iconKey: 'news',
    optimalPathIds: ['ai-studio', 'gemini-api'],
    activeNodeIds: ['ai-studio'],
    successNodeIds: ['gemini-api'],
    activeEdges: [
      { id: 'opt-news-1', from: 'ai-studio', to: 'gemini-api', label: '匯出 SDK' },
    ],
    pitfallNodeId: 'gemini-app',
    pitfallEdges: [
      { id: 'err-news-1', from: 'ai-studio', to: 'gemini-app', label: '誤改為手動複製' },
    ],
    optimalSummary: '先在 AI Studio 拿 5 篇邊界新聞（含模糊標題、多公司提及）調穩 Prompt 與 Schema，再一鍵匯出成 google-genai Python 腳本排程執行。',
    relaySteps: [
      {
        toolId: 'ai-studio',
        stepTitle: '驗證抽取 Prompt 與 Pydantic 欄位',
        detail: '關閉過高隨機性（低 Temperature），測試新聞缺漏日期或含多個實體時的輸出穩定度。',
        output: '通過邊界樣本測試的 Prompt + Schema 規格',
      },
      {
        toolId: 'gemini-api',
        stepTitle: '轉成 API + Colab / 排程批次管線',
        detail: '搭配 Files / Batch API（可省非同步成本）、例外重試與 Pydantic 驗證後直接入庫，無需人工介入。',
        output: '可版本控管的每日自動化入庫腳本',
      },
    ],
    optimalImpact: '格式解析失敗率趨近於零，且可依每日文章數精準預測並最佳化 Token 成本。',
    pitfallTitle: '靠人工每天把新聞貼進 Gemini App 再複製回試算表',
    pitfallReason: '純對話網頁端無法排程、無法做 CI 驗證，只要模型偶爾多加一句開場白或 Markdown 標記，下游入庫流程就會直接中斷。',
    pitfallSymptoms: [
      '每天消耗工程師重複複製貼上時間，漏跑一天就缺資料',
      '輸出偶爾夾雜自然語言解釋，貼入資料庫或解析時出錯',
      '缺乏錯誤日誌與重試機制，難以追蹤哪篇新聞抽取失敗',
    ],
    pitfallTakeaway: '只要需求出現「每天」「自動」「入庫」，最終終點一定是 Gemini API。',
  },
  {
    id: 'cross-file-refactor',
    title: '跨檔案重構程式並跑測試',
    shortTag: '多檔 Repo · 測試迴圈',
    problemSummary: '需將專案內 18 個分散的 TypeScript / Python 模組重構為共用介面，並反覆執行型別檢查與單元測試直到全綠。',
    constraints: ['跨 18 檔相依修改', '需執行終端測試', '保留 Git Diff 可審查'],
    iconKey: 'refactor',
    optimalPathIds: ['ai-studio', 'gemini-cli'],
    activeNodeIds: ['ai-studio'],
    successNodeIds: ['gemini-cli'],
    activeEdges: [
      { id: 'opt-ref-1', from: 'ai-studio', to: 'gemini-cli', label: '對齊重構方針' },
    ],
    pitfallNodeId: 'gemini-app',
    pitfallEdges: [
      { id: 'err-ref-1', from: 'gemini-app', to: 'gemini-cli', label: '人工搬運碼' },
    ],
    optimalSummary: '若涉及大型架構抉擇，可先在 AI Studio 快速比較介面草稿；實際改碼與測試驗證交給具備 Repo 存取與終端權限的 Gemini CLI / Antigravity。',
    relaySteps: [
      {
        toolId: 'ai-studio',
        stepTitle: '快速推演目標介面與遷移順序（選配）',
        detail: '先把核心契約貼入 AI Studio 確認最小破壞性變更策略，避免代理直接大面積誤改無關模組。',
        output: '明確的介面定義與遷移 Checklist',
      },
      {
        toolId: 'gemini-cli',
        stepTitle: '執行跨檔重構、型別檢查與測試修復',
        detail: '在最小權限的工作目錄內讓代理搜尋引用、批次套用 patch，自動跑 tsc / pytest 並依錯誤訊息收斂，最後以 git diff 人工審核。',
        output: '通過測試的可審查 Diff 變更',
      },
    ],
    optimalImpact: '免除手動來回貼檔的遺漏錯誤，將「修改 → 編譯失敗 → 修正」壓縮在同一個驗證迴圈。',
    pitfallTitle: '在 Gemini App 逐一複製貼上 18 個檔案請它幫你改',
    pitfallReason: '網頁對話無法即時看見完整引用圖，也無法自己跑測試確認是否破壞邊界案例，開發者最後變成「人工剪貼搬運工」。',
    pitfallSymptoms: [
      '漏改某個冷門匯入路徑，貼回專案後編譯器報整排錯',
      '模型憑猜測生成不存在的工具函式名稱或錯誤型別簽名',
      '來回貼錯誤 Log 十幾輪，對話上限耗盡卻還沒修完',
    ],
    pitfallTakeaway: '需要讀寫本機 Repo 與跑測試指令的工程任務，交給 Gemini CLI / Antigravity 才有效率。',
  },
  {
    id: 'prompt-schema-prototype',
    title: '快速驗證 Prompt 與 Schema 原型',
    shortTag: '快速迭代 · 參數調校',
    problemSummary: '產品剛定義好一個新功能（例如客服工單分類），還在測試需要哪些欄位、適合的 temperature 與思考預算。',
    constraints: ['需求仍在變動', '需並排比較輸出', '尚未決定正式架構'],
    iconKey: 'prototype',
    optimalPathIds: ['ai-studio'],
    activeNodeIds: [],
    successNodeIds: ['ai-studio'],
    activeEdges: [],
    pitfallNodeId: 'gemini-api',
    pitfallEdges: [
      { id: 'err-proto-1', from: 'ai-studio', to: 'gemini-api', label: '過早寫死管線' },
    ],
    optimalSummary: '直接停留在 Google AI Studio！它提供即時滑桿、系統指令欄、結構化輸出與 Token 計數，是成本最低、回饋最快的實驗台。',
    relaySteps: [
      {
        toolId: 'ai-studio',
        stepTitle: '準備 5～10 筆代表性與刁難樣本',
        detail: '在同一工作區反覆調整 system_instruction、temperature、thinking_budget 與 JSON Schema，即時觀察 Token 耗量。',
        output: '收斂後的 Prompt 版本與欄位契約',
      },
      {
        toolId: 'ai-studio',
        stepTitle: '一鍵匯出程式碼交接工程化',
        detail: '確認樣本準確率與成本落點符合預期後，點選 Get Code 轉成 Python SDK，再準備進版控與 API 開發。',
        output: '可直接貼入專案的 google-genai 起始程式',
      },
    ],
    optimalImpact: '在寫第一行後端程式碼前就驗證可行性，把原型調試週期從數天縮短到半小時。',
    pitfallTitle: 'Prompt 都還沒定案就直接開發 API 服務與前端表單',
    pitfallReason: '每次想換一個欄位描述或調低 temperature，都要改程式、重跑測試甚至重部署，迭代阻力過高反而會錯過真正的 Prompt 問題。',
    pitfallSymptoms: [
      '為了調一句 system_instruction 重啟容器與 CI/CD 流程',
      '過早設計複雜的資料表結構，結果隔天發現 LLM 根本抽不準某欄位',
      '缺乏即時 Token 與思考內容對照，難以判斷模型為何答錯',
    ],
    pitfallTakeaway: '「先在 AI Studio 玩穩，再畢業到 API」，永遠是最省開發時間的紀律。',
  },
  {
    id: 'competitor-regulation-research',
    title: '深度競品與法規市場研究',
    shortTag: '開放聯網 · 交叉查證',
    problemSummary: '新產品預計進軍亞太市場，需要彙整近一年當地法規變動、主要競品定價模式與公開技術白皮書，再與內部規劃對照。',
    constraints: ['需即時外部搜尋', '涵蓋多國公開來源', '須整併內部簡報'],
    iconKey: 'research',
    optimalPathIds: ['deep-research', 'notebooklm'],
    activeNodeIds: ['deep-research'],
    successNodeIds: ['notebooklm'],
    activeEdges: [
      { id: 'opt-res-1', from: 'deep-research', to: 'notebooklm', label: '匯入報告交叉查證' },
    ],
    pitfallNodeId: 'gemini-app',
    pitfallEdges: [
      { id: 'err-res-1', from: 'deep-research', to: 'gemini-app', label: '僅做單輪問答' },
    ],
    optimalSummary: '先派 Deep Research 完成廣域聯網蒐集與結構化報告；把報告和關鍵原始網頁連同公司內部產品簡報一起匯入 NotebookLM 做深度對照與核實。',
    relaySteps: [
      {
        toolId: 'deep-research',
        stepTitle: '擬定研究計畫並產出多來源報告',
        detail: '在開始前檢查並微調研究大綱，明確要求涵蓋法規生效日、競品收費階梯與官方原文連結。',
        output: '含外部來源清單的深度市場研究報告',
      },
      {
        toolId: 'notebooklm',
        stepTitle: '將外部報告與內部策略簡報並置分析',
        detail: '排除無關雜訊，只針對關鍵條文與內部規格做差距分析（Gap Analysis），確保每項決策建議都有對應依據。',
        output: '可分享給跨部門團隊的核實版決策簡報筆記',
      },
    ],
    optimalImpact: '兼顧外部情報廣度與內部文件深度，免去手動開 40 個分頁整理比較表的負擔。',
    pitfallTitle: '直接用 Gemini App 單輪問答「請幫我分析最新競品與法規」',
    pitfallReason: '單輪對話搜尋深度有限，容易用泛泛而談的舊知識填空，且缺乏清楚的檢索計畫與多站來源對照，法規日期極易過期或混淆。',
    pitfallSymptoms: [
      '回答內容偏向教科書式通論，缺少具體條號與近期修訂資訊',
      '沒有將外部法規與自家實際產品功能做一一對應',
      '主管追問「這條規定出處在哪」時難以立即附上權威來源',
    ],
    pitfallTakeaway: '開放世界找資料交給 Deep Research，整理＋內部核對交給 NotebookLM。',
  },
  {
    id: 'internal-sop-assistant',
    title: '建立團隊內部固定 SOP 問答助手',
    shortTag: '非工程協作 · 輕量維護',
    problemSummary: '營運與人資團隊想讓新人快速查詢請假、報帳、設備申領流程與固定回覆範本，沒有工程師可以長期維運後端系統。',
    constraints: ['使用者多為非工程同仁', '文件更新頻率低', '零維運成本優先'],
    iconKey: 'sop',
    optimalPathIds: ['notebooklm', 'gemini-app'],
    activeNodeIds: ['notebooklm'],
    successNodeIds: ['gemini-app'],
    activeEdges: [
      { id: 'opt-sop-1', from: 'notebooklm', to: 'gemini-app', label: '沉澱成團隊 Gem' },
    ],
    pitfallNodeId: 'gemini-cli',
    pitfallEdges: [
      { id: 'err-sop-1', from: 'ai-studio', to: 'gemini-cli', label: '過度工程化' },
    ],
    optimalSummary: '若答案必須附規章條文，直接共用 NotebookLM 筆記本；若常需依固定語氣幫同仁起草信件／表單，則將檢核過的精華流程打包成 Gemini App 的團隊 Gem。',
    relaySteps: [
      {
        toolId: 'notebooklm',
        stepTitle: '盤點並檢核 SOP 文件矛盾處',
        detail: '先將現有規章匯入 NotebookLM，找出前後衝突或過期版本的條文，整理出單一可信版本。',
        output: '無矛盾的單一權威 SOP 知識本',
      },
      {
        toolId: 'gemini-app',
        stepTitle: '建立固定指令的團隊 Gem 分享連結',
        detail: '針對高頻互動任務（如報帳檢查清單、信件草擬）設定明確角色指令與邊界聲明，直接分享給部門同仁使用。',
        output: '零後端維運的日常 SOP 問答助手',
      },
    ],
    optimalImpact: '用最短時間上線並讓非技術人員自行更新文件，不浪費工程人力維護低頻問答服務。',
    pitfallTitle: '為了 20 份 SOP 去架設向量資料庫、API 後端與 CLI 代理',
    pitfallReason: '把簡單的文件共用問題過度工程化，會產生不必要的雲端成本、權限管理負擔與持續修 Bug 壓力。',
    pitfallSymptoms: [
      '花了數週建置 RAG 與部署管線，結果文件一改又要找工程師重跑索引',
      '非工程同仁根本不熟悉終端機介面，實際使用率極低',
      '後續無人維護導致回答停留在去年的舊政策',
    ],
    pitfallTakeaway: '能用 NotebookLM / Gems 解決的內部協作問題，不要一開始就寫 API 或建 Agent。',
  },
  {
    id: 'multimodal-meeting-batch',
    title: '多模態影片／會議錄音批次摘要',
    shortTag: '大型影音 · 批次處理',
    problemSummary: '累積了 50 支顧客訪談錄音與螢幕錄影（單支 30～60 分鐘），需要批次抽取出痛點標籤、時間戳記與決議事項 JSON。',
    constraints: ['大型影音檔案', '50 支批次執行', '需輸出結構化欄位'],
    iconKey: 'video',
    optimalPathIds: ['ai-studio', 'gemini-api'],
    activeNodeIds: ['ai-studio'],
    successNodeIds: ['gemini-api'],
    activeEdges: [
      { id: 'opt-vid-1', from: 'ai-studio', to: 'gemini-api', label: 'Files API 批次' },
    ],
    pitfallNodeId: 'notebooklm',
    pitfallEdges: [
      { id: 'err-vid-1', from: 'notebooklm', to: 'gemini-api', label: '無法批次自動化' },
    ],
    optimalSummary: '先抽 1～2 支具代表性的短片段丟進 AI Studio 驗證影片取樣/欄位與時間戳記格式，確認準確後改走 Colab + Files API 批次跑完整批檔案並輸出 JSON。',
    relaySteps: [
      {
        toolId: 'ai-studio',
        stepTitle: '單檔實測多模態提示詞與輸出欄位',
        detail: '確認模型能正確聽懂專業術語、辨識螢幕畫面切換並回傳 MM:SS 時間戳記與固定 JSON 欄位。',
        output: '已驗證的多模態 Prompt 與 Schema 定義',
      },
      {
        toolId: 'gemini-api',
        stepTitle: '透過 Files API + Colab 批次轉錄與結構化',
        detail: '使用 client.files.upload 上傳大型影音並搭配 Batch API（享非同步折扣）與統一 Schema，自動存成 CSV/JSON 供團隊篩選。',
        output: '50 支訪談統一格式的痛點與時間戳記資料庫',
      },
    ],
    optimalImpact: '一次處理大量影音並能直接寫回 BI 工具或議題追蹤系統，大幅省下人工聽打整理時間。',
    pitfallTitle: '把 50 支影片逐一上傳到 NotebookLM 再手動複製摘要',
    pitfallReason: 'NotebookLM 擅長「針對少數關鍵資料深度閱讀與互動問答」，但沒有公開批次排程與嚴格 JSON 匯出管線，量一多就陷入重複手工作業。',
    pitfallSymptoms: [
      '需要人工點選幾十次上傳、提問、複製、貼進表格，極易漏檔',
      '每支影片的摘要格式長度不一，無法跨訪談做關鍵字與統計分析',
      '有新訪談進來時必須再次依賴人工流程處理',
    ],
    pitfallTakeaway: '「少量互動研讀」用 NotebookLM；「大量影音＋統一 Schema 匯出」走 AI Studio → Files API。',
  },
];

export const WORKFLOW_RELAY_STEPS: string[] = [
  '在 Deep Research 擬定明確研究問題與邊界（範圍、年份、地區），先審查它產生的搜尋計畫再執行，產出含原始連結的初步報告。',
  '將 Deep Research 報告與公司內部 PDF、簡報或會議紀錄一起匯入 NotebookLM，集中提問做交叉驗證並逐筆點擊核對引用出處。',
  '確認哪些資訊需要變成「可重複執行或整合進系統」的資料抽取任務，將代表性樣本節錄到 Google AI Studio 設計 System Instruction 與 JSON Schema。',
  '在 AI Studio 測試邊界案例（缺漏欄位、長文本、不同 temperature 與 thinking_budget），確認輸出穩定且 Token 成本合理。',
  '點選 AI Studio 匯出成 google-genai Python SDK 範例（下方程式），開始納入 Git 版控、錯誤重試與自動化排程。',
];

export const GRADUATION_TRIGGER_RULES = [
  {
    title: '重複與排程需求',
    detail: '同一個 Prompt 每週要跑數十次以上、或需要定時無人值守執行時，停止在介面手動複製貼上。',
  },
  {
    title: '嚴格格式與系統串接',
    detail: '輸出需要通過 Pydantic 驗證並直接寫入資料庫、Notion、Slack 或後端 API。',
  },
  {
    title: '隱私合規與版本控管',
    detail: '必須綁定付費計費專案確保商用隱私條款，並用 Git 追蹤 Prompt、Schema 與測試案例變更。',
  },
];

export const GRADUATION_CODE_SNIPPET = `from google import genai
from google.genai import types

# 當原型在 Google AI Studio 驗證穩定後，一鍵匯出為 google-genai SDK
client = genai.Client()

# 範例：承接 NotebookLM 核實後的摘要，批次轉換為結構化待辦重點
verified_notes = """
[來源 1] 2026 Q1 亞太區合規報告：新個資保存上限調整為 24 個月。
[來源 2] 內部架構會議：現有 log 儲存 TTL 為 36 個月，需於下季前完成調整。
"""

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=f"整理以下已查證筆記的風險項目與建議行動：\\n{verified_notes}",
    config=types.GenerateContentConfig(
        system_instruction="你是資深系統架構師，僅依據輸入內容整理，禁止臆測未提及的時程。",
        temperature=0.2,
        max_output_tokens=1024,
    ),
)

print(response.text)`;
