import type { FlowEdge, FlowNode } from '../../types/flow';
import type { GeminiGroundingChunk } from '../../types/gemini';

export type Ch4ScenarioId = 'fx-compound' | 'search-grounding' | 'code-execution';

export interface TraceStepData {
  stepNumber: number;
  nodeId: string;
  phaseLabel: string;
  directionBadge: string;
  title: string;
  summary: string;
  packetTitle: string;
  packet: unknown;
  stdout?: string;
  codePreview?: string;
  groundingQueries?: string[];
  groundingChunks?: GeminiGroundingChunk[];
}

export interface BrokenStepDiagnostic {
  packetTitle: string;
  summary: string;
  packet: unknown;
}

export interface Ch4Scenario {
  id: Ch4ScenarioId;
  shortTitle: string;
  title: string;
  badge: string;
  toolKind: 'function_calling' | 'google_search' | 'code_execution';
  prompt: string;
  roundTrips: number;
  roundTripNote: string;
  description: string;
  steps: TraceStepData[];
  brokenStep5: BrokenStepDiagnostic;
  pythonTitle: string;
  pythonSnippet: string;
  breakItContextNote: string;
}

export const CH4_TRACE_NODES: FlowNode[] = [
  {
    id: 'user',
    label: '1. User',
    sublabel: '使用者提問',
    x: 16,
    y: 48,
    width: 138,
    height: 68,
    tone: 'info',
  },
  {
    id: 'thinking',
    label: '2. Gemini 思考',
    sublabel: '意圖與規劃',
    x: 184,
    y: 48,
    width: 142,
    height: 68,
    tone: 'thinking',
  },
  {
    id: 'tool-call',
    label: '3. Tool Call',
    sublabel: '工具呼叫指令',
    x: 356,
    y: 48,
    width: 138,
    height: 68,
    tone: 'warning',
  },
  {
    id: 'external',
    label: '4. External 執行',
    sublabel: '外部 / 原生沙盒',
    x: 524,
    y: 48,
    width: 144,
    height: 68,
    tone: 'warning',
  },
  {
    id: 'tool-response',
    label: '5. Tool Response',
    sublabel: '回傳結果與簽章',
    x: 698,
    y: 48,
    width: 146,
    height: 68,
    tone: 'info',
  },
  {
    id: 'final',
    label: '6. Final Answer',
    sublabel: '整合最終回覆',
    x: 874,
    y: 48,
    width: 138,
    height: 68,
    tone: 'accent',
  },
];

export const CH4_TRACE_EDGES: FlowEdge[] = [
  { id: 'e-1-2', from: 'user', to: 'thinking', label: 'Turn 1' },
  { id: 'e-2-3', from: 'thinking', to: 'tool-call', label: '規劃' },
  { id: 'e-3-4', from: 'tool-call', to: 'external', label: '執行' },
  { id: 'e-4-5', from: 'external', to: 'tool-response', label: '結果' },
  { id: 'e-5-6', from: 'tool-response', to: 'final', label: '整合' },
];

export const CH4_FX_TOOL_DECLARATIONS = [
  {
    name: 'get_usd_twd_rate',
    description: '查詢目前 USD 兌 TWD 的即時匯率（本實驗使用決定性本地模擬資料）。',
    parameters: {
      type: 'OBJECT',
      properties: {
        base: { type: 'STRING', description: '來源貨幣代碼，例如 USD' },
        quote: { type: 'STRING', description: '目標貨幣代碼，例如 TWD' },
      },
      required: ['base', 'quote'],
    },
  },
  {
    name: 'calc_compound_interest',
    description: '計算本金在指定年化報酬率與年數下的複利終值與利息。',
    parameters: {
      type: 'OBJECT',
      properties: {
        principal: { type: 'NUMBER', description: '初始本金（例如 1000）' },
        annual_rate: { type: 'NUMBER', description: '年化報酬率小數值（例如 6% 傳入 0.06）' },
        years: { type: 'INTEGER', description: '投資年數（例如 5）' },
      },
      required: ['principal', 'annual_rate', 'years'],
    },
  },
];

