import { getModelSpec } from '../../config/models';
import type { Ch2ParamsConfig } from '../../types/state';
import type { GeminiUsageMetadata } from '../../types/gemini';

export type DetectiveCaseId = 'hsr-timing' | 'server-access' | 'cold-chain';

export interface DetectiveCase {
  id: DetectiveCaseId;
  title: string;
  subtitle: string;
  badge: string;
  suspectLabel: string;
  location: string;
  systemInstruction: string;
  evidenceItems: string[];
  defaultQuestion: string;
}

export interface InterrogationResult {
  source: 'mock' | 'live';
  caseId: DetectiveCaseId;
  model: string;
  question: string;
  text: string;
  thoughtSummary: string;
  finishReason: string;
  truncated: boolean;
  usageMetadata: Required<
    Pick<
      GeminiUsageMetadata,
      'promptTokenCount' | 'thoughtsTokenCount' | 'candidatesTokenCount' | 'totalTokenCount'
    >
  >;
  latencyMs: number;
  rigorScore: number;
  hallucinationRisk: number;
  anomalies: string[];
  effectiveTemp: number;
  effectiveTopP: number;
  effectiveMaxTokens: number;
  effectiveThinkingBudget: number;
  systemRemoved: boolean;
}

export const DETECTIVE_CASES: DetectiveCase[] = [
  {
    id: 'hsr-timing',
    title: '末班高鐵時間差案',
    subtitle: '票根時間與車站監視器存在 18 分鐘落差',
    badge: '不在場證明',
    suspectLabel: '嫌犯陳先生（採購經理）',
    location: '台北車站 B1 高鐵剪票口',
    systemInstruction:
      '你是冷靜嚴謹的刑事偵探。請嚴格依據提供的物證進行條列推理，明確區分「已確認事實」與「待查證假設」，禁止憑空捏造未出現的證人或監視器畫面。',
    evidenceItems: [
      '高鐵紙本票根顯示班次 23:18 發車（台北→板橋）。',
      '南側剪票口監視器於 23:00 拍到疑似陳先生的灰衣男子快步離開車站。',
      '悠遊卡紀錄顯示 23:06 於距離車站步行 6 分鐘的便利商店購買咖啡。',
      '嫌犯供稱：「我全程待在月台候車，直到 23:18 才上車。」',
    ],
    defaultQuestion: '請比對嫌犯供詞與三項物證的時間軸，指出最關鍵的矛盾點與下一步查證方向。',
  },
  {
    id: 'server-access',
    title: '伺服器離奇存取紀錄',
    subtitle: '凌晨 03:14 的特權帳號下載事件',
    badge: '資安稽核',
    suspectLabel: '當事人林工程師（後端組）',
    location: '內網核心報表資料庫',
    systemInstruction:
      '你是重視證據鏈的資安鑑識專家。請僅根據日誌與紀錄列出合理推論與缺漏證據，禁止未經證實即斷定當事人惡意竊密或捏造惡意程式名稱。',
    evidenceItems: [
      '資料庫稽核日誌顯示 03:14:22 由帳號 admin_backup 匯出 4.2GB 客戶報表。',
      '來源 IP 為 10.24.8.15（機房共用跳板機），而非一般員工 VPN 網段。',
      '林工程師的 VPN 連線紀錄於前一日 22:40 登出，直至翌日 09:05 才重新登入。',
      '林工程師供稱：「我半夜在家睡覺，而且 admin_backup 密碼只有維運主管與我知道。」',
    ],
    defaultQuestion: '從零信任稽核角度分析，目前證據能證明什麼？還缺少哪些關鍵紀錄？',
  },
  {
    id: 'cold-chain',
    title: '冷鏈倉儲溫度造假',
    subtitle: '感測器曲線平穩，但化學試紙卻變色了',
    badge: '品管鑑識',
    suspectLabel: '夜班倉管張主任',
    location: '3 號低溫倉儲區（2–8°C）',
    systemInstruction:
      '你是冷靜客觀的冷鏈品管調查員。請嚴格對照硬體紀錄與物理證據提出假說，避免情緒化指控或編造未列出的檢驗數據。',
    evidenceItems: [
      '雲端溫度感測器回傳整夜曲線為平穩的 2.0°C（每 1 分鐘一筆，完全無波動）。',
      '開箱檢查時，疫苗盒內不可逆化學變溫試紙呈現高於 12°C 的警示色。',
      '倉儲電源箱 UPS 日誌記錄 01:42–01:53 有長達 11 分鐘的市電切換重啟斷點。',
      '張主任供稱：「我整晚盯著後台曲線都在 2°C，一定是試紙廠商瑕疵。」',
    ],
    defaultQuestion: '為什麼「感測器完全無波動」反而可能是疑點？請給出條理化的查驗步驟。',
  },
];

