import {
  ArrowLeft,
  ArrowRight,
  BracketsCurly,
  CheckCircle,
  FilePdf,
  FlowArrow,
  Image as ImageIcon,
  ShieldCheck,
  Table,
  WarningOctagon,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { ChapterHeader } from '../../components/common/ChapterHeader';
import { ChapterNotesPanel } from '../../components/common/ChapterNotesPanel';
import { ColabGuideCard } from '../../components/common/ColabGuideCard';
import { FlowDiagram } from '../../components/common/FlowDiagram';
import { CHAPTER_MAP } from '../../config/curriculum';
import {
  CH3_MULTIMODAL_EDGES,
  CH3_MULTIMODAL_NODES,
  CH3_MULTIMODAL_TABLE,
} from './ch3Templates';
import { SchemaBreakLab } from './SchemaBreakLab';

interface Ch3StructuredMultimodalProps {
  onNavigate: (hash: string) => void;
}

const NODE_NOTES: Record<string, { title: string; detail: string; tip: string }> = {
  source: {
    title: '多模態原始檔案',
    detail: '支援圖片（JPEG/PNG/WEBP）、文件（PDF）、音訊（MP3/WAV）與影片（MP4）。先看檔案大小與是否跨多輪重複提問，再決定輸入管道。',
    tip: '單次 < 20 MB 選 Inline；大型 PDF / 長影音或需重複查詢選 Files API。',
  },
  inline: {
    title: 'types.Part.from_bytes（Inline）',
    detail: '直接把原始 bytes 以 Base64 內嵌在請求內容中送出，免上傳與輪詢步驟，延遲最低。',
    tip: '整筆請求（含提示與多張圖）上限為 20 MB；超過請改走 client.files.upload。',
  },
  files_api: {
    title: 'client.files.upload（Files API）',
    detail: '先將檔案上傳至 Gemini 雲端儲存（單檔最高 2 GB，保留 48 小時），再把回傳的 File 物件直接傳入 contents。',
    tip: '大型影片上傳後可輪詢 file.state == "ACTIVE" 再開始解析，同一 URI 可重複提問。',
  },
  tokenize: {
    title: 'Multimodal Tokenization',
    detail: '模型將圖片區塊、PDF 頁面（視覺＋文字）、音訊影格與文字 Prompt 統一轉換為多模態 Token 序列進行跨模態注意力計算。',
    tip: 'PDF 保留版面與表格座標資訊，不需額外自建脆弱的 OCR 前處理管線。',
  },
  dataframe: {
    title: 'Structured DataFrame',
    detail: '搭配 Pydantic response_schema 鎖定文法後，直接取用 response.parsed 並透過 model_dump() 批次匯入 Pandas DataFrame 或資料庫。',
    tip: '用數百份發票 PDF 跑迴圈時，建議搭配 try/except 與第 5 章的 Batch API 降本。',
  },
};

export function Ch3StructuredMultimodal({ onNavigate }: Ch3StructuredMultimodalProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('files_api');
  const activeNodeInfo = NODE_NOTES[selectedNodeId] ?? NODE_NOTES.files_api;

  const activeEdgeIds =
    selectedNodeId === 'inline'
      ? ['e-src-inline', 'e-inline-tok', 'e-tok-df']
      : selectedNodeId === 'files_api'
        ? ['e-src-files', 'e-files-tok', 'e-tok-df']
        : selectedNodeId === 'source'
          ? ['e-src-inline', 'e-src-files']
          : selectedNodeId === 'tokenize'
            ? ['e-inline-tok', 'e-files-tok', 'e-tok-df']
            : ['e-tok-df'];

  return (
    <div className="space-y-6">
      <ChapterHeader chapter={CHAPTER_MAP.ch3} />

      {/* Unit 1: Pydantic Schema vs Prompt-only JSON */}
      <section
        id="ch3-schema"
        className="scroll-mt-24 space-y-5 rounded-2xl border border-border bg-card p-5 md:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BracketsCurly size={21} weight="duotone" className="text-info" aria-hidden="true" />
            <h2 className="font-mono text-lg font-bold text-fg">
              為什麼「拜託輸出 JSON」總會在正式環境炸裂？
            </h2>
          </div>
          <code className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-fg-muted">
            #ch3-schema
          </code>
        </div>

        <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
          許多開發者在原型期只在 Prompt 尾端加上「請只回傳 JSON，不要有任何多餘文字」，測試 3 筆資料看似正常；
          但上線處理上千份雜亂發票或客服工單後，模型機率採樣會無預警吐出無法解析的格式或型別錯誤。
          使用 <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-accent">google-genai</code>{' '}
          的 <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-accent">response_schema</code>{' '}
          才能把約束下放到<strong className="text-fg">解碼器文法層（Grammar-Constrained Decoding）</strong>。
        </p>

        {/* Three failure layers */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-danger/35 bg-danger/10 p-4">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-danger">
              <WarningOctagon size={16} weight="fill" aria-hidden="true" />
              <span>01 · 語法層崩潰（SyntaxError）</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-fg-muted">
              外層包裹 Markdown <code className="rounded bg-bg/80 px-1 font-mono text-fg">```json</code> 圍欄、前後夾帶禮貌解釋文字、陣列最後一項多出尾隨逗號，直接讓{' '}
              <code className="font-mono text-fg">json.loads()</code> 炸裂。
            </p>
          </div>
          <div className="rounded-xl border border-warning/35 bg-warning/10 p-4">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-warning">
              <WarningOctagon size={16} weight="fill" aria-hidden="true" />
              <span>02 · 型別飄移（ValidationError）</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-fg-muted">
              即使通過 JSON 解析，金額常變成字串 <code className="font-mono text-fg">&quot;4,200&quot;</code>、百分比變成{' '}
              <code className="font-mono text-fg">&quot;46.8%&quot;</code>、布林變成中文「已含稅」，導致財務加總或 SQL 寫入靜默錯誤。
            </p>
          </div>
          <div className="rounded-xl border border-thinking/35 bg-thinking/10 p-4">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-thinking">
              <WarningOctagon size={16} weight="fill" aria-hidden="true" />
              <span>03 · 枚舉與鍵名失控</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-fg-muted">
              漏掉必填欄位或自創未定義的枚舉值（例如把 <code className="font-mono text-fg">high</code> 寫成{' '}
              <code className="font-mono text-fg">&quot;URGENT&quot;</code>），讓工單分流規則與前端介面直接失效。
            </p>
          </div>
        </div>

        {/* Contrast cards */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-danger/35 bg-surface/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-danger">
                純文字 Prompt 要 JSON（軟性建議）
              </span>
              <span className="rounded-full border border-danger/40 bg-danger/10 px-2 py-0.5 text-[10px] font-semibold text-danger">
                脆弱・高維護成本
              </span>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-fg-muted">
              <li className="flex items-start gap-2">
                <span className="text-danger">×</span>
                <span>僅透過自然語言暗示格式，模型每個 Token 仍可自由跳出 JSON 文法。</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-danger">×</span>
                <span>必須自行維護脆弱的 Regex 剝除圍欄、重試迴圈與型別轉型膠水碼。</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-danger">×</span>
                <span>輸出無法保證符合 <code className="font-mono text-fg">Literal</code> 枚舉或必填欄位契約。</span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-accent/45 bg-surface/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-accent">
                <ShieldCheck size={16} weight="fill" aria-hidden="true" />
                Pydantic response_schema（硬性文法鎖定）
              </span>
              <span className="rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
                正式環境標準
              </span>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-fg-muted">
              <li className="flex items-start gap-2">
                <CheckCircle size={14} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  在解碼階段遮罩非法 Token，強制符合 <code className="font-mono text-fg">response_mime_type=&quot;application/json&quot;</code> 與 OpenAPI Schema。
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={14} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  Python SDK 直接提供 <code className="font-mono text-accent">response.parsed</code>，開箱即得已完成驗證的 Pydantic <code className="font-mono text-fg">BaseModel</code> 實例。
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={14} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  搭配 <code className="font-mono text-fg">temperature=0.0</code> 與清楚的 <code className="font-mono text-fg">Field(description=...)</code>，可大幅提升擷取穩定度。
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Unit 2: Multimodal Input Pipeline */}
      <section
        id="ch3-multimodal"
        className="scroll-mt-24 space-y-5 rounded-2xl border border-border bg-card p-5 md:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlowArrow size={21} weight="duotone" className="text-thinking" aria-hidden="true" />
            <h2 className="font-mono text-lg font-bold text-fg">
              圖片、PDF 與大型多媒體輸入管道
            </h2>
          </div>
          <code className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-fg-muted">
            #ch3-multimodal
          </code>
        </div>

        <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
          處理收據照片或長篇財報 PDF 時，直接把檔案交給 Gemini 原生多模態管線，比串接「OCR → 文字清洗 → LLM」少一層資訊流失。
          選用管道的關鍵在於<strong className="text-fg">檔案大小是否超過 20 MB</strong>，以及<strong className="text-fg">是否會對同一份檔案重複提問</strong>。
        </p>

        <FlowDiagram
          nodes={CH3_MULTIMODAL_NODES}
          edges={CH3_MULTIMODAL_EDGES}
          activeNodeIds={[selectedNodeId]}
          activeEdgeIds={activeEdgeIds}
          selectedNodeId={selectedNodeId}
          onNodeClick={setSelectedNodeId}
          viewBoxWidth={912}
          viewBoxHeight={254}
          title="Gemini 多模態輸入管道與結構化 DataFrame 輸出流程"
          caption="點擊任一節點（支援鍵盤 Enter / Space）查看該階段的工程邊界與 SDK 選用建議。"
        />

        {/* Selected node quick note */}
        <div className="rounded-xl border border-info/35 bg-info/10 px-4 py-3 text-xs leading-relaxed">
          <div className="font-mono font-bold text-info">{activeNodeInfo.title}</div>
          <p className="mt-1 text-fg">{activeNodeInfo.detail}</p>
          <p className="mt-1 text-fg-muted">
            <strong className="text-accent">實務建議：</strong>
            {activeNodeInfo.tip}
          </p>
        </div>

        {/* Decision Table */}
        <div className="overflow-hidden rounded-xl border border-border bg-surface/70">
          <div className="flex items-center gap-2 border-b border-border/80 bg-muted/60 px-4 py-2.5 text-xs font-semibold text-fg">
            <Table size={15} className="text-accent" aria-hidden="true" />
            <span className="font-mono">Inline vs. Files API 選用決策表</span>
          </div>
          <div className="custom-scroll overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-border/80 bg-muted/30 font-mono text-[11px] text-fg-muted">
                <tr>
                  <th className="w-36 px-4 py-2.5 font-semibold">比較維度</th>
                  <th className="px-4 py-2.5 font-semibold text-info">
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon size={14} aria-hidden="true" />
                      Inline · Part.from_bytes
                    </span>
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-thinking">
                    <span className="inline-flex items-center gap-1.5">
                      <FilePdf size={14} aria-hidden="true" />
                      Files API · client.files.upload
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {CH3_MULTIMODAL_TABLE.map((row) => (
                  <tr key={row.dimension} className="align-top">
                    <td className="px-4 py-3 font-mono font-semibold text-fg">
                      {row.dimension}
                    </td>
                    <td className="px-4 py-3 leading-relaxed text-fg-muted">
                      {row.inlineLabel.includes('types.Part') ? (
                        <code className="rounded bg-bg/90 px-1.5 py-0.5 font-mono text-[11px] text-info">
                          {row.inlineLabel}
                        </code>
                      ) : (
                        row.inlineLabel
                      )}
                    </td>
                    <td className="px-4 py-3 leading-relaxed text-fg-muted">
                      {row.filesApiLabel.includes('client.files') ? (
                        <code className="rounded bg-bg/90 px-1.5 py-0.5 font-mono text-[11px] text-thinking">
                          {row.filesApiLabel}
                        </code>
                      ) : (
                        row.filesApiLabel
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Unit 3: Interactive Schema Break Lab */}
      <SchemaBreakLab />

      {/* Colab Guide Card */}
      <ColabGuideCard
        title="雲端實戰筆記本：ch3_structured_multimodal.ipynb"
        description="將本章學到的 Pydantic response_schema 與 Files API 帶入 Google Colab，實作批次 PDF 發票與財報解析成乾淨 Pandas DataFrame 的完整管線。"
        notebookFile="ch3_structured_multimodal.ipynb"
        showAiStudioLink
        steps={[
          '於上方「Schema 破壞對比實驗室」分別切換 3 組髒資料情境，體驗 SyntaxError 與 ValidationError 差異',
          '在 Google AI Studio 開啟「Structured outputs」模式，貼上發票或工單文字比對輸出結果',
          '點擊下方 Open in Colab 開啟 ch3_structured_multimodal.ipynb，於 Colab Secrets 設定 GEMINI_API_KEY',
          '依序執行 Part.from_bytes 圖片辨識與 client.files.upload PDF 解析，確認 response.parsed 轉成 Pandas DataFrame',
          '將團隊常見的髒資料欄位或踩雷案例記錄於下方 CH 03 隨手筆記（自動保存於 localStorage）',
        ]}
      />

      {/* Notes */}
      <ChapterNotesPanel chapterId="ch3" chapterLabel="CH 03" />

      {/* Prev / Next Navigation */}
      <nav aria-label="章節上下頁導覽" className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('#ch2')}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-fg transition-colors hover:border-info/50"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>上一章：CH 02 模型參數與思考機制</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('#ch4')}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90"
        >
          <span>下一章：CH 04 工具調用與原生擴充</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
