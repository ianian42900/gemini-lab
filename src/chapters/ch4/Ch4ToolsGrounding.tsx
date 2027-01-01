import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Code,
  Globe,
  ShieldWarning,
  Wrench,
} from '@phosphor-icons/react';
import { ChapterHeader } from '../../components/common/ChapterHeader';
import { ChapterNotesPanel } from '../../components/common/ChapterNotesPanel';
import { CodeSnippetBox } from '../../components/common/CodeSnippetBox';
import { ColabGuideCard } from '../../components/common/ColabGuideCard';
import { CompareViewport } from '../../components/common/CompareViewport';
import { CHAPTER_MAP } from '../../config/curriculum';
import { ToolTraceSandbox } from './ToolTraceSandbox';

interface Ch4ToolsGroundingProps {
  onNavigate: (hash: string) => void;
}

const GOOD_TURN2_SNIPPET = `from google import genai
from google.genai import types

# ✅ 正確：直接保留 response.candidates[0].content（內含 thoughtSignature）
turn2 = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        types.Content(role="user", parts=[types.Part.from_text(text=prompt)]),
        turn1.candidates[0].content,  # 原樣回填，保留簽章鏈
        types.Content(
            role="user",
            parts=[types.Part.from_function_response(name=fc.name, response=result)],
        ),
    ],
    config=config,
)`;

const BAD_TURN2_SNIPPET = `# ❌ 錯誤：手動重建 model content，遺漏 thoughtSignature
turn2 = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        {"role": "user", "parts": [{"text": prompt}]},
        {"role": "model", "parts": [{"functionCall": {"name": fc.name, "args": fc.args}}]},
        {"role": "user", "parts": [{"functionResponse": {"name": fc.name, "response": result}}]},
    ],
)
# -> HTTP 400 INVALID_ARGUMENT (MISSING_THOUGHT_SIGNATURE)`;

