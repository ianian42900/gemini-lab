export type FlowNodeStatus = 'idle' | 'active' | 'success' | 'warning' | 'error';

export interface FlowNode {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  tone?: 'default' | 'info' | 'accent' | 'thinking' | 'warning' | 'danger';
}

export interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}
