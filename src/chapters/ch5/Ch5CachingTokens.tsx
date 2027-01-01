import {
  ArrowLeft,
  ArrowRight,
  ClockCountdown,
  Database,
  Lightning,
  Queue,
  Scales,
  ShieldWarning,
  Stack,
} from '@phosphor-icons/react';
import { ChapterHeader } from '../../components/common/ChapterHeader';
import { ChapterNotesPanel } from '../../components/common/ChapterNotesPanel';
import { CHAPTER_MAP } from '../../config/curriculum';
import { GEMINI_MODELS } from '../../config/models';
import { TokenCostSimulator } from './TokenCostSimulator';

interface Ch5CachingTokensProps {
  onNavigate: (hash: string) => void;
}

export function Ch5CachingTokens({ onNavigate }: Ch5CachingTokensProps) {
  return (
    <div className="space-y-8 pb-12">
      <ChapterHeader chapter={CHAPTER_MAP.ch5} />

      {/* Section 1: Context Window & Implicit vs Explicit Caching */}
      <section id="ch5-caching" className="scroll-mt-24 space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-info">
            <Database size={20} weight="duotone" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tracking-wider uppercase">
              Section 5.1 · Context Caching 機制
            </span>
          </div>
          <h2 className="font-mono text-xl font-bold text-fg md:text-2xl">
            長文本記憶：Implicit vs. Explicit Context Caching
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            Gemini 2.5 與 3.x 主力模型提供高達 <strong className="text-fg">1,048,576 tokens</strong> 的 Context Window，
            但「塞得下」不等於「划算」。每次把整本手冊或程式碼庫重新送進 Prompt 都會重複計收輸入費用；
            善用快取機制可把重複前綴的輸入單價降至約 <strong className="text-accent">10%（享 ~90% 折扣）</strong>。
          </p>
        </div>

        {/* Context Window Insight Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 font-mono text-sm font-bold text-fg">
              <Stack size={18} className="text-thinking" aria-hidden="true" />
              先量測、再快取：為什麼永遠要先跑 <code className="text-info">count_tokens</code>？
            </div>
            <p className="text-xs leading-relaxed text-fg-muted">
              中文、程式碼與 JSON 結構的 Token 密度差異很大（光看字數容易誤判）。
              建立快取前先用 <code className="rounded bg-muted px-1 py-0.5 text-fg">client.models.count_tokens()</code>{' '}
              免費精算前綴大小，確認已跨過模型門檻（Gemini 2.5 為 <strong className="text-fg">2,048</strong>、3.x 為{' '}
              <strong className="text-fg">4,096</strong> tokens），並將固定不動的系統指令與參考文件擺在最前綴。
            </p>
          </div>
          <div className="flex shrink-0 gap-3 font-mono text-xs">
            <div className="rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-center">
              <div className="text-[10px] text-fg-muted">Context 上限</div>
              <div className="font-bold text-fg">1M+ tokens</div>
            </div>
            <div className="rounded-xl border border-accent/40 bg-accent/10 px-3.5 py-2 text-center">
              <div className="text-[10px] text-fg-muted">快取命中折扣</div>
              <div className="font-bold text-accent">~90% OFF</div>
            </div>
          </div>
        </div>

        {/* Side-by-side comparison cards */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Implicit Caching */}
          <article className="flex flex-col rounded-2xl border border-info/40 bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lightning size={20} weight="fill" className="text-info" aria-hidden="true" />
                <h3 className="font-mono text-base font-bold text-fg">
                  隱式快取（Implicit Caching）
                </h3>
              </div>
              <span className="rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-accent">
                $0 儲存費 · 預設自動
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-fg-muted">
              Gemini 2.5 以上模型預設自動啟用。只要連續請求的前綴內容一致，系統會自動嘗試命中快取，無須修改程式碼或管理快取生命週期。
            </p>
            <ul className="mt-4 space-y-2 text-xs text-fg">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-mono text-info">01</span>
                <span>
                  <strong>最低門檻</strong>：Gemini 2.5 系列為 <code className="font-mono">2,048</code> tokens；
                  Gemini 3.x 系列為 <code className="font-mono">4,096</code> tokens。
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-mono text-info">02</span>
                <span>
                  <strong>折扣與計費</strong>：命中部分享約 90% 輸入折扣，<strong>零額外儲存費</strong>。
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-mono text-info">03</span>
                <span>
                  <strong>限制</strong>：不保證 100% 命中（閒置過久或分散負載可能 miss），建議將靜態內容放最前面以提高命中率。
                </span>
              </li>
            </ul>
            <div className="mt-auto pt-4">
              <div className="rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-[11px] text-fg">
                <strong>最適合：</strong>流量不穩定、低頻查詢、多輪對話或剛起步不想背負儲存費的團隊。
              </div>
            </div>
          </article>

          {/* Explicit Caching */}
          <article className="flex flex-col rounded-2xl border border-thinking/45 bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClockCountdown size={20} weight="fill" className="text-thinking" aria-hidden="true" />
                <h3 className="font-mono text-base font-bold text-fg">
                  顯式快取（Explicit Caching）
                </h3>
              </div>
              <span className="rounded-full border border-warning/45 bg-warning/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-warning">
                依 TTL 計收每小時儲存費
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-fg-muted">
              透過 <code className="rounded bg-muted px-1 py-0.5 text-fg">client.caches.create()</code>{' '}
              主動將固定前綴鎖定於伺服器記憶體，指定存活時間（<code className="font-mono">ttl</code>），後續請求掛載{' '}
              <code className="rounded bg-muted px-1 py-0.5 text-fg">cached_content=cache.name</code>。
            </p>
            <ul className="mt-4 space-y-2 text-xs text-fg">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-mono text-thinking">01</span>
                <span>
                  <strong>保證命中</strong>：TTL 存活期間 100% 鎖定快取輸入單價，並可穩定降低首字延遲。
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-mono text-thinking">02</span>
                <span>
                  <strong>每小時儲存費陷阱</strong>：即使零查詢，每秒都在按 Token 數 × 存活時數計費！
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-mono text-thinking">03</span>
                <span>
                  <strong>清理紀律</strong>：批次分析或測試結束後務必執行{' '}
                  <code className="font-mono">client.caches.delete()</code> 止血。
                </span>
              </li>
            </ul>
            <div className="mt-auto pt-4">
              <div className="rounded-lg border border-warning/35 bg-warning/10 px-3 py-2 text-[11px] text-fg">
                <strong>最適合：</strong>高頻共用同一份大型知識庫（超過下方模擬器算出的損益平衡每日呼叫數）。
              </div>
            </div>
          </article>
        </div>

        {/* Formula insight callout */}
        <div className="flex items-start gap-3 rounded-xl border border-danger/35 bg-danger/5 p-4 text-xs leading-relaxed text-fg">
          <ShieldWarning size={18} weight="fill" className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
          <p>
            <strong className="text-danger">工程直覺公式：</strong>
            損益平衡每日呼叫次數 ＝{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
              (每小時儲存單價 × TTL 時數) ÷ (一般輸入單價 − 快取輸入單價)
            </code>
            。注意文件 Token 數在分子分母對消了——這代表<strong>「何時划算」只看費率與 TTL</strong>，但一旦開錯了，
            <strong>文件越大、絕對虧損金額會等比例暴增</strong>。
          </p>
        </div>
      </section>

      {/* Section 2: Batch API & Model Billing Cheat Sheet */}
      <section id="ch5-batch" className="scroll-mt-24 space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-accent">
            <Queue size={20} weight="duotone" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tracking-wider uppercase">
              Section 5.2 · Batch API 與計費速查
            </span>
          </div>
          <h2 className="font-mono text-xl font-bold text-fg md:text-2xl">
            Batch API 非同步 50% 折扣與模型費率速查表
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            不是所有任務都需要使用者盯著螢幕等 1 秒回應。對於夜間日誌分類、商品評論摘要、離線資料清洗或評測基準，
            改走 <strong className="text-fg">Batch API</strong> 即可讓輸入與輸出同步享有{' '}
            <strong className="text-accent">50% 折扣</strong>。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="font-mono text-xs font-semibold text-accent">01 · 半價計費</div>
            <h3 className="mt-1 font-mono text-sm font-bold text-fg">Input / Output 同步 50%</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
              與快取只折抵「重複前綴輸入」不同，Batch API 直接把動態提示與生成輸出 Token 一併打對折，輸出量大的摘要任務尤其划算。
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="font-mono text-xs font-semibold text-info">02 · 24h 非同步 SLA</div>
            <h3 className="mt-1 font-mono text-sm font-bold text-fg">離線排程、獨立配額</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
              提交 JSONL 工作後系統承諾 24 小時內完成（常見數十分鐘完成），且不擠壓即時線上服務的 RPM/TPM 速率上限。
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="font-mono text-xs font-semibold text-thinking">03 · 可搭配快取</div>
            <h3 className="mt-1 font-mono text-sm font-bold text-fg">JSONL 支援 cachedContent</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
              每一筆 Batch JSONL 請求物件內皆可填入{' '}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-fg">
                &quot;cachedContent&quot;
              </code>{' '}
              指向預先建立的快取名稱，讓大批離線文件分析共用同一份固定前綴。
            </p>
          </div>
        </div>

        {/* Billing Cheat Sheet Table driven by GEMINI_MODELS */}
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <caption className="border-b border-border bg-muted/50 px-5 py-3 text-left font-mono text-xs font-semibold text-fg">
              模型參考費率與快取門檻速查表（USD / 1M tokens，教學基準值）
            </caption>
            <thead className="border-b border-border bg-muted/30 text-fg-muted">
              <tr>
                <th scope="col" className="px-5 py-2.5 font-medium">模型</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">一般輸入</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">快取輸入</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">輸出單價</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">儲存費 / hr</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">快取門檻</th>
                <th scope="col" className="px-5 py-2.5 text-right font-medium">Batch 折扣</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {GEMINI_MODELS.map((m) => (
                <tr key={m.id} className="hover:bg-muted/35">
                  <th scope="row" className="px-5 py-3 font-medium text-fg">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">{m.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          m.status === 'stable'
                            ? 'border border-accent/35 bg-accent/10 text-accent'
                            : 'border border-warning/35 bg-warning/10 text-warning'
                        }`}
                      >
                        {m.status === 'stable' ? 'stable' : 'preview'}
                      </span>
                    </div>
                  </th>
                  <td className="px-3 py-3 text-right font-mono text-fg">
                    ${m.inputPricePer1M.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-semibold text-info">
                    ${m.cachedInputPricePer1M.toFixed(3)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-fg">
                    ${m.outputPricePer1M.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-warning">
                    ${m.cacheStoragePer1MPerHour.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-fg-muted">
                    {m.explicitCacheMinTokens.toLocaleString('en-US')}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-accent">
                    {Math.round((1 - m.batchDiscountFactor) * 100)}% OFF
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Interactive Token Cost & Break-Even Lab */}
      <section id="ch5-cost-lab" className="scroll-mt-24 space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-warning">
            <Scales size={20} weight="duotone" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tracking-wider uppercase">
              Section 5.3 · 互動實驗 5
            </span>
          </div>
          <h2 className="font-mono text-xl font-bold text-fg md:text-2xl">
            互動式 Token 成本與快取臨界點模擬器
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            拖曳滑桿比較四種計費方案在 30 天內的月費差異，或開啟「故意搞壞」一鍵體驗低頻長存顯式快取的反虧損陷阱。
          </p>
        </div>

        <TokenCostSimulator />
      </section>

      {/* Chapter Notes */}
      <ChapterNotesPanel chapterId="ch5" chapterLabel="CH 05" />

      {/* Prev / Next Navigation */}
      <nav
        aria-label="章節導覽"
        className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"
      >
        <button
          type="button"
          onClick={() => onNavigate('#ch4')}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:border-info/60 hover:text-info"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>上一章：CH 04 工具調用與原生擴充</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('#ch6')}
          className="inline-flex items-center gap-2 rounded-xl border border-accent/50 bg-accent/15 px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/25"
        >
          <span>下一章：CH 06 Agent、MCP 與 Skills</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
