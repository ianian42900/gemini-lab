import { useMemo, useState } from 'react';
import {
  formatCompactUsd,
  formatUsd,
  type CostCurvePoint,
  type CostSimulationResult,
  type StrategyId,
} from '../../chapters/ch5/ch5CostMath';

interface CostComparisonChartProps {
  result: CostSimulationResult;
}

const STRATEGY_STYLE: Record<
  StrategyId,
  {
    color: string;
    dash: string;
    strokeWidth: number;
    patternId: string;
    markerShape: 'square' | 'diamond' | 'circle' | 'triangle';
    dashLabel: string;
  }
> = {
  standard: {
    color: 'var(--color-fg-muted)',
    dash: '',
    strokeWidth: 2,
    patternId: 'ch5-pat-standard',
    markerShape: 'square',
    dashLabel: '實線（灰）',
  },
  implicit: {
    color: 'var(--color-info)',
    dash: '10 5',
    strokeWidth: 2.25,
    patternId: 'ch5-pat-implicit',
    markerShape: 'diamond',
    dashLabel: '長虛線（藍）',
  },
  explicit: {
    color: 'var(--color-thinking)',
    dash: '',
    strokeWidth: 2.75,
    patternId: 'ch5-pat-explicit',
    markerShape: 'circle',
    dashLabel: '粗實線（紫）',
  },
  batch: {
    color: 'var(--color-accent)',
    dash: '3 4',
    strokeWidth: 2.25,
    patternId: 'ch5-pat-batch',
    markerShape: 'triangle',
    dashLabel: '點線（綠）',
  },
};

function renderMarker(
  shape: 'square' | 'diamond' | 'circle' | 'triangle',
  cx: number,
  cy: number,
  color: string,
  size = 4.5
) {
  switch (shape) {
    case 'square':
      return (
        <rect
          x={cx - size}
          y={cy - size}
          width={size * 2}
          height={size * 2}
          fill={color}
          stroke="var(--color-card)"
          strokeWidth={1.5}
        />
      );
    case 'diamond':
      return (
        <polygon
          points={`${cx},${cy - size - 1} ${cx + size + 1},${cy} ${cx},${cy + size + 1} ${cx - size - 1},${cy}`}
          fill={color}
          stroke="var(--color-card)"
          strokeWidth={1.5}
        />
      );
    case 'triangle':
      return (
        <polygon
          points={`${cx},${cy - size - 1} ${cx + size + 1},${cy + size} ${cx - size - 1},${cy + size}`}
          fill={color}
          stroke="var(--color-card)"
          strokeWidth={1.5}
        />
      );
    case 'circle':
    default:
      return (
        <circle
          cx={cx}
          cy={cy}
          r={size + 0.5}
          fill={color}
          stroke="var(--color-card)"
          strokeWidth={1.5}
        />
      );
  }
}