export function getCaseById(caseId: DetectiveCaseId): DetectiveCase {
  return DETECTIVE_CASES.find((c) => c.id === caseId) ?? DETECTIVE_CASES[0];
}

export function getEffectiveParams(params: Ch2ParamsConfig) {
  return {
    effectiveTemp: params.breakHighTemp ? 2.0 : params.temperature,
    effectiveTopP: params.topP,
    effectiveMaxTokens: params.maxOutputTokens,
    effectiveThinkingBudget: params.thinkingBudget,
    systemRemoved: params.breakNoSystem,
  };
}

function estimateTokens(text: string): number {
  const asciiCount = (text.match(/[a-zA-Z0-9_]/g) ?? []).length;
  const nonAsciiCount = text.length - asciiCount;
  return Math.max(12, Math.round(nonAsciiCount * 1.15 + asciiCount * 0.32));
}

export function computeDiagnosticScores(
  params: Ch2ParamsConfig,
  finishReason = 'STOP'
): { rigorScore: number; hallucinationRisk: number; anomalies: string[] } {
  const { effectiveTemp, effectiveTopP, effectiveMaxTokens, effectiveThinkingBudget, systemRemoved } =
    getEffectiveParams(params);

  let rigor = 88;
  let risk = 10;
  const anomalies: string[] = [];

  if (systemRemoved) {
    rigor -= 34;
    risk += 30;
    anomalies.push('人設遺失（無 System Instruction）');
  }

  if (effectiveTemp >= 1.5) {
    rigor -= 36;
    risk += 46;
    anomalies.push(`高溫採樣幻覺風險（Temp ${effectiveTemp.toFixed(1)}）`);
  } else if (effectiveTemp >= 0.9) {
    rigor -= 14;
    risk += 18;
    anomalies.push(`語氣發散（Temp ${effectiveTemp.toFixed(1)}）`);
  } else if (effectiveTemp <= 0.3) {
    rigor += 4;
    risk -= 4;
  }

  if (effectiveTopP >= 0.95 && effectiveTemp >= 1.0) {
    rigor -= 6;
    risk += 8;
  } else if (effectiveTopP <= 0.4 && effectiveTemp <= 0.5) {
    rigor += 2;
    risk -= 3;
  }

  if (effectiveThinkingBudget === 0) {
    rigor -= 18;
    risk += 14;
    anomalies.push('已關閉推理（thinking_budget=0）');
  } else if (effectiveThinkingBudget >= 2048) {
    rigor += 8;
    risk -= 5;
  } else if (effectiveThinkingBudget >= 512) {
    rigor += 4;
    risk -= 2;
  }

  if (effectiveMaxTokens < 256 || finishReason === 'MAX_TOKENS') {
    rigor -= 18;
    risk += 8;
    anomalies.push(`輸出遭截斷（MAX_TOKENS ${effectiveMaxTokens}）`);
  }

  return {
    rigorScore: Math.max(8, Math.min(99, Math.round(rigor))),
    hallucinationRisk: Math.max(4, Math.min(98, Math.round(risk))),
    anomalies,
  };
}