export function Ch4ToolsGrounding({ onNavigate }: Ch4ToolsGroundingProps) {
  const chapter = CHAPTER_MAP.ch4;
  const prevChapter = CHAPTER_MAP.ch3;
  const nextChapter = CHAPTER_MAP.ch5;

  return (
    <div className="space-y-6">
      <ChapterHeader chapter={chapter} />

      {/* Section 1: Function Calling 2-turn loop */}
      <section
        id="ch4-function-calling"
        className="scroll-mt-24 space-y-5 rounded-2xl border border-border bg-card p-5 md:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench size={20} weight="duotone" className="text-warning" aria-hidden="true" />
            <h2 className="font-mono text-lg font-bold text-fg">
              Function Calling 雙回合生命週期與 thoughtSignature 鐵律
            </h2>
          </div>
          <code className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-fg-muted">
            #ch4-function-calling
          </code>
        </div>

        <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
          Gemini 的 Function Calling <strong>不會自動替你執行本地程式</strong>：它採用嚴格的
          「模型派發 → 應用程式執行 → 回傳結果 → 模型收尾」雙回合迴圈。進入 Gemini 2.5
          世代後，思考模式會在 <code className="rounded bg-muted px-1 text-thinking">functionCall</code>{' '}
          part 中附帶加密簽章 <code className="rounded bg-muted px-1 text-thinking">thoughtSignature</code>，
          用來確保多輪推理脈絡完整無竄改。
        </p>

        {/* 4-step lifecycle cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              step: 'TURN 1 · REQ',
              title: '宣告函式介面',
              desc: '透過 tools 傳入 functionDeclarations（或 Python 函式與型別註記），告訴模型有哪些外部能力。',
              tone: 'border-info/35 text-info',
            },
            {
              step: 'TURN 1 · RES',
              title: '取得 Call 與簽章',
              desc: '模型回傳 candidates[0].content，內含 functionCall 參數與必須保留的 thoughtSignature。',
              tone: 'border-thinking/35 text-thinking',
            },
            {
              step: 'CLIENT EXEC',
              title: '本地確定性執行',
              desc: '由你的後端查詢資料庫、匯率或計算邏輯，再透過 types.Part.from_function_response(...) 封裝。',
              tone: 'border-warning/35 text-warning',
            },
            {
              step: 'TURN 2 · FINAL',
              title: '原樣回填收尾',
              desc: '將原始 model content 與 functionResponse 一併送出，模型才會整合數據輸出最終回答。',
              tone: 'border-accent/35 text-accent',
            },
          ].map((item) => (
            <div
              key={item.step}
              className={`rounded-xl border bg-surface/70 p-4 ${item.tone.split(' ')[0]}`}
            >
              <span className={`font-mono text-[11px] font-semibold ${item.tone.split(' ')[1]}`}>
                {item.step}
              </span>
              <h3 className="mt-1.5 font-mono text-sm font-bold text-fg">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Critical thoughtSignature callout */}
        <div className="flex items-start gap-3 rounded-xl border border-danger/45 bg-danger/10 p-4 text-xs leading-relaxed text-fg">
          <ShieldWarning
            size={20}
            weight="fill"
            className="mt-0.5 shrink-0 text-danger"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-mono font-bold text-danger">
              最常見踩雷：手動重組 history 導致 MISSING_THOUGHT_SIGNATURE（HTTP 400）
            </p>
            <p className="text-fg-muted">
              許多開發者習慣只擷取 <code className="rounded bg-bg/70 px-1 text-fg">functionCall.name</code>{' '}
              與 <code className="rounded bg-bg/70 px-1 text-fg">args</code> 存進資料庫，Turn 2 再自己拼回
              dict。一旦遺失 <code className="rounded bg-bg/70 px-1 text-fg">thoughtSignature</code>，API
              會直接拒絕請求。請一律原樣保存並附加{' '}
              <code className="rounded bg-bg/70 px-1 text-accent">response.candidates[0].content</code>。
            </p>
          </div>
        </div>

        <CompareViewport
          left={{
            title: '正確寫法：完整保留 rawModelContent',
            badge: 'PASS · 保留簽章',
            tone: 'success',
            content: (
              <CodeSnippetBox
                title="turn2_safe.py"
                code={GOOD_TURN2_SNIPPET}
                language="python"
                verifiedSdk
              />
            ),
          }}
          right={{
            title: '常見錯誤：重組字典漏傳 thoughtSignature',
            badge: 'HTTP 400',
            tone: 'danger',
            content: (
              <CodeSnippetBox
                title="turn2_broken.py"
                code={BAD_TURN2_SNIPPET}
                language="python"
                verifiedSdk={false}
              />
            ),
          }}
        />
      </section>

      {/* Section 2: Native Tools comparison */}
      <section
        id="ch4-native-tools"
        className="scroll-mt-24 space-y-5 rounded-2xl border border-border bg-card p-5 md:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain size={20} weight="duotone" className="text-thinking" aria-hidden="true" />
            <h2 className="font-mono text-lg font-bold text-fg">
              原生工具 vs. 自訂 Function Calling 選型比較
            </h2>
          </div>
          <code className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-fg-muted">
            #ch4-native-tools
          </code>
        </div>

        <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
          能用官方原生工具解決的問題，就不要自己造爬蟲或用 <code className="rounded bg-muted px-1 text-fg">eval()</code>{' '}
          執行模型產生的 Python。以下三種擴充機制可依資料來源與安全性邊界單獨或組合使用：
        </p>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Card 1: GoogleSearch Grounding */}
          <article className="flex flex-col rounded-2xl border border-info/40 bg-surface/70 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-info">
                <Globe size={18} weight="duotone" aria-hidden="true" />
                GoogleSearch Grounding
              </span>
              <span className="rounded-full border border-info/35 bg-info/10 px-2 py-0.5 font-mono text-[10px] text-info">
                1 輪往返
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-fg-muted">
              由 Google 伺服器直接執行即時網路搜尋並附帶引用來源，大幅降低事實幻覺與時效落後問題。
            </p>
            <dl className="mt-4 space-y-2 border-t border-border/70 pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">執行位置</dt>
                <dd className="font-mono text-fg">Google 託管搜尋</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">關鍵宣告</dt>
                <dd className="font-mono text-info">types.GoogleSearch()</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">可驗證資訊</dt>
                <dd className="font-mono text-fg">grounding_metadata</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">典型場景</dt>
                <dd className="text-right text-fg">最新規範查證、新聞摘要、價格比對</dd>
              </div>
            </dl>
          </article>

          {/* Card 2: CodeExecution */}
          <article className="flex flex-col rounded-2xl border border-accent/40 bg-surface/70 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-accent">
                <Code size={18} weight="duotone" aria-hidden="true" />
                CodeExecution 沙盒
              </span>
              <span className="rounded-full border border-accent/35 bg-accent/10 px-2 py-0.5 font-mono text-[10px] text-accent">
                1 輪往返
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-fg-muted">
              在無網路的雲端隔離容器執行 Python（支援 numpy、pandas 等），消除語言模型「心算」錯誤。
            </p>
            <dl className="mt-4 space-y-2 border-t border-border/70 pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">執行位置</dt>
                <dd className="font-mono text-fg">隔離 Python 沙盒</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">關鍵宣告</dt>
                <dd className="font-mono text-accent">types.CodeExecution()</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">可驗證資訊</dt>
                <dd className="font-mono text-fg">executable_code + stdout</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">典型場景</dt>
                <dd className="text-right text-fg">蒙地卡羅模擬、統計檢定、報表試算</dd>
              </div>
            </dl>
          </article>

          {/* Card 3: Custom Function Calling */}
          <article className="flex flex-col rounded-2xl border border-warning/40 bg-surface/70 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-warning">
                <Wrench size={18} weight="duotone" aria-hidden="true" />
                自訂 Function Calling
              </span>
              <span className="rounded-full border border-warning/35 bg-warning/10 px-2 py-0.5 font-mono text-[10px] text-warning">
                2+ 輪往返
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-fg-muted">
              完全掌控權限與資料存取，讓模型能安全呼叫公司內部 API、ERP 系統或本地業務函式。
            </p>
            <dl className="mt-4 space-y-2 border-t border-border/70 pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">執行位置</dt>
                <dd className="font-mono text-fg">你的後端 / Client</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">關鍵宣告</dt>
                <dd className="font-mono text-warning">function_declarations</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">關鍵義務</dt>
                <dd className="font-mono text-fg">回傳 thoughtSignature</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-fg-muted">典型場景</dt>
                <dd className="text-right text-fg">私有 DB 查詢、下單流程、外部 Webhook</dd>
              </div>
            </dl>
          </article>
        </div>

        <CodeSnippetBox
          title="ch4_native_tools_combo.py"
          code={`from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="查證近期 USD/TWD 匯率參考值，並用 Python 計算 1,000 USD 每年 6% 複利 5 年折合台幣。",
    config=types.GenerateContentConfig(
        tools=[
            types.Tool(google_search=types.GoogleSearch()),
            types.Tool(code_execution=types.CodeExecution()),
        ],
    ),
)

# 讀取回答與 grounding_metadata 來源引用
print(response.text)
for chunk in response.candidates[0].grounding_metadata.grounding_chunks or []:
    print(chunk.web.title, chunk.web.uri)`}
          language="python"
          verifiedSdk
        />
      </section>

      {/* Section 3: Interactive Trace Lab */}
      <section id="ch4-trace-lab" className="scroll-mt-24 space-y-5">
        <ToolTraceSandbox />

        <ColabGuideCard
          title="雲端實戰筆記本：ch4_tools_and_grounding.ipynb"
          description="將本章三種工具模式帶到 Google Colab 實跑，對比 Function Calling 的兩回合簽章保留、GoogleSearch 引用解析與蒙地卡羅 CodeExecution 沙盒。"
          notebookFile="ch4_tools_and_grounding.ipynb"
          showAiStudioLink
          steps={[
            '在上方沙盒分別切換三個情境，播放並檢視每個節點的 JSON Request/Response 封包。',
            '開啟「故意搞壞：漏傳 rawModelContent / thoughtSignature」確認 Step 5 的 400 診斷訊息。',
            '點擊 Open in Colab 開啟 ch4_tools_and_grounding.ipynb，實測 google-genai 現行工具語法。',
            '若已填入 API Key，切換至 Live 實測模式親自驗證 Google Search groundingChunks 與真實沙盒 stdout。',
          ]}
        />
      </section>

      {/* Notes */}
      <ChapterNotesPanel chapterId="ch4" chapterLabel="CH 04" />

      {/* Prev / Next Navigation */}
      <nav aria-label="章節上下頁導覽" className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigate(`#${prevChapter.id}`)}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-fg hover:border-info/50"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>
            上一章：{prevChapter.number} {prevChapter.shortTitle}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate(`#${nextChapter.id}`)}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-on-accent hover:opacity-90"
        >
          <span>
            下一章：{nextChapter.number} {nextChapter.shortTitle}
          </span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
