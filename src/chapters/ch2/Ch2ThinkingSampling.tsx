import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Coins,
  Cpu,
  Scissors,
  ShieldCheck,
  Stack,
  Thermometer,
  Warning,
} from '@phosphor-icons/react';
import { ChapterHeader } from '../../components/common/ChapterHeader';
import { ChapterNotesPanel } from '../../components/common/ChapterNotesPanel';
import { CodeSnippetBox } from '../../components/common/CodeSnippetBox';
import { CHAPTER_MAP } from '../../config/curriculum';
import { DetectiveInterrogationLab } from './DetectiveInterrogationLab';

const SAMPLING_CARDS = [
  {
    param: 'system_instruction',
    title: '角色邊界與防幻覺規範',
    role: '最高優先級指令層',
    icon: ShieldCheck,
    tone: 'text-info border-info/35 bg-info/10',
    points: [
      '獨立於對話內容，鎖定語氣、禁止臆測規則與輸出結構。',
      '一旦移除，即便 temperature 設低，模型仍可能偏離專業視角。',
    ],
  },
  {
    param: 'temperature',
    title: 'Logits 機率平坦化係數',
    role: '範圍 0.0 – 2.0',
    icon: Thermometer,
    tone: 'text-warning border-warning/35 bg-warning/10',
    points: [
      '接近 0.0：放大高機率候選詞，適合事實問答、推理與 JSON 抽取。',
      '≥ 1.5：過度平坦化機率分佈，低機率詞竄出導致嚴重幻覺與離題。',
    ],
  },
  {
    param: 'top_p',
    title: 'Nucleus 累積機率截斷',
    role: '範圍 0.1 – 1.0',
    icon: Stack,
    tone: 'text-accent border-accent/35 bg-accent/10',
    points: [
      '僅保留累積機率前 P% 的候選詞池，再從中抽樣下一個 Token。',
      '實務原則：通常「只調 temperature 或只調 top_p」，避免雙重截斷失真。',
    ],
  },
  {
    param: 'max_output_tokens',
    title: '輸出長度硬上限',
    role: '含最終輸出（注意思考 Token 預算）',
    icon: Scissors,
    tone: 'text-danger border-danger/35 bg-danger/10',
    points: [
      '設得太小（如 < 256）會強制觸發 finishReason: MAX_TOKENS 截斷。',
      '截斷在結構化輸出或推理長文中會直接導致 JSON 壞掉或結論消失。',
    ],
  },
];

const INTERACTION_MATRIX = [
  {
    scenario: '刑事推理 / RAG 證據問答',
    system: '嚴格鎖定「僅依證據回答」',
    temp: '0.0 – 0.3',
    topP: '0.85 – 0.9',
    maxTok: '≥ 1024',
    result: '穩定高嚴謹度、最低幻覺風險',
    tone: 'text-accent',
  },
  {
    scenario: 'JSON 結構化抽取',
    system: '定義欄位規範 + Pydantic Schema',
    temp: '0.0 – 0.2',
    topP: '0.9',
    maxTok: '≥ 512',
    result: '穩定解析不炸裂（見 CH 03）',
    tone: 'text-info',
  },
  {
    scenario: '行銷文案 / 腦力激盪',
    system: '設定受眾與品牌語氣',
    temp: '0.8 – 1.1',
    topP: '0.95',
    maxTok: '1024 – 2048',
    result: '保有創意多樣性且語意流暢',
    tone: 'text-warning',
  },
  {
    scenario: '高危反例（踩雷組合）',
    system: '未填寫 / 拔除',
    temp: '1.5 – 2.0',
    topP: '1.0',
    maxTok: '< 256',
    result: '人設崩壞 + 嚴重臆測 + 回應腰斬',
    tone: 'text-danger',
  },
];

const THINKING_COMPARISON_SNIPPET = `from google import genai
from google.genai import types

client = genai.Client()

# Gemini 2.5：使用精細整數 thinking_budget
res_25 = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="比較快取儲存費與重複輸入 Token 費用的損益平衡點。",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(
            thinking_budget=2048,   # 0=關閉；-1=交由模型動態決定
            include_thoughts=True,  # 回傳可閱讀的 Thought Summary
        ),
    ),
)

# 多輪對話 / Function Calling：務必原樣保留 content（含 thoughtSignature）
for part in res_25.candidates[0].content.parts:
    if getattr(part, "thought", False):
        print("[THOUGHT]", part.text)
    elif part.text:
        print("[FINAL]", part.text)

# Gemini 3.x 對照：改採 thinking_level（LOW / MEDIUM / HIGH）
# config=types.GenerateContentConfig(
#     thinking_config=types.ThinkingConfig(
#         thinking_level="HIGH",
#         include_thoughts=True,
#     )
# )`;