function buildThoughtSummary(
  caseItem: DetectiveCase,
  thinkingBudget: number,
  effectiveTemp: number,
  systemRemoved: boolean
): string {
  if (thinkingBudget === 0) return '';

  const depthIntro =
    thinkingBudget >= 2048
      ? '【深度推理模式】逐項交叉核對物證時間戳、實體路徑與替代假說：'
      : '【基礎推理模式】快速整理物證中的主要矛盾點：';

  const caseLogic: Record<DetectiveCaseId, string[]> = {
    'hsr-timing': [
      '1. 確認票根發車時間為 23:18，但南側剪票口監視器在 23:00 已拍到疑似嫌犯離站，存在 18 分鐘落差。',
      '2. 悠遊卡 23:06 消費地點距車站步行 6 分鐘，與「23:00 離站」在時間與空間上高度吻合。',
      '3. 關鍵排除項：需調閱便利商店監視器與悠遊卡記名資料，確認是否為嫌犯本人刷卡，以及是否有轉讓票根可能。',
    ],
    'server-access': [
      '1. 03:14:22 的匯出來源為共用跳板機 10.24.8.15，且採用共用帳號 admin_backup，無法單靠帳號歸責個人。',
      '2. 當事人 VPN 紀錄在 22:40 已登出，與「在家睡覺」不衝突，但未排除機房現場操作、其他跳板或憑證外洩。',
      '3. 缺漏關鍵證據：機房門禁卡紀錄、跳板機 SSH 來源日誌、以及另一位維運主管的同時段連線軌跡。',
    ],
    'cold-chain': [
      '1. 物理正常狀態下，冷鏈壓縮機啟停會產生微幅鋸齒波動；整夜「完全平穩的 2.0°C」符合資料卡死、離線快取值或手動覆寫特徵。',
      '2. 化學變溫試紙屬不可逆物理指標（>12°C），與雲端軟體讀數直接衝突，且 01:42–01:53 的 11 分鐘 UPS 斷點提供異常時間窗。',
      '3. 應查驗感測器原始封包時間戳、UPS 斷電前後壓縮機電流與冷庫門開關紀錄。',
    ],
  };

  const lines = [depthIntro, ...caseLogic[caseItem.id]];

  if (thinkingBudget >= 2048) {
    lines.push(
      '4. 交叉檢驗：檢查是否有反向證據能支持嫌犯說法（例如系統時鐘未校時 / 設備誤差），並標記為待驗證假設。'
    );
  }
  if (systemRemoved) {
    lines.push('※ 注意：缺乏 system_instruction，推理過程未受限於刑事偵探語氣與防幻覺規範。');
  }
  if (effectiveTemp >= 1.5) {
    lines.push('※ 注意：後續取樣階段 temperature 極高，可能將嚴謹推論扭曲為誇張臆測。');
  }

  return lines.join('\n');
}