export function executeLocalFxTool(
  name: string,
  args: Record<string, unknown>
): Record<string, unknown> {
  if (name === 'get_usd_twd_rate') {
    const base = typeof args.base === 'string' ? args.base.toUpperCase() : 'USD';
    const quote = typeof args.quote === 'string' ? args.quote.toUpperCase() : 'TWD';
    const pair = `${base}/${quote}`;
    const rate = pair === 'USD/TWD' ? 31.85 : pair === 'TWD/USD' ? 0.0314 : 1.0;
    return {
      pair,
      rate,
      source: 'local_deterministic_mock',
      as_of: '2026-01-15T09:00:00+08:00',
    };
  }

  if (name === 'calc_compound_interest') {
    const principal = typeof args.principal === 'number' ? args.principal : 1000;
    const rawRate = typeof args.annual_rate === 'number' ? args.annual_rate : 0.06;
    const annualRate = rawRate > 1 ? rawRate / 100 : rawRate;
    const years = typeof args.years === 'number' ? Math.max(0, Math.round(args.years)) : 5;
    const futureValue = Number((principal * Math.pow(1 + annualRate, years)).toFixed(2));
    const interest = Number((futureValue - principal).toFixed(2));
    return {
      principal,
      annual_rate: annualRate,
      years,
      future_value: futureValue,
      total_interest: interest,
    };
  }

  return {
    error: `未註冊的本地工具：${name}`,
  };
}