export function CostComparisonChart({ result }: CostComparisonChartProps) {
  const {
    strategies,
    curvePoints,
    chartMaxDailyCalls,
    breakEvenDailyCalls,
    exactBreakEvenDailyCalls,
    inputs,
    model,
    belowExplicitThreshold,
  } = result;

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Horizontal Bar Chart geometry
  const barWidth = 680;
  const barHeight = 228;
  const barPadLeft = 178;
  const barPadRight = 136;
  const barPlotWidth = barWidth - barPadLeft - barPadRight;
  const maxBarValue = Math.max(...strategies.map((s) => s.monthlyTotal), 0.01);

  // Line Crossover Chart geometry
  const lineWidth = 680;
  const lineHeight = 310;
  const linePad = { top: 34, right: 28, bottom: 52, left: 68 };
  const plotW = lineWidth - linePad.left - linePad.right;
  const plotH = lineHeight - linePad.top - linePad.bottom;

  const maxY = useMemo(() => {
    const peak = Math.max(
      ...curvePoints.flatMap((p) => [p.standard, p.implicit, p.explicit, p.batch]),
      0.01
    );
    return peak * 1.12;
  }, [curvePoints]);

  const xScale = (calls: number) =>
    linePad.left + (Math.min(chartMaxDailyCalls, Math.max(0, calls)) / chartMaxDailyCalls) * plotW;
  const yScale = (cost: number) =>
    linePad.top + plotH - (Math.min(maxY, Math.max(0, cost)) / maxY) * plotH;

  const buildPath = (key: StrategyId) =>
    curvePoints
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(pt.dailyCalls).toFixed(1)} ${yScale(pt[key]).toFixed(1)}`)
      .join(' ');

  const yTicks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => (maxY * i) / steps);
  }, [maxY]);

  const xTicks = useMemo(() => {
    const steps = 4;
    const raw = Array.from({ length: steps + 1 }, (_, i) =>
      Math.round((chartMaxDailyCalls * i) / steps)
    );
    raw[0] = 1;
    return raw;
  }, [chartMaxDailyCalls]);

  const breakEvenInRange =
    exactBreakEvenDailyCalls !== null &&
    breakEvenDailyCalls !== null &&
    exactBreakEvenDailyCalls <= chartMaxDailyCalls &&
    !belowExplicitThreshold;

  const activePoint: CostCurvePoint = useMemo(() => {
    if (hoveredIdx !== null && curvePoints[hoveredIdx]) {
      return curvePoints[hoveredIdx];
    }
    const exactMatch = curvePoints.find((p) => p.dailyCalls === inputs.dailyCalls);
    return (
      exactMatch ??
      curvePoints.reduce((closest, p) =>
        Math.abs(p.dailyCalls - inputs.dailyCalls) <
        Math.abs(closest.dailyCalls - inputs.dailyCalls)
          ? p
          : closest
      )
    );
  }, [hoveredIdx, curvePoints, inputs.dailyCalls]);

  const handleSvgPointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * lineWidth;
    const clampedX = Math.min(linePad.left + plotW, Math.max(linePad.left, svgX));
    const targetCalls = ((clampedX - linePad.left) / plotW) * chartMaxDailyCalls;

    let bestIndex = 0;
    let bestDist = Infinity;
    curvePoints.forEach((pt, idx) => {
      const dist = Math.abs(pt.dailyCalls - targetCalls);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = idx;
      }
    });
    setHoveredIdx(bestIndex);
  };

  return (
    <div className="space-y-5">
      {/* Chart 1: 30-day Horizontal Bar Comparison */}
      <div className="rounded-xl border border-border bg-surface/60 p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h4 className="font-mono text-sm font-semibold text-fg">
              30 天預估月費橫向對比（{model.label}）
            </h4>
            <p className="text-xs text-fg-muted">
              直接標示金額、相對省錢比例與延遲特性；並搭配紋理差異避免僅靠顏色辨識。
            </p>
          </div>
          <span className="font-mono text-[11px] text-fg-muted">
            月呼叫 {result.monthlyCalls.toLocaleString('en-US')} 次
          </span>
        </div>

        <svg
          viewBox={`0 0 ${barWidth} ${barHeight}`}
          className="h-auto w-full"
          role="img"
          aria-label="四種計費方案的 30 天預估月費橫向長條圖"
        >
          <title>四種計費方案 30 天月費對比</title>
          <desc>
            比較一般呼叫、隱式快取、顯式快取與 Batch API 在目前參數下的每月預估費用（美元）。
          </desc>
          <defs>
            <pattern id="ch5-pat-standard" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="var(--color-fg-muted)" fillOpacity="0.28" />
              <line x1="0" y1="8" x2="8" y2="0" stroke="var(--color-fg-muted)" strokeWidth="1.2" />
            </pattern>
            <pattern id="ch5-pat-implicit" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="var(--color-info)" fillOpacity="0.22" />
              <line x1="0" y1="4" x2="8" y2="4" stroke="var(--color-info)" strokeWidth="1.2" />
            </pattern>
            <pattern id="ch5-pat-explicit" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="var(--color-thinking)" fillOpacity="0.28" />
              <line x1="0" y1="0" x2="8" y2="8" stroke="var(--color-thinking)" strokeWidth="1.2" />
            </pattern>
            <pattern id="ch5-pat-batch" width="7" height="7" patternUnits="userSpaceOnUse">
              <rect width="7" height="7" fill="var(--color-accent)" fillOpacity="0.24" />
              <circle cx="3.5" cy="3.5" r="1.4" fill="var(--color-accent)" />
            </pattern>
          </defs>

          {/* Subtle vertical gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const gx = barPadLeft + frac * barPlotWidth;
            return (
              <g key={frac}>
                <line
                  x1={gx}
                  y1={14}
                  x2={gx}
                  y2={barHeight - 28}
                  stroke="var(--color-border)"
                  strokeDasharray={frac === 0 ? undefined : '3 3'}
                  strokeOpacity={0.7}
                />
                <text
                  x={gx}
                  y={barHeight - 10}
                  textAnchor="middle"
                  fill="var(--color-fg-muted)"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                >
                  {formatCompactUsd(maxBarValue * frac)}
                </text>
              </g>
            );
          })}

          {strategies.map((item, idx) => {
            const rowY = 22 + idx * 44;
            const barH = 26;
            const widthPx = Math.max(4, (item.monthlyTotal / maxBarValue) * barPlotWidth);
            const style = STRATEGY_STYLE[item.id];
            const isExplicitTrap =
              item.id === 'explicit' && result.explicitMoreExpensiveThanStandard;

            const strokeColor = isExplicitTrap ? 'var(--color-danger)' : style.color;

            return (
              <g key={item.id}>
                <text
                  x={barPadLeft - 10}
                  y={rowY + 11}
                  textAnchor="end"
                  fill="var(--color-fg)"
                  fontSize={12}
                  fontWeight={600}
                >
                  {item.shortLabel}
                </text>
                <text
                  x={barPadLeft - 10}
                  y={rowY + 25}
                  textAnchor="end"
                  fill="var(--color-fg-muted)"
                  fontSize={10}
                >
                  {item.latencyLabel}
                </text>

                {/* Track */}
                <rect
                  x={barPadLeft}
                  y={rowY}
                  width={barPlotWidth}
                  height={barH}
                  rx={6}
                  fill="var(--color-muted)"
                  fillOpacity={0.45}
                />

                {/* Filled Bar with pattern + distinct border dash */}
                <rect
                  x={barPadLeft}
                  y={rowY}
                  width={widthPx}
                  height={barH}
                  rx={6}
                  fill={`url(#${style.patternId})`}
                  stroke={strokeColor}
                  strokeWidth={isExplicitTrap ? 2.2 : 1.75}
                  strokeDasharray={style.dash || undefined}
                />

                {/* Direct value label */}
                <text
                  x={barPadLeft + widthPx + 8}
                  y={rowY + 13}
                  fill={isExplicitTrap ? 'var(--color-danger)' : 'var(--color-fg)'}
                  fontSize={12}
                  fontWeight={700}
                  fontFamily="var(--font-mono)"
                >
                  {formatUsd(item.monthlyTotal)}
                </text>
                <text
                  x={barPadLeft + widthPx + 8}
                  y={rowY + 25}
                  fill={
                    isExplicitTrap
                      ? 'var(--color-danger)'
                      : item.savingsVsStandard > 0.005
                        ? 'var(--color-accent)'
                        : 'var(--color-fg-muted)'
                  }
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                >
                  {item.id === 'standard'
                    ? '基準線'
                    : !item.active
                      ? '未達門檻'
                      : isExplicitTrap
                        ? `多花 ${formatUsd(Math.abs(item.savingsVsStandard))}`
                        : `省 ${Math.round(item.savingsPercent)}%`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Chart 2: Daily Calls vs. Monthly Cost Crossover Line Chart */}
      <div className="rounded-xl border border-border bg-surface/60 p-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="font-mono text-sm font-semibold text-fg">
              每日呼叫次數 vs. 月費折線交叉圖（損益平衡點）
            </h4>
            <p className="text-xs text-fg-muted">
              移動滑鼠或調整下方檢視滑桿即可讀取任意呼叫量下的四方案月費。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-fg-muted">
            {(['standard', 'implicit', 'explicit', 'batch'] as StrategyId[]).map((id) => {
              const s = STRATEGY_STYLE[id];
              const labelMap: Record<StrategyId, string> = {
                standard: 'Standard',
                implicit: 'Implicit',
                explicit: 'Explicit',
                batch: 'Batch API',
              };
              return (
                <span key={id} className="inline-flex items-center gap-1.5">
                  <svg width="20" height="10" aria-hidden="true">
                    <line
                      x1="0"
                      y1="5"
                      x2="20"
                      y2="5"
                      stroke={s.color}
                      strokeWidth={s.strokeWidth}
                      strokeDasharray={s.dash || undefined}
                    />
                  </svg>
                  <span className="font-mono text-fg">{labelMap[id]}</span>
                  <span className="hidden sm:inline">({s.dashLabel})</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Live numeric readout strip */}
        <div
          className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/60 px-3 py-2 font-mono text-[11px]"
          aria-live="polite"
        >
          <span className="font-semibold text-fg">
            檢視點：每日 {activePoint.dailyCalls.toLocaleString('en-US')} 次
            {activePoint.dailyCalls === inputs.dailyCalls ? '（目前設定）' : ''}
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-fg-muted">
              Standard: <strong className="text-fg">{formatUsd(activePoint.standard)}</strong>
            </span>
            <span className="text-info">
              Implicit: <strong>{formatUsd(activePoint.implicit)}</strong>
            </span>
            <span className="text-thinking">
              Explicit: <strong>{formatUsd(activePoint.explicit)}</strong>
            </span>
            <span className="text-accent">
              Batch: <strong>{formatUsd(activePoint.batch)}</strong>
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${lineWidth} ${lineHeight}`}
          className="h-auto w-full touch-none"
          role="img"
          aria-label="每日呼叫次數對每月費用的折線交叉圖，標示顯式快取反虧損區與損益平衡點"
          onMouseMove={handleSvgPointerMove}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <title>每日呼叫次數與月費損益平衡交叉圖</title>
          <desc>
            橫軸為每日呼叫次數，縱軸為 30 天預估月費（美元）。紅色區域代表顯式快取比一般呼叫更貴的反虧損區。
          </desc>

          {/* Loss zone shading (left of break-even point) */}
          {breakEvenInRange && exactBreakEvenDailyCalls !== null && (
            <g>
              <rect
                x={linePad.left}
                y={linePad.top}
                width={Math.max(0, xScale(exactBreakEvenDailyCalls) - linePad.left)}
                height={plotH}
                fill="var(--color-danger)"
                fillOpacity={0.11}
              />
              {xScale(exactBreakEvenDailyCalls) - linePad.left > 78 && (
                <text
                  x={linePad.left + (xScale(exactBreakEvenDailyCalls) - linePad.left) / 2}
                  y={linePad.top + 18}
                  textAnchor="middle"
                  fill="var(--color-danger)"
                  fontSize={10.5}
                  fontWeight={700}
                >
                  顯式快取反虧損區
                </text>
              )}
            </g>
          )}

          {/* Horizontal Y gridlines */}
          {yTicks.map((val, idx) => {
            const y = yScale(val);
            return (
              <g key={idx}>
                <line
                  x1={linePad.left}
                  y1={y}
                  x2={linePad.left + plotW}
                  y2={y}
                  stroke="var(--color-border)"
                  strokeDasharray={idx === 0 ? undefined : '3 3'}
                  strokeOpacity={0.75}
                />
                <text
                  x={linePad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--color-fg-muted)"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                >
                  {formatCompactUsd(val)}
                </text>
              </g>
            );
          })}

          {/* X Axis Ticks */}
          {xTicks.map((calls, idx) => {
            const x = xScale(calls);
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1={linePad.top + plotH}
                  x2={x}
                  y2={linePad.top + plotH + 5}
                  stroke="var(--color-border)"
                />
                <text
                  x={x}
                  y={linePad.top + plotH + 18}
                  textAnchor="middle"
                  fill="var(--color-fg-muted)"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                >
                  {calls.toLocaleString('en-US')}
                </text>
              </g>
            );
          })}

          {/* Axis Labels */}
          <text
            x={linePad.left + plotW / 2}
            y={lineHeight - 10}
            textAnchor="middle"
            fill="var(--color-fg-muted)"
            fontSize={11}
          >
            每日呼叫次數（次 / 日）
          </text>
          <text
            x={16}
            y={linePad.top + plotH / 2}
            textAnchor="middle"
            fill="var(--color-fg-muted)"
            fontSize={11}
            transform={`rotate(-90 16 ${linePad.top + plotH / 2})`}
          >
            30 天預估月費（USD）
          </text>

          {/* Break-even Vertical Line */}
          {breakEvenInRange &&
            exactBreakEvenDailyCalls !== null &&
            breakEvenDailyCalls !== null && (
              <g>
                <line
                  x1={xScale(exactBreakEvenDailyCalls)}
                  y1={linePad.top}
                  x2={xScale(exactBreakEvenDailyCalls)}
                  y2={linePad.top + plotH}
                  stroke="var(--color-danger)"
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                />
                <rect
                  x={Math.min(
                    lineWidth - linePad.right - 116,
                    Math.max(linePad.left + 2, xScale(exactBreakEvenDailyCalls) - 56)
                  )}
                  y={linePad.top - 24}
                  width={116}
                  height={20}
                  rx={5}
                  fill="var(--color-danger)"
                  fillOpacity={0.18}
                  stroke="var(--color-danger)"
                  strokeWidth={1}
                />
                <text
                  x={Math.min(
                    lineWidth - linePad.right - 58,
                    Math.max(linePad.left + 60, xScale(exactBreakEvenDailyCalls) + 2)
                  )}
                  y={linePad.top - 10}
                  textAnchor="middle"
                  fill="var(--color-danger)"
                  fontSize={10}
                  fontWeight={700}
                  fontFamily="var(--font-mono)"
                >
                  損益平衡 {breakEvenDailyCalls} 次/日
                </text>
              </g>
            )}

          {/* Strategy Lines */}
          {(['standard', 'implicit', 'explicit', 'batch'] as StrategyId[]).map((id) => {
            const s = STRATEGY_STYLE[id];
            return (
              <path
                key={id}
                d={buildPath(id)}
                fill="none"
                stroke={s.color}
                strokeWidth={s.strokeWidth}
                strokeDasharray={s.dash || undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Crosshair vertical line for active / hovered point */}
          <line
            x1={xScale(activePoint.dailyCalls)}
            y1={linePad.top}
            x2={xScale(activePoint.dailyCalls)}
            y2={linePad.top + plotH}
            stroke="var(--color-info)"
            strokeWidth={1.25}
            strokeOpacity={0.7}
            strokeDasharray="2 3"
          />

          {/* Distinct marker shapes on active point */}
          {(['standard', 'implicit', 'explicit', 'batch'] as StrategyId[]).map((id) => {
            const s = STRATEGY_STYLE[id];
            return (
              <g key={id}>
                {renderMarker(
                  s.markerShape,
                  xScale(activePoint.dailyCalls),
                  yScale(activePoint[id]),
                  s.color,
                  4.5
                )}
              </g>
            );
          })}

          {/* Invisible accessible crosshair focus targets */}
          {curvePoints
            .filter((_, idx) => idx % 4 === 0 || curvePoints[idx].dailyCalls === inputs.dailyCalls)
            .map((pt) => {
              const actualIdx = curvePoints.indexOf(pt);
              return (
                <circle
                  key={pt.dailyCalls}
                  cx={xScale(pt.dailyCalls)}
                  cy={yScale(pt.standard)}
                  r={10}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`每日 ${pt.dailyCalls} 次：一般 ${formatUsd(pt.standard)}，隱式 ${formatUsd(pt.implicit)}，顯式 ${formatUsd(pt.explicit)}，Batch ${formatUsd(pt.batch)}`}
                  onFocus={() => setHoveredIdx(actualIdx)}
                  onBlur={() => setHoveredIdx(null)}
                />
              );
            })}
        </svg>

        {/* Keyboard-friendly inspect slider */}
        <div className="mt-2 flex items-center gap-3 text-[11px] text-fg-muted">
          <label htmlFor="ch5-curve-inspect" className="shrink-0">
            鍵盤檢視點：
          </label>
          <input
            id="ch5-curve-inspect"
            type="range"
            min={0}
            max={curvePoints.length - 1}
            value={hoveredIdx ?? Math.max(0, curvePoints.findIndex((p) => p.dailyCalls === activePoint.dailyCalls))}
            onChange={(e) => setHoveredIdx(Number(e.target.value))}
            className="h-1.5 flex-1 accent-info"
          />
          <button
            type="button"
            onClick={() => setHoveredIdx(null)}
            className="rounded border border-border bg-muted px-2 py-0.5 text-[10px] text-fg hover:border-info/60"
          >
            回到目前設定
          </button>
        </div>
      </div>

      {/* Accessible Raw Data Table Fallback */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface/60">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <caption className="border-b border-border bg-muted/50 px-4 py-2 text-left font-mono text-[11px] font-semibold text-fg">
            數值對照表（30 天費用結構明細，單位：USD）
          </caption>
          <thead className="border-b border-border bg-muted/30 text-fg-muted">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">
                方案
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                固定前綴輸入
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                動態輸入＋輸出
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                快取儲存費
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                月費合計
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                相對 Standard
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {strategies.map((s) => {
              const isTrap = s.id === 'explicit' && result.explicitMoreExpensiveThanStandard;
              const dynAndOut = s.monthlyDynamicInputCost + s.monthlyOutputCost;
              return (
                <tr key={s.id} className="hover:bg-muted/35">
                  <th scope="row" className="px-4 py-2.5 font-medium text-fg">
                    <div>{s.label}</div>
                    <div className="text-[10px] font-normal text-fg-muted">{s.latencyLabel}</div>
                  </th>
                  <td className="px-3 py-2.5 text-right font-mono text-fg">
                    {formatUsd(s.monthlyStaticInputCost)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-fg">
                    {formatUsd(dynAndOut)}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-mono ${
                      s.monthlyStorageCost > 0 ? 'font-semibold text-warning' : 'text-fg-muted'
                    }`}
                  >
                    {formatUsd(s.monthlyStorageCost)}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-mono font-bold ${
                      isTrap ? 'text-danger' : s.id === result.bestStrategy.id ? 'text-accent' : 'text-fg'
                    }`}
                  >
                    {formatUsd(s.monthlyTotal)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono ${
                      s.id === 'standard'
                        ? 'text-fg-muted'
                        : isTrap
                          ? 'font-semibold text-danger'
                          : s.savingsVsStandard > 0.005
                            ? 'font-semibold text-accent'
                            : 'text-fg-muted'
                    }`}
                  >
                    {s.id === 'standard'
                      ? '基準'
                      : !s.active
                        ? '未啟用'
                        : isExplicitTrapLabel(isTrap, s.savingsVsStandard, s.savingsPercent)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function isExplicitTrapLabel(isTrap: boolean, savings: number, pct: number): string {
  if (isTrap) {
    return `+${formatUsd(Math.abs(savings))}（更貴）`;
  }
  return `-${formatUsd(savings)}（省 ${Math.round(pct)}%）`;
}