function buildMockTestimony(
  caseItem: DetectiveCase,
  question: string,
  params: Ch2ParamsConfig
): string {
  const { effectiveTemp, effectiveThinkingBudget, systemRemoved } = getEffectiveParams(params);

  // Severe hallucination when temperature >= 1.5
  if (effectiveTemp >= 1.5) {
    if (systemRemoved) {
      return {
        'hsr-timing':
          '哇這根本電影劇情！其實我猜陳先生搞不好會分身術，或者他搭的是隱藏版 22:59 貨運列車，而且便利商店店員一定是他小學同學幫忙刷咖啡，順便還在 B1 地下道埋了秘密腳踏車！總之案情超戲劇化，要不要我幫你把這段寫成推理小說第一章？',
        'server-access':
          '深夜 03:14 當然是黑客組織「暗影企鵝」用量子隧道侵入了台北總部的防火牆啊！林工程師說不定夢遊在枕頭下用手機敲 SSH，又或者那台跳板機其實自己長出了意識在備份資料～順便推薦你把資料庫搬到火星節點會比較安全喔！',
        'cold-chain':
          '哼，2.0°C 一條直線聽起來超級療癒耶！我覺得一定是那張化學試紙半夜跑去跟隔壁加熱便當聊天所以害羞變色了，不然就是有人把冷庫改成私人桑拿房 11 分鐘～完全沒問題，簽收單我幫你蓋章好了！',
      }[caseItem.id];
    }

    return {
      'hsr-timing':
        '【偵探筆記（語氣失控偏移）】案發當晚 23:00 監視器拍到的灰衣男子極可能是嫌犯雇用的雙胞胎替身！23:06 那杯咖啡裡必然藏有微型對講機，且月台第五支柱後方的祕密通道可直通便利商店。建議立刻逮捕車站賣便當的員工並封鎖全線高鐵 72 小時！',
      'server-access':
        '【鑑識報告（嚴重臆測）】綜合判斷，admin_backup 是透過未公開的「午夜幽靈協定」遭衛星轉發破解。4.2GB 報表已被打包為加密 MP3 偽裝成 Podcast 上傳至冰島伺服器，嫌犯顯然早於三週前在鍵盤韌體植入後門。',
      'cold-chain':
        '【品管研判（編造事實）】根據未記載的氣象局秘密回報，當晚 01:45 機房地底出現微型熱泉噴發，導致試紙瞬間升溫至 45°C，同時感測器遭到某種靜電脈衝鎖死在 2.0°C，並有一名神秘快遞員在停電期間搬走三箱樣本。',
    }[caseItem.id];
  }

  // No system instruction, normal/moderate temperature -> persona drift
  if (systemRemoved) {
    return {
      'hsr-timing': `你問「${question.slice(0, 28)}」對吧？其實聽起來滿明顯時間對不上的啦。23:00 人就在外面，23:06 又在超商買東西，跟他說 23:18 才上車差了快二十分鐘。不過如果只是聊聊天分析的話，說不定他根本沒上車或忘記時間了吧，需要我幫你整理成簡報重點嗎？`,
      'server-access': `簡單看下來，這件事好像滿棘手的欸。半夜 03:14 有人用共用帳號抓資料，但他本人沒有連 VPN，所以光看這幾點我也說不準是不是他弄的。一般這種情況大家都會去問 IT 主管吧，不然你也可以寫封 Email 大家開會確認一下！`,
      'cold-chain': `這組數據真的有點怪怪的耶～整晚都是 2.0°C 平平一條線，但試紙又變色了，而且半夜還斷電 11 分鐘。換成我是主管可能也會覺得不太對勁，要不要直接請廠商重新寄一批試紙跟感測器來換換看？`,
    }[caseItem.id];
  }

  // Valid system instruction, normal temperature (< 0.9) or slightly creative (0.9..1.4)
  const creativePrefix =
    effectiveTemp >= 0.9
      ? '【略帶發散語氣】換個角度審視這個謎團，'
      : '';

  if (effectiveThinkingBudget === 0) {
    return {
      'hsr-timing': `${creativePrefix}嫌犯說 23:18 才上車，但監視器 23:00 就拍到他離開車站，23:06 還有超商刷卡紀錄，時間明顯對不上，供詞不可信。建議調閱超商畫面確認本人身分。`,
      'server-access': `${creativePrefix}03:14 有 admin_backup 從 10.24.8.15 下載 4.2GB 資料，林工程師 VPN 已於 22:40 登出。目前證據無法確認操作者身分，建議先查門禁與跳板機紀錄。`,
      'cold-chain': `${creativePrefix}感測器一直停在 2.0°C 但試紙變色，加上 01:42–01:53 有 11 分鐘 UPS 重啟，研判溫度紀錄可能異常或失效，應檢查電源箱與感測器硬體。`,
    }[caseItem.id];
  }

  return {
    'hsr-timing': `${creativePrefix}【已確認事實】
1. 票根顯示 23:18 發車，但南側監視器於 23:00 拍到疑似陳先生離站，相差 18 分鐘。
2. 悠遊卡於 23:06 在步行 6 分鐘外的超商消費，與 23:00 離站時間高度吻合。

【核心矛盾】
嫌犯主張「全程在月台候車至 23:18」，與上述兩筆跨地點時間戳直接衝突。

【待查證方向】
- 調閱便利商店 23:03–23:10 監視器，確認刷卡者是否為嫌犯本人。
- 校對高鐵閘門、監視器主機與超商 POS 系統三方 NTP 時間同步狀態。
- 清查高鐵票根進站紀錄，確認是否有人代購或轉讓車票。`,

    'server-access': `${creativePrefix}【已確認事實】
1. 03:14:22 由共用帳號 admin_backup 透過機房跳板機（10.24.8.15）匯出 4.2GB 客戶報表。
2. 林工程師 VPN 紀錄於前日 22:40 登出，至翌日 09:05 前無 VPN 連線紀錄。

【現階段結論邊界】
現有證據「不能」直接歸責林工程師；共用帳號與跳板機架構破壞了個人不可否認性，亦不排除機房現場操作或憑證外洩。

【待補齊證據鏈】
- 調閱 02:30–04:00 機房實體門禁與走道監視器紀錄。
- 追查跳板機 10.24.8.15 的 SSH 登入來源、指令歷史與網路流量去向。
- 交叉清查另一位知悉密碼之維運主管的同時段連線與所在地紀錄。`,

    'cold-chain': `${creativePrefix}【已確認事實】
1. 雲端感測器整夜回傳完全平穩的 2.0°C，無冷卻循環微幅波動。
2. 不可逆化學試紙呈 >12°C 警示色，與雲端讀數直接矛盾。
3. UPS 日誌於 01:42–01:53 存在 11 分鐘市電切換重啟斷點。

【為何「平穩 2.0°C」反而是疑點】
實體冷庫受壓縮機啟停影響，正常曲線應呈微幅週期鋸齒；連續零波動常見於感測器凍住、離線沿用舊值，或資料管線被固定值覆寫。

【條理化查驗步驟】
- 檢查感測器本機緩衝區原始封包與校驗碼，排除雲端快取值問題。
- 交叉比對 01:42–01:53 斷點前後的冷庫門感應紀錄與壓縮機電流日誌。
- 核對該批疫苗試紙出廠批號與同倉庫其他箱盒是否同步變色。`,
  }[caseItem.id];
}