export function Ch2ThinkingSampling({ onNavigate }: { onNavigate: (hash: string) => void }) {
  return (
    <div className="space-y-8">
      <ChapterHeader chapter={CHAPTER_MAP.ch2} />

      {/* Section 1: Sampling Parameters */}
      <section id="ch2-sampling" className="scroll-mt-24 space-y-5">
        <div className="space-y-1.5">
          <span className="font-mono text-xs font-semibold tracking-wider text-info uppercase">
            Unit 2.1
          </span>
          <h2 className="font-mono text-xl font-bold text-fg">
            取樣參數與系統指令交互作用
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            大型語言模型在每個生成步驟會先產出候選詞的機率分佈（logits），再透過取樣參數決定「怎麼挑下一個詞」。理解參數間的因果關係，才能同時兼顧穩定性與創意。
          </p>
        </div>

        {/* 4 Breakdown Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SAMPLING_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.param}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <code className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-bold text-fg">
                      {card.param}
                    </code>
                    <h3 className="text-sm font-semibold text-fg">{card.title}</h3>
                  </div>
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${card.tone}`}
                  >
                    <Icon size={18} weight="duotone" aria-hidden="true" />
                  </span>
                </div>
                <p className="font-mono text-[11px] text-fg-muted">{card.role}</p>
                <ul className="space-y-1.5 border-t border-border/70 pt-3 text-xs leading-relaxed text-fg">
                  {card.points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-info" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        {/* Interaction Matrix Table */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="border-b border-border bg-muted/60 px-5 py-3">
            <h3 className="font-mono text-xs font-semibold tracking-wider text-fg uppercase">
              實務參數交互矩陣（常見組合與後果）
            </h3>
          </div>
          <div className="custom-scroll overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-border/80 bg-surface/60 font-mono text-[11px] text-fg-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">應用情境</th>
                  <th className="px-4 py-3 font-semibold">system_instruction</th>
                  <th className="px-4 py-3 font-semibold">temperature</th>
                  <th className="px-4 py-3 font-semibold">top_p</th>
                  <th className="px-4 py-3 font-semibold">max_output_tokens</th>
                  <th className="px-4 py-3 font-semibold">預期表現</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {INTERACTION_MATRIX.map((row) => (
                  <tr key={row.scenario} className="transition-colors hover:bg-muted/35">
                    <td className="px-4 py-3 font-medium text-fg">{row.scenario}</td>
                    <td className="px-4 py-3 text-fg-muted">{row.system}</td>
                    <td className="px-4 py-3 font-mono text-fg">{row.temp}</td>
                    <td className="px-4 py-3 font-mono text-fg">{row.topP}</td>
                    <td className="px-4 py-3 font-mono text-fg">{row.maxTok}</td>
                    <td className={`px-4 py-3 font-semibold ${row.tone}`}>{row.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2: ThinkingConfig Mechanics */}
      <section id="ch2-thinking" className="scroll-mt-24 space-y-5">
        <div className="space-y-1.5">
          <span className="font-mono text-xs font-semibold tracking-wider text-thinking uppercase">
            Unit 2.2
          </span>
          <h2 className="font-mono text-xl font-bold text-fg">
            ThinkingConfig 思考預算機制
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            Gemini 2.5 與 3.x 皆支援先在內部展開推理鏈再給出最終回答。但思考過程並非免費：它直接影響延遲、輸出 Token 帳單與多輪狀態連續性。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2.5 rounded-2xl border border-thinking/35 bg-card p-5">
            <div className="flex items-center gap-2 text-thinking">
              <Brain size={20} weight="duotone" aria-hidden="true" />
              <h3 className="font-mono text-sm font-bold text-fg">
                thinking_budget 與 include_thoughts
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-fg-muted">
              設為 <code className="font-mono text-thinking">0</code> 可關閉推理換取最低延遲；設為正整數限制最大思考量；開啟{' '}
              <code className="font-mono text-thinking">include_thoughts=True</code> 即可從回應的{' '}
              <code className="font-mono text-fg">part.thought == True</code> 讀取摘要。
            </p>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-warning/35 bg-card p-5">
            <div className="flex items-center gap-2 text-warning">
              <Coins size={20} weight="duotone" aria-hidden="true" />
              <h3 className="font-mono text-sm font-bold text-fg">
                思考 Token 計入輸出計費
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-fg-muted">
              <code className="font-mono text-warning">thoughtsTokenCount</code> 會以較貴的{' '}
              <strong className="text-fg">Output Token 費率</strong>計費（非 Input 費率！）。簡單分類或摘要任務應主動下調或關閉思考預算。
            </p>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-info/35 bg-card p-5">
            <div className="flex items-center gap-2 text-info">
              <Cpu size={20} weight="duotone" aria-hidden="true" />
              <h3 className="font-mono text-sm font-bold text-fg">
                保留 thoughtSignature
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-fg-muted">
              在多輪對話或 Function Calling 回傳時，必須將{' '}
              <code className="font-mono text-info">candidates[0].content</code> 連同{' '}
              <code className="font-mono text-fg">thoughtSignature</code> 原樣附回歷史紀錄，避免模型遺失推理脈絡或報錯。
            </p>
          </div>
        </div>

        {/* Gemini 2.5 vs 3.x Comparison Table */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/60 px-5 py-3">
            <h3 className="font-mono text-xs font-semibold tracking-wider text-fg uppercase">
              世代差異對照：Gemini 2.5 vs. Gemini 3.x
            </h3>
            <span className="inline-flex items-center gap-1 text-[11px] text-warning">
              <Warning size={13} weight="fill" aria-hidden="true" />
              勿混用參數名稱
            </span>
          </div>
          <div className="custom-scroll overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-border/80 bg-surface/60 font-mono text-[11px] text-fg-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">比較項目</th>
                  <th className="px-4 py-3 font-semibold text-accent">
                    Gemini 2.5（Flash / Pro 穩定版）
                  </th>
                  <th className="px-4 py-3 font-semibold text-thinking">
                    Gemini 3.x（新世代對照）
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                <tr>
                  <td className="px-4 py-3 font-medium text-fg">Thinking 控制參數</td>
                  <td className="px-4 py-3 font-mono text-accent">
                    thinking_budget（0 – 24,576 或 -1）
                  </td>
                  <td className="px-4 py-3 font-mono text-thinking">
                    thinking_level=&quot;LOW&quot; | &quot;MEDIUM&quot; | &quot;HIGH&quot;
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-fg">關閉思考方式</td>
                  <td className="px-4 py-3 text-fg-muted">明確設定 thinking_budget=0（Flash）</td>
                  <td className="px-4 py-3 text-fg-muted">選用最低檔位 &quot;LOW&quot; 由模型調節</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-fg">Thought 摘要開關</td>
                  <td className="px-4 py-3 font-mono text-fg">include_thoughts=True</td>
                  <td className="px-4 py-3 font-mono text-fg">include_thoughts=True</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-fg">計費與簽章機制</td>
                  <td className="px-4 py-3 text-fg-muted">
                    計入 Output Tokens・須保留 thoughtSignature
                  </td>
                  <td className="px-4 py-3 text-fg-muted">
                    計入 Output Tokens・須保留 thoughtSignature
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-fg">課程建議用途</td>
                  <td className="px-4 py-3 text-fg">正式專案預設主力與本實驗室 Live 實測</td>
                  <td className="px-4 py-3 text-fg-muted">遷移評估與跨世代對照參考</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <CodeSnippetBox
          title="ch2_thinking_comparison.py"
          code={THINKING_COMPARISON_SNIPPET}
          language="python"
          verifiedSdk
        />
      </section>

      {/* Section 3: Interactive Lab 2 */}
      <section id="ch2-detective-lab" className="scroll-mt-24 space-y-5">
        <div className="space-y-1.5">
          <span className="font-mono text-xs font-semibold tracking-wider text-accent uppercase">
            Unit 2.3 · 互動實驗 2
          </span>
          <h2 className="font-mono text-xl font-bold text-fg">
            互動實驗：AI 偵探審訊室
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            透過真實刑事／資安／品管三組物證卷宗，親手調整滑桿與啟動「故意搞壞」開關，立即看見參數如何主導思考摘要、證詞嚴謹度與 Token 帳單。
          </p>
        </div>

        <DetectiveInterrogationLab />
      </section>

      {/* Notes */}
      <ChapterNotesPanel chapterId="ch2" chapterLabel="CH 02" />

      {/* Prev / Next Navigation */}
      <nav
        aria-label="章節導覽"
        className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"
      >
        <button
          type="button"
          onClick={() => onNavigate('#ch1')}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:border-info/50 hover:text-info"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>上一章：CH 01 生態系分工與連動</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('#ch3')}
          className="inline-flex items-center gap-2 rounded-xl border border-accent/50 bg-accent/15 px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/25"
        >
          <span>下一章：CH 03 結構化輸出與多模態</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