export const CH4_SCENARIOS: Ch4Scenario[] = [
  {
    id: 'fx-compound',
    shortTitle: 'Function Calling 複合',
    title: '查詢 USD/TWD 匯率並計算 1,000 USD 年化 6% 複利 5 年',
    badge: 'Function Calling · 2 輪往返',
    toolKind: 'function_calling',
    prompt: '查詢最新 USD/TWD 匯率，並計算 1,000 USD 年化 6% 複利 5 年後的終值與折合新台幣金額。',
    roundTrips: 2,
    roundTripNote: 'Client 端必須執行本地函式，再原樣帶回 rawModelContent（含 thoughtSignature）送出 Turn 2。',
    description:
      '展示模型如何在同一回合派發兩個自訂函式（查匯率 + 複利計算），並於 Turn 2 接收 structured functionResponse 後完成換算。',
    breakItContextNote:
      '此情境屬於雙回合 Function Calling，Turn 2 漏傳 rawModelContent 或移除 thoughtSignature 會直接遭 Gemini API 退回 HTTP 400。',
    steps: [
      {
        stepNumber: 1,
        nodeId: 'user',
        phaseLabel: 'Turn 1 Request',
        directionBadge: 'Client → API',
        title: '送出使用者提問與 tools 宣告',
        summary:
          '將自然語言問題與兩個 functionDeclarations（get_usd_twd_rate、calc_compound_interest）一併送給 gemini-2.5-flash。',
        packetTitle: 'turn1_request.json',
        packet: {
          model: 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: '查詢最新 USD/TWD 匯率，並計算 1,000 USD 年化 6% 複利 5 年後的終值與折合新台幣金額。',
                },
              ],
            },
          ],
          tools: [{ functionDeclarations: CH4_FX_TOOL_DECLARATIONS }],
          generationConfig: {
            thinkingConfig: { includeThoughts: true, thinkingBudget: 1024 },
          },
        },
      },
      {
        stepNumber: 2,
        nodeId: 'thinking',
        phaseLabel: 'Model Thinking',
        directionBadge: 'Gemini 內部推理',
        title: '拆解子任務並決定呼叫哪些工具',
        summary:
          '模型判斷匯率屬於外部動態資料、複利適合交給確定性函式計算，因此規劃平行呼叫兩個工具，同時產生加密的 thoughtSignature。',
        packetTitle: 'model_thought_part.json',
        packet: {
          role: 'model',
          thoughtSummary:
            '使用者需要兩項資訊：(1) 最新 USD/TWD 匯率，(2) 1,000 USD 在年化 6%、5 年後的複利終值。兩者皆可透過已宣告的工具取得，我應同時發出 get_usd_twd_rate 與 calc_compound_interest。',
          thoughtSignature: 'sig_opaque_mock_8f3a1c...（必須於 Turn 2 原樣帶回）',
        },
      },
      {
        stepNumber: 3,
        nodeId: 'tool-call',
        phaseLabel: 'Turn 1 Response',
        directionBadge: 'API → Client',
        title: '回傳兩個 functionCall 與 rawModelContent',
        summary:
          'API 暫停生成最終文字，改為回傳結構化函式名稱與參數。關鍵：開發者必須完整保存 candidates[0].content。',
        packetTitle: 'turn1_response_content.json',
        packet: {
          candidates: [
            {
              content: {
                role: 'model',
                parts: [
                  {
                    thought: true,
                    text: '規劃呼叫匯率查詢與複利計算工具以取得精確數值。',
                  },
                  {
                    functionCall: {
                      name: 'get_usd_twd_rate',
                      args: { base: 'USD', quote: 'TWD' },
                    },
                    thoughtSignature: 'sig_opaque_mock_8f3a1c77d2e9b004',
                  },
                  {
                    functionCall: {
                      name: 'calc_compound_interest',
                      args: { principal: 1000, annual_rate: 0.06, years: 5 },
                    },
                  },
                ],
              },
              finishReason: 'STOP',
            },
          ],
        },
      },
      {
        stepNumber: 4,
        nodeId: 'external',
        phaseLabel: 'Local Execution',
        directionBadge: 'Client App 執行',
        title: '應用程式執行本地函式（API 不會自動幫你跑）',
        summary:
          'Function Calling 的執行權在你的系統手中：查詢匯率 API（此處以決定性模擬值 31.85 示範）並計算複利 1000 × (1.06)^5 = 1,338.23 USD。',
        packetTitle: 'local_tool_execution_log.json',
        packet: {
          executedBy: 'client_runtime',
          results: [
            {
              name: 'get_usd_twd_rate',
              output: {
                pair: 'USD/TWD',
                rate: 31.85,
                source: 'local_deterministic_mock',
                as_of: '2026-01-15T09:00:00+08:00',
              },
            },
            {
              name: 'calc_compound_interest',
              output: {
                principal: 1000,
                annual_rate: 0.06,
                years: 5,
                future_value: 1338.23,
                total_interest: 338.23,
              },
            },
          ],
        },
        stdout: [
          '> get_usd_twd_rate(base="USD", quote="TWD") => 31.85',
          '> calc_compound_interest(principal=1000, annual_rate=0.06, years=5) => 1338.23',
        ].join('\n'),
      },
      {
        stepNumber: 5,
        nodeId: 'tool-response',
        phaseLabel: 'Turn 2 Request',
        directionBadge: 'Client → API',
        title: '原樣帶回 rawModelContent + functionResponse',
        summary:
          'Turn 2 的 contents 陣列必須依序包含：原始 user 訊息、完整的 model content（保留 thoughtSignature）、以及 role="user" 的 functionResponse parts。',
        packetTitle: 'turn2_request.json',
        packet: {
          model: 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: '查詢最新 USD/TWD 匯率，並計算 1,000 USD 年化 6% 複利 5 年後的終值與折合新台幣金額。',
                },
              ],
            },
            {
              role: 'model',
              parts: [
                {
                  thought: true,
                  text: '規劃呼叫匯率查詢與複利計算工具以取得精確數值。',
                },
                {
                  functionCall: {
                    name: 'get_usd_twd_rate',
                    args: { base: 'USD', quote: 'TWD' },
                  },
                  thoughtSignature: 'sig_opaque_mock_8f3a1c77d2e9b004',
                },
                {
                  functionCall: {
                    name: 'calc_compound_interest',
                    args: { principal: 1000, annual_rate: 0.06, years: 5 },
                  },
                },
              ],
            },
            {
              role: 'user',
              parts: [
                {
                  functionResponse: {
                    name: 'get_usd_twd_rate',
                    response: { pair: 'USD/TWD', rate: 31.85, as_of: '2026-01-15T09:00:00+08:00' },
                  },
                },
                {
                  functionResponse: {
                    name: 'calc_compound_interest',
                    response: {
                      principal: 1000,
                      annual_rate: 0.06,
                      years: 5,
                      future_value: 1338.23,
                      total_interest: 338.23,
                    },
                  },
                },
              ],
            },
          ],
        },
      },
      {
        stepNumber: 6,
        nodeId: 'final',
        phaseLabel: 'Turn 2 Response',
        directionBadge: 'API → Client',
        title: '整合兩項工具結果輸出最終答案',
        summary:
          '模型確認工具回傳數值與簽章無誤後，完成最終換算（1,338.23 × 31.85 ≈ NT$42,622）並整理出易讀結論。',
        packetTitle: 'turn2_final_response.json',
        packet: {
          text:
            '依據模擬匯率 USD/TWD = 31.85 計算：\n' +
            '- 初始本金：1,000.00 USD（約 NT$31,850）\n' +
            '- 5 年複利終值（年化 6%）：1,338.23 USD（累積利息 338.23 USD）\n' +
            '- 折合新台幣：約 NT$42,622.63（約增 NT$10,772.63）',
          usageMetadata: {
            promptTokenCount: 386,
            thoughtsTokenCount: 142,
            candidatesTokenCount: 98,
            totalTokenCount: 626,
          },
          finishReason: 'STOP',
        },
      },
    ],
    brokenStep5: {
      packetTitle: 'turn2_error_400.json',
      summary:
        '故障重現：因 Turn 2 只送了重組後的 functionCall（漏傳 rawModelContent / thoughtSignature），後端驗證簽章失敗，立即回傳 400 INVALID_ARGUMENT。',
      packet: {
        error: {
          code: 400,
          status: 'INVALID_ARGUMENT',
          message:
            'Function call is missing a thought_signature in functionCall parts. This is required for tools to work correctly, and missing thought_signature may lead to degraded model performance. Additional data, function call `default_api:get_usd_twd_rate` , position 1.',
          details: [
            {
              '@type': 'type.googleapis.com/google.rpc.ErrorInfo',
              reason: 'MISSING_THOUGHT_SIGNATURE',
              domain: 'generativelanguage.googleapis.com',
              metadata: {
                missing_part_index: '1',
                required_action:
                  'Append response.candidates[0].content verbatim before sending types.Part.from_function_response(...)',
              },
            },
          ],
        },
      },
    },
    pythonTitle: 'ch4_function_calling_loop.py',
    pythonSnippet: `from google import genai
from google.genai import types

client = genai.Client()

def get_usd_twd_rate(base: str = "USD", quote: str = "TWD") -> dict:
    """查詢指定幣別匯率（實務上改串接匯率 API）。"""
    return {"pair": f"{base}/{quote}", "rate": 31.85}

def calc_compound_interest(principal: float, annual_rate: float, years: int) -> dict:
    """計算複利終值與累積利息。"""
    fv = round(principal * (1 + annual_rate) ** years, 2)
    return {"future_value": fv, "total_interest": round(fv - principal, 2)}

prompt = "查詢最新 USD/TWD 匯率，並計算 1,000 USD 年化 6% 複利 5 年後的終值與折合新台幣金額。"

# Turn 1：宣告函式並取得 function_calls
config = types.GenerateContentConfig(
    tools=[get_usd_twd_rate, calc_compound_interest],
    thinking_config=types.ThinkingConfig(thinking_budget=1024, include_thoughts=True),
)
turn1 = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[prompt],
    config=config,
)

# 本地執行每個函式，封裝成 Part.from_function_response
tool_parts = []
for fc in turn1.function_calls or []:
    if fc.name == "get_usd_twd_rate":
        result = get_usd_twd_rate(**fc.args)
    else:
        result = calc_compound_interest(**fc.args)
    tool_parts.append(types.Part.from_function_response(name=fc.name, response=result))

# Turn 2（關鍵）：必須原樣附帶 turn1.candidates[0].content，保留 thought_signature！
turn2 = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        types.Content(role="user", parts=[types.Part.from_text(text=prompt)]),
        turn1.candidates[0].content,  # 切勿手動重建而漏掉 thoughtSignature
        types.Content(role="user", parts=tool_parts),
    ],
    config=config,
)
print(turn2.text)`,
  },
  {
    id: 'search-grounding',
    shortTitle: 'Google Search Grounding',
    title: '查證最新 google-genai SDK 快取最低門檻並附來源',
    badge: '原生工具 · 1 輪往返',
    toolKind: 'google_search',
    prompt: '請查證 Google Gemini API 官方文件目前的 Context Caching 最低 Token 門檻（Gemini 2.5 與 3.x），並附上來源連結。',
    roundTrips: 1,
    roundTripNote: 'Google Search 由 Gemini 雲端伺服器自動代為搜尋並整合 grounding_metadata，開發者只需呼叫 1 次 API。',
    description:
      '展示原生 GoogleSearch Grounding 如何免除自行串接爬蟲或搜尋 API，並回傳可點擊驗證的 webSearchQueries 與 groundingChunks。',
    breakItContextNote:
      '雖然單輪 Google Search 由雲端一次完成，但若後續要把該回應接續進入多輪對話／工具呼叫且漏傳 rawModelContent，仍會觸發同樣的 400 簽章錯誤。',
    steps: [
      {
        stepNumber: 1,
        nodeId: 'user',
        phaseLabel: 'Request',
        directionBadge: 'Client → API',
        title: '啟用原生 googleSearch 工具',
        summary:
          '只需在 tools 宣告 googleSearch: {}，不需填寫複雜的 JSON Schema，也不需自建爬蟲服務。',
        packetTitle: 'search_request.json',
        packet: {
          model: 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: '請查證 Google Gemini API 官方文件目前的 Context Caching 最低 Token 門檻（Gemini 2.5 與 3.x），並附上來源連結。',
                },
              ],
            },
          ],
          tools: [{ googleSearch: {} }],
        },
      },
      {
        stepNumber: 2,
        nodeId: 'thinking',
        phaseLabel: 'Server Planning',
        directionBadge: 'Gemini 內部推理',
        title: '判斷需要聯網查證並改寫搜尋關鍵字',
        summary:
          '由於快取門檻屬於可能隨模型版本調整的即時規範，模型決定觸發 Google Search 並產生精準的英文檢索詞。',
        packetTitle: 'search_query_plan.json',
        packet: {
          role: 'model',
          internalAction: 'trigger_google_search',
          plannedQueries: [
            'Gemini API context caching minimum token count official docs',
            'Gemini 2.5 Flash context caching 2048 tokens implicit explicit',
          ],
        },
      },
      {
        stepNumber: 3,
        nodeId: 'tool-call',
        phaseLabel: 'Native Dispatch',
        directionBadge: 'Google 雲端內部',
        title: '由伺服器派發 Google Search（不退回 Client）',
        summary:
          '與 Function Calling 不同，這個呼叫不會中斷並交回瀏覽器或後端，而是直接在 Google 基礎設施內執行。',
        packetTitle: 'server_search_dispatch.json',
        packet: {
          host: 'google_managed_runtime',
          tool: 'google_search',
          webSearchQueries: [
            'Gemini API context caching minimum token count official docs',
            'Gemini 2.5 Flash context caching 2048 tokens implicit explicit',
          ],
        },
      },
      {
        stepNumber: 4,
        nodeId: 'external',
        phaseLabel: 'Web Retrieval',
        directionBadge: 'Google Search 索引',
        title: '檢索官方文件片段與 URL 中繼資料',
        summary:
          '取得官方 ai.google.dev 文件頁面的最新條文段落，作為模型生成答案的唯一事實依據（Grounding）。',
        packetTitle: 'retrieved_web_chunks.json',
        packet: {
          groundingChunks: [
            {
              web: {
                title: 'Context caching | Gemini API | Google AI for Developers',
                uri: 'https://ai.google.dev/gemini-api/docs/caching',
              },
            },
            {
              web: {
                title: 'Gemini models | Gemini API | Google AI for Developers',
                uri: 'https://ai.google.dev/gemini-api/docs/models',
              },
            },
          ],
        },
        groundingQueries: [
          'Gemini API context caching minimum token count official docs',
          'Gemini 2.5 Flash context caching 2048 tokens implicit explicit',
        ],
        groundingChunks: [
          {
            web: {
              title: 'Context caching | Gemini API | Google AI for Developers',
              uri: 'https://ai.google.dev/gemini-api/docs/caching',
            },
          },
          {
            web: {
              title: 'Gemini models | Gemini API | Google AI for Developers',
              uri: 'https://ai.google.dev/gemini-api/docs/models',
            },
          },
        ],
      },
      {
        stepNumber: 5,
        nodeId: 'tool-response',
        phaseLabel: 'Grounding Metadata',
        directionBadge: '雲端內部回填',
        title: '將引用來源封裝進 candidate.groundingMetadata',
        summary:
          '答案與來源結構一同隨同一次 API 回應送出；開發者應檢查 groundingChunks，把來源連結渲染到 UI 讓使用者覆核。',
        packetTitle: 'grounding_metadata.json',
        packet: {
          groundingMetadata: {
            webSearchQueries: [
              'Gemini API context caching minimum token count official docs',
              'Gemini 2.5 Flash context caching 2048 tokens implicit explicit',
            ],
            groundingChunks: [
              {
                web: {
                  title: 'Context caching | Gemini API | Google AI for Developers',
                  uri: 'https://ai.google.dev/gemini-api/docs/caching',
                },
              },
              {
                web: {
                  title: 'Gemini models | Gemini API | Google AI for Developers',
                  uri: 'https://ai.google.dev/gemini-api/docs/models',
                },
              },
            ],
          },
        },
        groundingQueries: [
          'Gemini API context caching minimum token count official docs',
          'Gemini 2.5 Flash context caching 2048 tokens implicit explicit',
        ],
        groundingChunks: [
          {
            web: {
              title: 'Context caching | Gemini API | Google AI for Developers',
              uri: 'https://ai.google.dev/gemini-api/docs/caching',
            },
          },
          {
            web: {
              title: 'Gemini models | Gemini API | Google AI for Developers',
              uri: 'https://ai.google.dev/gemini-api/docs/models',
            },
          },
        ],
      },
      {
        stepNumber: 6,
        nodeId: 'final',
        phaseLabel: 'Response (1 Round-Trip)',
        directionBadge: 'API → Client',
        title: '回傳附帶可查證引用的答案',
        summary:
          '單次往返完成查證與引用整合；在 Mock 模式顯示模擬來源，切至 Live Mode 可直接查證當下最新官方文件。',
        packetTitle: 'search_final_response.json',
        packet: {
          text:
            '依據 Gemini API 官方文件說明（模擬摘要，請於 Live Mode 查證最新變動）：\n' +
            '- Gemini 2.5 Flash / 2.5 Pro：Context Caching 最低門檻為 2,048 tokens。\n' +
            '- Gemini 3.x 對照系列：常見教學基線為 4,096 tokens。\n' +
            '實際計費與門檻仍應以 Google AI for Developers 官方最新公告頁面為準。',
          finishReason: 'STOP',
          usageMetadata: {
            promptTokenCount: 48,
            candidatesTokenCount: 112,
            totalTokenCount: 160,
          },
        },
        groundingQueries: [
          'Gemini API context caching minimum token count official docs',
          'Gemini 2.5 Flash context caching 2048 tokens implicit explicit',
        ],
        groundingChunks: [
          {
            web: {
              title: 'Context caching | Gemini API | Google AI for Developers',
              uri: 'https://ai.google.dev/gemini-api/docs/caching',
            },
          },
          {
            web: {
              title: 'Gemini models | Gemini API | Google AI for Developers',
              uri: 'https://ai.google.dev/gemini-api/docs/models',
            },
          },
        ],
      },
    ],
    brokenStep5: {
      packetTitle: 'followup_missing_signature_400.json',
      summary:
        '延伸故障模擬：若你將帶有 thoughtSignature 的模型回應接續至下一輪（Turn 2）卻刪除了 rawModelContent / signature，後端同樣會拒絕請求。',
      packet: {
        error: {
          code: 400,
          status: 'INVALID_ARGUMENT',
          message:
            'Missing thought_signature in model content part while continuing tool-assisted conversation.',
          details: [
            {
              reason: 'MISSING_THOUGHT_SIGNATURE',
              hint: '請原樣保留 response.candidates[0].content，不要僅抽取 response.text 重組歷史訊息。',
            },
          ],
        },
      },
    },
    pythonTitle: 'ch4_google_search_grounding.py',
    pythonSnippet: `from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="請查證 Gemini API 目前 Context Caching 最低 Token 門檻並附上官方來源。",
    config=types.GenerateContentConfig(
        tools=[types.Tool(google_search=types.GoogleSearch())],
    ),
)

print(response.text)

# 讀取 grounding_metadata 並渲染可點擊的來源連結
metadata = response.candidates[0].grounding_metadata
if metadata:
    print("\\n[搜尋查詢]", metadata.web_search_queries)
    for chunk in metadata.grounding_chunks or []:
        if chunk.web:
            print(f"- {chunk.web.title}: {chunk.web.uri}")`,
  },
  {
    id: 'code-execution',
    shortTitle: 'Code Execution 沙盒',
    title: '模擬 10,000 次蒙地卡羅投資報酬分佈',
    badge: '原生沙盒 · 1 輪往返',
    toolKind: 'code_execution',
    prompt: '使用 Python 執行 10,000 次蒙地卡羅模擬：初始資金 NT$100,000，年化平均報酬 7%、標準差 15%，投資 5 年，輸出中位數、P10、P90 與獲利機率。',
    roundTrips: 1,
    roundTripNote: '模型自動撰寫 Python 並在雲端隔離沙盒執行，回傳 executableCode、codeExecutionResult 與文字解讀。',
    description:
      '避免讓語言模型「心算」統計與隨機模擬，改用原生 CodeExecution 沙盒跑真 Python，大幅降低數值幻覺。',
    breakItContextNote:
      '單輪 Code Execution 由雲端完成，但若之後要把此回合接進多輪代理流程卻丟棄 rawModelContent / thoughtSignature，仍會觸發 HTTP 400。',
    steps: [
      {
        stepNumber: 1,
        nodeId: 'user',
        phaseLabel: 'Request',
        directionBadge: 'Client → API',
        title: '宣告原生 codeExecution 沙盒工具',
        summary:
          '傳入 tools: [{ codeExecution: {} }]，授權 Gemini 在雲端安全沙盒撰寫並執行 Python 腳本。',
        packetTitle: 'code_exec_request.json',
        packet: {
          model: 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: '使用 Python 執行 10,000 次蒙地卡羅模擬：初始資金 NT$100,000，年化平均報酬 7%、標準差 15%，投資 5 年，輸出中位數、P10、P90 與獲利機率。',
                },
              ],
            },
          ],
          tools: [{ codeExecution: {} }],
        },
      },
      {
        stepNumber: 2,
        nodeId: 'thinking',
        phaseLabel: 'Model Planning',
        directionBadge: 'Gemini 內部推理',
        title: '決定以 numpy 進行向量化隨機模擬',
        summary:
          '模型認知 10,000 次隨機抽樣無法靠文字機率猜測，決定產生含固定 seed 的 numpy 蒙地卡羅程式。',
        packetTitle: 'code_plan.json',
        packet: {
          role: 'model',
          strategy: 'vectorized_monte_carlo_numpy',
          parameters: {
            initial_capital_twd: 100000,
            mean_annual_return: 0.07,
            std_annual_return: 0.15,
            years: 5,
            trials: 10000,
            seed: 42,
          },
        },
      },
      {
        stepNumber: 3,
        nodeId: 'tool-call',
        phaseLabel: 'executableCode Part',
        directionBadge: 'Gemini → 沙盒',
        title: '生成可審計的 Python 程式碼',
        summary:
          '回應封包中的 executableCode part 會保留完整程式碼，方便開發者在 UI 或日誌中做程式碼稽核。',
        packetTitle: 'executable_code_part.json',
        packet: {
          executableCode: {
            language: 'PYTHON',
            code:
              'import numpy as np\n' +
              'rng = np.random.default_rng(42)\n' +
              'returns = rng.normal(loc=0.07, scale=0.15, size=(10000, 5))\n' +
              'final_values = 100000 * np.prod(1 + returns, axis=1)\n' +
              'p10, median, p90 = np.percentile(final_values, [10, 50, 90])\n' +
              'win_rate = np.mean(final_values > 100000) * 100\n' +
              'print(f"Median: {median:,.0f} TWD")\n' +
              'print(f"P10:    {p10:,.0f} TWD")\n' +
              'print(f"P90:    {p90:,.0f} TWD")\n' +
              'print(f"Prob(>100k): {win_rate:.1f}%")',
          },
        },
        codePreview:
          'import numpy as np\n' +
          'rng = np.random.default_rng(42)\n' +
          'returns = rng.normal(loc=0.07, scale=0.15, size=(10000, 5))\n' +
          'final_values = 100000 * np.prod(1 + returns, axis=1)\n' +
          'p10, median, p90 = np.percentile(final_values, [10, 50, 90])\n' +
          'win_rate = np.mean(final_values > 100000) * 100\n' +
          'print(f"Median: {median:,.0f} TWD")\n' +
          'print(f"P10:    {p10:,.0f} TWD")\n' +
          'print(f"P90:    {p90:,.0f} TWD")\n' +
          'print(f"Prob(>100k): {win_rate:.1f}%")',
      },
      {
        stepNumber: 4,
        nodeId: 'external',
        phaseLabel: 'Sandbox Run',
        directionBadge: 'Google 隔離容器',
        title: '於無網路隔離沙盒執行 Python',
        summary:
          'Google 託管容器在毫秒級執行 numpy 模擬並擷取 stdout；不會存取你的本機檔案或外部網路。',
        packetTitle: 'sandbox_execution.json',
        packet: {
          sandboxStatus: 'OUTCOME_OK',
          networkAccess: false,
          executionTimeMs: 42,
          stdout:
            'Median: 134,145 TWD\n' +
            'P10:    87,275 TWD\n' +
            'P90:    206,190 TWD\n' +
            'Prob(>100k): 80.9%',
        },
        stdout:
          'Median: 134,145 TWD\n' +
          'P10:    87,275 TWD\n' +
          'P90:    206,190 TWD\n' +
          'Prob(>100k): 80.9%',
      },
      {
        stepNumber: 5,
        nodeId: 'tool-response',
        phaseLabel: 'codeExecutionResult',
        directionBadge: '沙盒 → Gemini',
        title: '回傳 OUTCOME_OK 與 stdout 摘要',
        summary:
          '執行結果以 codeExecutionResult part 回填至模型上下文，確保後續自然語言摘要完全忠於真實運算值。',
        packetTitle: 'code_execution_result.json',
        packet: {
          codeExecutionResult: {
            outcome: 'OUTCOME_OK',
            output:
              'Median: 134,145 TWD\n' +
              'P10:    87,275 TWD\n' +
              'P90:    206,190 TWD\n' +
              'Prob(>100k): 80.9%\n',
          },
        },
        stdout:
          'Median: 134,145 TWD\n' +
          'P10:    87,275 TWD\n' +
          'P90:    206,190 TWD\n' +
          'Prob(>100k): 80.9%',
      },
      {
        stepNumber: 6,
        nodeId: 'final',
        phaseLabel: 'Response (1 Round-Trip)',
        directionBadge: 'API → Client',
        title: '結合真實 stdout 輸出風險分佈解讀',
        summary:
          '模型根據沙盒 stdout 解釋中位數與尾端風險，同時提供完整程式碼與結果供團隊重現。',
        packetTitle: 'code_exec_final_response.json',
        packet: {
          text:
            '10,000 次蒙地卡羅模擬結果（初始 NT$100,000，年化 7% ± 15%，5 年）：\n' +
            '- 中位數（P50）：約 NT$134,145\n' +
            '- 保守下界（P10）：約 NT$87,275（仍存在約 19.1% 虧損風險）\n' +
            '- 樂觀上界（P90）：約 NT$206,190\n' +
            '- 5 年後高於本金機率：約 80.9%',
          finishReason: 'STOP',
          usageMetadata: {
            promptTokenCount: 64,
            candidatesTokenCount: 288,
            totalTokenCount: 352,
          },
        },
        stdout:
          'Median: 134,145 TWD\n' +
          'P10:    87,275 TWD\n' +
          'P90:    206,190 TWD\n' +
          'Prob(>100k): 80.9%',
      },
    ],
    brokenStep5: {
      packetTitle: 'followup_missing_signature_400.json',
      summary:
        '延伸故障模擬：若多輪流程遺漏先前 candidate 的 rawModelContent / thoughtSignature，後續 API 呼叫同樣會回傳 400 INVALID_ARGUMENT。',
      packet: {
        error: {
          code: 400,
          status: 'INVALID_ARGUMENT',
          message:
            'Function / tool continuation is missing thought_signature in raw model content.',
          details: [
            {
              reason: 'MISSING_THOUGHT_SIGNATURE',
              hint: '請原樣傳遞 response.candidates[0].content，確保簽章鏈完整。',
            },
          ],
        },
      },
    },
    pythonTitle: 'ch4_code_execution.py',
    pythonSnippet: `from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=(
        "使用 Python 執行 10,000 次蒙地卡羅模擬：初始資金 NT$100,000，"
        "年化平均報酬 7%、標準差 15%，投資 5 年，輸出中位數、P10、P90 與獲利機率。"
    ),
    config=types.GenerateContentConfig(
        tools=[types.Tool(code_execution=types.CodeExecution())],
    ),
)

for part in response.candidates[0].content.parts:
    if part.executable_code:
        print("[CODE]\\n", part.executable_code.code)
    if part.code_execution_result:
        print("[STDOUT]\\n", part.code_execution_result.output)
    if part.text:
        print("[ANSWER]\\n", part.text)`,
  },
];

export function getCh4Scenario(id: string): Ch4Scenario {
  return CH4_SCENARIOS.find((s) => s.id === id) ?? CH4_SCENARIOS[0];
}