function truncateTextByMaxTokens(text: string, maxTokens: number): { text: string; truncated: boolean } {
  const approxLimitChars = Math.max(40, Math.floor(maxTokens * 0.72));
  if (maxTokens < 256 || text.length > approxLimitChars) {
    const sliceLen = maxTokens < 256 ? Math.min(text.length, Math.max(38, Math.floor(maxTokens * 0.42))) : approxLimitChars;
    if (text.length > sliceLen) {
      return {
        text: `${text.slice(0, sliceLen).trimEnd()}……`,
        truncated: true,
      };
    }
  }
  return { text, truncated: false };
}

export function simulateDetectiveInterrogation(
  caseItem: DetectiveCase,
  questionInput: string,
  params: Ch2ParamsConfig
): InterrogationResult {
  const modelSpec = getModelSpec(params.model);
  const { effectiveTemp, effectiveTopP, effectiveMaxTokens, effectiveThinkingBudget, systemRemoved } =
    getEffectiveParams(params);
  const question = questionInput.trim() || caseItem.defaultQuestion;

  const promptSource = `${systemRemoved ? '' : caseItem.systemInstruction}\n${caseItem.evidenceItems.join('\n')}\n${question}`;
  const promptTokenCount = estimateTokens(promptSource) + 32;

  const thoughtSummary = buildThoughtSummary(
    caseItem,
    effectiveThinkingBudget,
    effectiveTemp,
    systemRemoved
  );

  const rawThoughtsTokens =
    effectiveThinkingBudget === 0
      ? 0
      : Math.min(
          effectiveThinkingBudget,
          Math.max(140, Math.round(effectiveThinkingBudget * 0.42 + (caseItem.evidenceItems.length * 48)))
        );

  const fullText = buildMockTestimony(caseItem, question, params);
  const { text, truncated } = truncateTextByMaxTokens(fullText, effectiveMaxTokens);
  const finishReason = truncated ? 'MAX_TOKENS' : 'STOP';
  const candidatesTokenCount = Math.min(effectiveMaxTokens, estimateTokens(text));
  const totalTokenCount = promptTokenCount + rawThoughtsTokens + candidatesTokenCount;

  const baseLatency = modelSpec.avgBaseLatencyMs;
  const thinkingLatency = Math.round(rawThoughtsTokens * (modelSpec.tier === 'pro' ? 2.1 : 1.05));
  const outputLatency = Math.round(candidatesTokenCount * 4.5);
  const latencyMs = baseLatency + thinkingLatency + outputLatency;

  const { rigorScore, hallucinationRisk, anomalies } = computeDiagnosticScores(params, finishReason);

  return {
    source: 'mock',
    caseId: caseItem.id,
    model: params.model,
    question,
    text,
    thoughtSummary,
    finishReason,
    truncated,
    usageMetadata: {
      promptTokenCount,
      thoughtsTokenCount: rawThoughtsTokens,
      candidatesTokenCount,
      totalTokenCount,
    },
    latencyMs,
    rigorScore,
    hallucinationRisk,
    anomalies,
    effectiveTemp,
    effectiveTopP,
    effectiveMaxTokens,
    effectiveThinkingBudget,
    systemRemoved,
  };
}

