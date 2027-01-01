import { useId, type KeyboardEvent } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { FlowEdge, FlowNode } from '../../types/flow';

interface FlowDiagramProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
  activeNodeIds?: string[];
  activeEdgeIds?: string[];
  errorNodeIds?: string[];
  errorEdgeIds?: string[];
  successNodeIds?: string[];
  warningNodeIds?: string[];
  selectedNodeId?: string | null;
  onNodeClick?: (nodeId: string) => void;
  viewBoxWidth?: number;
  viewBoxHeight?: number;
  title?: string;
  caption?: string;
  className?: string;
}

const DEFAULT_WIDTH = 148;
const DEFAULT_HEIGHT = 60;

export function FlowDiagram({
  nodes,
  edges,
  activeNodeIds = [],
  activeEdgeIds = [],
  errorNodeIds = [],
  errorEdgeIds = [],
  successNodeIds = [],
  warningNodeIds = [],
  selectedNodeId = null,
  onNodeClick,
  viewBoxWidth = 880,
  viewBoxHeight = 200,
  title = '資料流向圖',
  caption,
  className = '',
}: FlowDiagramProps) {
  const reducedMotion = useReducedMotion();
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const arrowIdleId = `arrow-idle-${safeId}`;
  const arrowActiveId = `arrow-active-${safeId}`;
  const arrowErrorId = `arrow-error-${safeId}`;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const activeNodeSet = new Set(activeNodeIds);
  const activeEdgeSet = new Set(activeEdgeIds);
  const errorNodeSet = new Set(errorNodeIds);
  const errorEdgeSet = new Set(errorEdgeIds);
  const successNodeSet = new Set(successNodeIds);
  const warningNodeSet = new Set(warningNodeIds);

  const getEdgeCoords = (edge: FlowEdge) => {
    const src = nodeMap.get(edge.from);
    const dst = nodeMap.get(edge.to);
    if (!src || !dst) return null;

    const sw = src.width ?? DEFAULT_WIDTH;
    const sh = src.height ?? DEFAULT_HEIGHT;
    const dw = dst.width ?? DEFAULT_WIDTH;
    const dh = dst.height ?? DEFAULT_HEIGHT;

    const scx = src.x + sw / 2;
    const scy = src.y + sh / 2;
    const dcx = dst.x + dw / 2;
    const dcy = dst.y + dh / 2;

    const dx = dcx - scx;
    const dy = dcy - scy;

    let x1 = scx;
    let y1 = scy;
    let x2 = dcx;
    let y2 = dcy;

    if (Math.abs(dx) >= Math.abs(dy)) {
      x1 = dx >= 0 ? src.x + sw : src.x;
      x2 = dx >= 0 ? dst.x - 4 : dst.x + dw + 4;
      y1 = scy;
      y2 = dcy;
    } else {
      x1 = scx;
      x2 = dcx;
      y1 = dy >= 0 ? src.y + sh : src.y;
      y2 = dy >= 0 ? dst.y - 4 : dst.y + dh + 4;
    }

    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const path =
      Math.abs(y1 - y2) < 8 || Math.abs(x1 - x2) < 8
        ? `M ${x1} ${y1} L ${x2} ${y2}`
        : `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

    return { path, midX, midY };
  };

  const getNodeStroke = (node: FlowNode) => {
    if (errorNodeSet.has(node.id)) return 'var(--color-danger)';
    if (successNodeSet.has(node.id)) return 'var(--color-accent)';
    if (warningNodeSet.has(node.id)) return 'var(--color-warning)';
    if (activeNodeSet.has(node.id) || selectedNodeId === node.id) return 'var(--color-info)';
    if (node.tone === 'accent') return 'var(--color-accent)';
    if (node.tone === 'thinking') return 'var(--color-thinking)';
    if (node.tone === 'warning') return 'var(--color-warning)';
    if (node.tone === 'danger') return 'var(--color-danger)';
    if (node.tone === 'info') return 'var(--color-info)';
    return 'var(--color-border)';
  };

  const handleKeyDown = (e: KeyboardEvent<SVGGElement>, nodeId: string) => {
    if (!onNodeClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onNodeClick(nodeId);
    }
  };

  return (
    <figure
      className={`overflow-hidden rounded-xl border border-border bg-surface/80 ${className}`}
    >
      <div className="overflow-x-auto custom-scroll p-3 md:p-4">
        <svg
          viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
          className="block h-auto w-full min-w-[640px]"
          role="img"
          aria-labelledby={`flow-title-${safeId}`}
        >
          <title id={`flow-title-${safeId}`}>{title}</title>
          <defs>
            <marker
              id={arrowIdleId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--color-border)" />
            </marker>
            <marker
              id={arrowActiveId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--color-info)" />
            </marker>
            <marker
              id={arrowErrorId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--color-danger)" />
            </marker>
          </defs>

          {/* Subtle blueprint grid */}
          <g opacity="0.18">
            {Array.from({ length: Math.ceil(viewBoxWidth / 40) }).map((_, i) => (
              <line
                key={`v-${i}`}
                x1={i * 40}
                y1={0}
                x2={i * 40}
                y2={viewBoxHeight}
                stroke="var(--color-border)"
                strokeWidth="0.6"
              />
            ))}
            {Array.from({ length: Math.ceil(viewBoxHeight / 40) }).map((_, i) => (
              <line
                key={`h-${i}`}
                x1={0}
                y1={i * 40}
                x2={viewBoxWidth}
                y2={i * 40}
                stroke="var(--color-border)"
                strokeWidth="0.6"
              />
            ))}
          </g>

          {/* Edges */}
          {edges.map((edge) => {
            const coords = getEdgeCoords(edge);
            if (!coords) return null;
            const isError = errorEdgeSet.has(edge.id);
            const isActive = activeEdgeSet.has(edge.id);
            const strokeColor = isError
              ? 'var(--color-danger)'
              : isActive
                ? 'var(--color-info)'
                : 'var(--color-border)';
            const markerEnd = isError
              ? `url(#${arrowErrorId})`
              : isActive
                ? `url(#${arrowActiveId})`
                : `url(#${arrowIdleId})`;

            return (
              <g key={edge.id}>
                <path
                  d={coords.path}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isActive || isError ? 2.5 : 1.75}
                  strokeDasharray={edge.dashed && !isActive && !isError ? '5 5' : undefined}
                  markerEnd={markerEnd}
                  className={
                    (isActive || isError) && !reducedMotion ? 'svg-flow-animated' : undefined
                  }
                />
                {(isActive || isError) && !reducedMotion && (
                  <circle
                    r="4"
                    fill={isError ? 'var(--color-danger)' : 'var(--color-accent)'}
                  >
                    <animateMotion dur="1.6s" repeatCount="indefinite" path={coords.path} />
                  </circle>
                )}
                {edge.label && (
                  <g transform={`translate(${coords.midX}, ${coords.midY - 10})`}>
                    <rect
                      x={-Math.max(24, edge.label.length * 4.5)}
                      y={-10}
                      width={Math.max(48, edge.label.length * 9)}
                      height={16}
                      rx={4}
                      fill="var(--color-bg)"
                      stroke={strokeColor}
                      strokeWidth="0.75"
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      y={-2}
                      fill="var(--color-fg-muted)"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const w = node.width ?? DEFAULT_WIDTH;
            const h = node.height ?? DEFAULT_HEIGHT;
            const stroke = getNodeStroke(node);
            const isActive = activeNodeSet.has(node.id);
            const isError = errorNodeSet.has(node.id);
            const isSuccess = successNodeSet.has(node.id);
            const isSelected = selectedNodeId === node.id;
            const interactive = Boolean(onNodeClick);

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                role={interactive ? 'button' : undefined}
                tabIndex={interactive ? 0 : undefined}
                aria-label={interactive ? `${node.label}${node.sublabel ? `：${node.sublabel}` : ''}` : undefined}
                onClick={interactive ? () => onNodeClick?.(node.id) : undefined}
                onKeyDown={interactive ? (e) => handleKeyDown(e, node.id) : undefined}
                className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
              >
                {(isActive || isError || isSelected) && (
                  <rect
                    x={-4}
                    y={-4}
                    width={w + 8}
                    height={h + 8}
                    rx={14}
                    fill="none"
                    stroke={stroke}
                    strokeWidth="1.5"
                    opacity={reducedMotion ? 0.55 : 0.7}
                    className={!reducedMotion ? 'svg-node-pulse' : undefined}
                  />
                )}
                <rect
                  width={w}
                  height={h}
                  rx={10}
                  fill="var(--color-card)"
                  stroke={stroke}
                  strokeWidth={isActive || isError || isSuccess || isSelected ? 2.2 : 1.4}
                />
                {/* Status dot */}
                <circle
                  cx={14}
                  cy={14}
                  r={4}
                  fill={
                    isError
                      ? 'var(--color-danger)'
                      : isSuccess
                        ? 'var(--color-accent)'
                        : isActive
                          ? 'var(--color-info)'
                          : stroke
                  }
                />
                <text
                  x={w / 2}
                  y={node.sublabel ? h / 2 - 5 : h / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--color-fg)"
                  fontSize="12.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  {node.label}
                </text>
                {node.sublabel && (
                  <text
                    x={w / 2}
                    y={h / 2 + 13}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="var(--color-fg-muted)"
                    fontSize="10.5"
                    fontFamily="var(--font-sans)"
                  >
                    {node.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      {caption && (
        <figcaption className="border-t border-border/70 bg-muted/40 px-4 py-2 text-xs text-fg-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