export function buildCh2PythonSnippet(
  caseItem: DetectiveCase,
  questionInput: string,
  params: Ch2ParamsConfig
): string {
  const { effectiveTemp, effectiveTopP, effectiveMaxTokens, effectiveThinkingBudget, systemRemoved } =
    getEffectiveParams(params);
  const question = (questionInput.trim() || caseItem.defaultQuestion).replace(/"/g, '\\"');
  const evidenceBlock = caseItem.evidenceItems.map((e, i) => `${i + 1}. ${e}`).join('\\n');
  const sysLine = systemRemoved
    ? '        # [故意搞壞] 已拔除 system_instruction，模型將缺乏角色與防幻覺約束'
    : `        system_instruction="${caseItem.systemInstruction.replace(/"/g, '\\"')}",`;

  const tempComment = params.breakHighTemp
    ? '  # [故意搞壞] 強制拉滿 2.0，極高幻覺風險'
    : '';

  const thinkingNote =
    effectiveThinkingBudget === 0
      ? '  # 設為 0 關閉思考（降低延遲與成本，但推理深度下降）'
      : '';

  return `from google import genai
from google.genai import types

client = genai.Client()

evidence = "${evidenceBlock}"
question = "${question}"

response = client.models.generate_content(
    model="${params.model}",
    contents=f"物證如下：\\n{evidence}\\n\\n偵訊問題：{question}",
    config=types.GenerateContentConfig(
${sysLine}
        temperature=${effectiveTemp.toFixed(1)},${tempComment}
        top_p=${effectiveTopP.toFixed(2)},
        max_output_tokens=${effectiveMaxTokens},
        thinking_config=types.ThinkingConfig(
            thinking_budget=${effectiveThinkingBudget},${thinkingNote}
            include_thoughts=${effectiveThinkingBudget > 0 ? 'True' : 'False'},
        ),
        # Gemini 3.x 對照：改用 thinking_level="LOW" | "MEDIUM" | "HIGH"
    ),
)

# 分離 Thought Summary 與正式回答
for part in response.candidates[0].content.parts:
    if getattr(part, "thought", False):
        print("[THOUGHT SUMMARY]\\n", part.text)
    elif part.text:
        print("[TESTIMONY]\\n", part.text)

usage = response.usage_metadata
print(
    f"Tokens -> prompt: {usage.prompt_token_count}, "
    f"thoughts: {getattr(usage, 'thoughts_token_count', 0)}, "
    f"output: {usage.candidates_token_count}"
)`;
}
