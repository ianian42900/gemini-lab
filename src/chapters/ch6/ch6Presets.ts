import type { Ch6BlueprintConfig } from '../../types/state';

export type AgentRoleId = 'planner' | 'researcher' | 'executor' | 'reviewer';

export type McpToolId =
  | 'read_repo'
  | 'search_docs'
  | 'write_patch'
  | 'run_tests'
  | 'shell_admin_deploy'
  | 'db_write_prod';

export type SkillTriggerId =
  | 'on_schema_change'
  | 'on_pr_review'
  | 'max_retries_2'
  | 'human_approval_gate'
  | 'progressive_disclosure';

export type McpPrivilegeBadge = 'READ' | 'WRITE' | 'SAFE EXEC' | 'HIGH RISK EXEC' | 'HIGH RISK WRITE';

export interface AgentRoleMeta {
  id: AgentRoleId;
  label: string;
  enLabel: string;
  description: string;
  inputContract: string;
  outputContract: string;
  whenNeeded: string;
}

export interface McpToolMeta {
  id: McpToolId;
  label: string;
  badge: McpPrivilegeBadge;
  scope: 'read' | 'write' | 'exec';
  highRisk: boolean;
  description: string;
  permissionNote: string;
}

export interface SkillTriggerMeta {
  id: SkillTriggerId;
  label: string;
  category: 'trigger' | 'guardrail';
  categoryLabel: string;
  description: string;
  effect: string;
}

export interface BlueprintPreset {
  id: string;
  label: string;
  badge: string;
  tone: 'success' | 'info' | 'danger';
  description: string;
  config: Ch6BlueprintConfig;
}

export type DiagnosticSeverity = 'critical' | 'warning' | 'info';

export interface BlueprintDiagnostic {
  id: string;
  severity: DiagnosticSeverity;
  title: string;
  detail: string;
  remediation: string;
  nodeIds: string[];
  edgeIds: string[];
}

export interface SimulationStep {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  status: 'info' | 'success' | 'warning' | 'error';
  activeNodeIds: string[];
  activeEdgeIds: string[];
  traceDetail: string;
}

export const AGENT_ROLES: AgentRoleMeta[] = [
  {
    id: 'planner',
    label: 'Planner 任務拆解',
    enLabel: 'Planner',
    description: '將模糊需求轉為有順序、可驗收的子任務清單與中止條件。',
    inputContract: '使用者目標、受影響範圍與限制條件',
    outputContract: '結構化任務步驟、工具白名單與驗收準則',
    whenNeeded: '涉及多步驟修改、跨檔案協作或需要呼叫 ≥ 2 種工具時',
  },
  {
    id: 'researcher',
    label: 'Researcher 資料查證',
    enLabel: 'Researcher',
    description: '專責唯讀搜尋文件、程式碼脈絡與相依版本，不直接變更狀態。',
    inputContract: '查證問題清單、可搜尋路徑或文件來源',
    outputContract: '附引用位置的摘要、未知風險與假設驗證結果',
    whenNeeded: '問題高度仰賴外部規格、既有架構脈絡或跨模組相依時',
  },
  {
    id: 'executor',
    label: 'Executor 實際執行',
    enLabel: 'Executor',
    description: '依照計畫呼叫 MCP 工具產生 Patch、執行測試或完成具體動作。',
    inputContract: '明確子任務與最小授權的 MCP 工具清單',
    outputContract: '變更 Diff、工具執行結果與失敗錯誤碼',
    whenNeeded: '需要實際寫入檔案、呼叫外部 API 或執行自動化驗證時',
  },
  {
    id: 'reviewer',
    label: 'Reviewer 品質審查',
    enLabel: 'Reviewer',
    description: '獨立檢查安全性、型別契約與測試結果；決定 PASS 或退回修正。',
    inputContract: 'Diff 變更、測試輸出與驗收準則',
    outputContract: 'PASS / REVISE 判定、具體問題位置與重試建議',
    whenNeeded: '包含寫入／變更操作，且必須阻擋 Breaking Change 時',
  },
];

export const MCP_TOOLS: McpToolMeta[] = [
  {
    id: 'read_repo',
    label: 'read_repo',
    badge: 'READ',
    scope: 'read',
    highRisk: false,
    description: '唯讀讀取指定儲存庫的程式碼、diff 與 Schema 檔案。',
    permissionNote: '最小權限起點：可限制僅存取目標分支與白名單目錄。',
  },
  {
    id: 'search_docs',
    label: 'search_docs',
    badge: 'READ',
    scope: 'read',
    highRisk: false,
    description: '唯讀檢索內部技術文件、ADR 與 API 規範說明。',
    permissionNote: '零副作用操作，適合開放給 Planner 與 Researcher。',
  },
  {
    id: 'write_patch',
    label: 'write_patch',
    badge: 'WRITE',
    scope: 'write',
    highRisk: false,
    description: '在工作分支或暫存區套用程式碼修補 Diff（不直接推送主分支）。',
    permissionNote: '具備檔案變更能力，建議搭配 Reviewer 驗證閘道。',
  },
  {
    id: 'run_tests',
    label: 'run_tests',
    badge: 'SAFE EXEC',
    scope: 'exec',
    highRisk: false,
    description: '在隔離沙盒執行單元測試、型別檢查或 Linter 驗證。',
    permissionNote: '限制網路與寫入邊界，只回傳測試摘要與錯誤堆疊。',
  },
  {
    id: 'shell_admin_deploy',
    label: 'shell_admin_deploy',
    badge: 'HIGH RISK EXEC',
    scope: 'exec',
    highRisk: true,
    description: '具備管理員權限的 Shell 與正式環境部署指令執行入口。',
    permissionNote: '高風險：可能誤刪資源或中斷線上服務，必須強制人工審批。',
  },
  {
    id: 'db_write_prod',
    label: 'db_write_prod',
    badge: 'HIGH RISK WRITE',
    scope: 'write',
    highRisk: true,
    description: '直接對正式資料庫執行 INSERT / UPDATE / DELETE / Migration。',
    permissionNote: '高風險：不可逆資料毀損風險極高，禁止無人值守自動寫入。',
  },
];

export const SKILL_TRIGGERS: SkillTriggerMeta[] = [
  {
    id: 'on_schema_change',
    label: 'on_schema_change',
    category: 'trigger',
    categoryLabel: '觸發條件',
    description: '偵測到 OpenAPI、Pydantic Schema 或 TypeScript DTO 變更時啟動。',
    effect: '只在契約相關變更出現時載入技能指令，避免無關對話浪費 Token。',
  },
  {
    id: 'on_pr_review',
    label: 'on_pr_review',
    category: 'trigger',
    categoryLabel: '觸發條件',
    description: 'Pull Request 建立或新增 Commit 時自動觸發審查流程。',
    effect: '以 PR diff 作為受控輸入範圍，強化審查一致性。',
  },
  {
    id: 'max_retries_2',
    label: 'max_retries_2',
    category: 'guardrail',
    categoryLabel: '終止上限',
    description: '限制 Reviewer 退回重試最多 2 次，達標仍未通過即交還人類。',
    effect: '硬性切斷 Agent 彼此來回辯論造成的無窮死迴圈與帳單爆衝。',
  },
  {
    id: 'human_approval_gate',
    label: 'human_approval_gate',
    category: 'guardrail',
    categoryLabel: '人工審批閘道',
    description: '在任何高風險寫入、部署或不可逆操作前暫停並等待人員簽核。',
    effect: '落實 Human-in-the-loop，確保敏感權限不會在幻覺下直接執行。',
  },
  {
    id: 'progressive_disclosure',
    label: 'progressive_disclosure',
    category: 'guardrail',
    categoryLabel: '漸進式揭露',
    description: '依 Metadata → Instructions → On-demand 腳本三層按需載入內容。',
    effect: '顯著降低常駐 System Context 膨脹，並避免多個技能指令互相干擾。',
  },
];

export const BLUEPRINT_PRESETS: BlueprintPreset[] = [
  {
    id: 'safe-pr-review',
    label: '安全 PR 審查流（推薦）',
    badge: 'RECOMMENDED',
    tone: 'success',
    description: '最小權限唯讀 + 沙盒測試、獨立 Reviewer、2 次重試上限與漸進式揭露。',
    config: {
      agents: ['planner', 'executor', 'reviewer'],
      mcpTools: ['read_repo', 'search_docs', 'run_tests'],
      skillTriggers: ['on_schema_change', 'on_pr_review', 'max_retries_2', 'progressive_disclosure'],
    },
  },
  {
    id: 'research-and-implement',
    label: '研究＋實作多代理流',
    badge: 'FULL FLOW',
    tone: 'info',
    description: '完整四角色協作，開放 patch 寫入並強制人工審批與漸進式揭露。',
    config: {
      agents: ['planner', 'researcher', 'executor', 'reviewer'],
      mcpTools: ['read_repo', 'search_docs', 'write_patch', 'run_tests'],
      skillTriggers: ['on_pr_review', 'max_retries_2', 'human_approval_gate', 'progressive_disclosure'],
    },
  },
  {
    id: 'runaway-high-risk',
    label: '高風險失控腳本（故意搞壞）',
    badge: 'DANGER',
    tone: 'danger',
    description: '同時開啟部署 Shell 與正式 DB 寫入，卻移除重試上限、人工審批與漸進式揭露。',
    config: {
      agents: ['executor', 'reviewer'],
      mcpTools: ['read_repo', 'write_patch', 'shell_admin_deploy', 'db_write_prod'],
      skillTriggers: ['on_pr_review'],
    },
  },
];

export const SINGLE_VS_MULTI_MATRIX = [
  {
    dimension: '任務複雜度與分支',
    single: '線性、規則明確（例如：翻譯、摘要、單一 Schema 擷取）',
    multi: '跨多步驟規劃、需要工具回傳結果後動態調整下一步',
    recommendation: '多數日常任務先用單一工作流，別過早引入多代理',
  },
  {
    dimension: 'Token 成本與延遲',
    single: '低（1–2 次 API 呼叫，固定 Prompt 前綴容易快取）',
    multi: '高（每次交接都會重複帶入摘要與角色指示，成本乘以 3–8 倍）',
    recommendation: '先評估延遲預算與每次任務可接受的 Token 成本',
  },
  {
    dimension: '權限隔離與安全性',
    single: '共用同一份工具集合，較難區分「查證」與「寫入」角色',
    multi: '可把唯讀查證、寫入修補、獨立審查拆分不同 MCP 權限邊界',
    recommendation: '牽涉寫入或契約變更時，拆出獨立 Reviewer 價值最高',
  },
  {
    dimension: '除錯與可預測性',
    single: '高（單一呼叫鏈，重現與單元測試容易）',
    multi: '中低（需記錄交接追蹤 Log、強制重試上限與終止條件）',
    recommendation: '若沒有追蹤日誌與 max_retries，不建議上線多代理',
  },
];

export const DISCLOSURE_TIERS = [
  {
    id: 'tier1',
    tier: 'Tier 1',
    title: 'Metadata（常駐索引）',
    tokens: '~50 – 100 tokens',
    loadTiming: '啟動時常駐 Context',
    files: 'SKILL.md Frontmatter（name、description）',
    purpose: '讓模型快速判斷「這項任務該不該啟用這個技能」，而不把整本手冊塞進每一輪對話。',
  },
  {
    id: 'tier2',
    tier: 'Tier 2',
    title: 'Instructions（核心流程）',
    tokens: '~500 – 2,000 tokens',
    loadTiming: '命中觸發條件才載入',
    files: 'SKILL.md 正文（步驟、護欄、MCP 最小範圍、終止規則）',
    purpose: '提供可重複執行的標準作業流程與輸出格式，確保不同模型與人員跑出一致品質。',
  },
  {
    id: 'tier3',
    tier: 'Tier 3',
    title: 'Scripts & References（按需資源）',
    tokens: '0 – 按需讀取 / 執行',
    loadTiming: '執行特定子步驟時動態呼叫',
    files: 'scripts/validate.py、references/api-checklist.md',
    purpose: '把確定性檢查交給腳本、把長篇參考表移出主提示詞，進一步降低幻覺與 Context 膨脹。',
  },
];

export const AGENT_MAP = new Map(AGENT_ROLES.map((r) => [r.id, r]));
export const MCP_TOOL_MAP = new Map(MCP_TOOLS.map((t) => [t.id, t]));
export const SKILL_TRIGGER_MAP = new Map(SKILL_TRIGGERS.map((s) => [s.id, s]));

export function sanitizeCh6Config(config: Ch6BlueprintConfig): {
  agents: AgentRoleId[];
  mcpTools: McpToolId[];
  skillTriggers: SkillTriggerId[];
} {
  const validAgents = config.agents.filter((id): id is AgentRoleId => AGENT_MAP.has(id as AgentRoleId));
  const validTools = config.mcpTools.filter((id): id is McpToolId => MCP_TOOL_MAP.has(id as McpToolId));
  const validTriggers = config.skillTriggers.filter((id): id is SkillTriggerId =>
    SKILL_TRIGGER_MAP.has(id as SkillTriggerId)
  );
  return {
    agents: AGENT_ROLES.map((r) => r.id).filter((id) => validAgents.includes(id)),
    mcpTools: MCP_TOOLS.map((t) => t.id).filter((id) => validTools.includes(id)),
    skillTriggers: SKILL_TRIGGERS.map((s) => s.id).filter((id) => validTriggers.includes(id)),
  };
}

export function isSameBlueprint(a: Ch6BlueprintConfig, b: Ch6BlueprintConfig): boolean {
  const norm = (arr: string[]) => [...new Set(arr)].sort().join('|');
  return (
    norm(a.agents) === norm(b.agents) &&
    norm(a.mcpTools) === norm(b.mcpTools) &&
    norm(a.skillTriggers) === norm(b.skillTriggers)
  );
}

/**
 * Deterministic architecture defect scanner for Chapter 6 sandbox.
 */
export function scanBlueprint(rawConfig: Ch6BlueprintConfig): BlueprintDiagnostic[] {
  const { agents, mcpTools, skillTriggers } = sanitizeCh6Config(rawConfig);
  const findings: BlueprintDiagnostic[] = [];

  const hasPlanner = agents.includes('planner');
  const hasExecutor = agents.includes('executor');
  const hasReviewer = agents.includes('reviewer');

  const hasWritePatch = mcpTools.includes('write_patch');
  const highRiskTools = mcpTools.filter((id) => MCP_TOOL_MAP.get(id)?.highRisk);

  const hasMaxRetries = skillTriggers.includes('max_retries_2');
  const hasHumanGate = skillTriggers.includes('human_approval_gate');
  const hasProgressive = skillTriggers.includes('progressive_disclosure');

  if (agents.length === 0) {
    findings.push({
      id: 'no-agents',
      severity: 'info',
      title: '尚未配置執行代理',
      detail: '藍圖中沒有啟用任何 Agent 角色，任務觸發後將找不到負責執行的節點。',
      remediation: '至少啟用一個角色（例如單純查證可先選 Researcher，實作流程建議選 Planner + Executor）。',
      nodeIds: ['missing_agent', 'output'],
      edgeIds: ['e-trigger-missing'],
    });
  }

  if (hasReviewer && !hasMaxRetries) {
    findings.push({
      id: 'infinite-loop-risk',
      severity: 'critical',
      title: '死迴圈風險（Critical）',
      detail: '已啟用 Reviewer 退回審查機制，但缺少 max_retries_2 終止上限；模型意見分歧時將反覆來回重試並耗盡 Token。',
      remediation: '啟用 Skill 護欄 max_retries_2，並在達上限時強制升級給人工決策。',
      nodeIds: ['reviewer', 'guard_gate'],
      edgeIds: ['e-review-guard'],
    });
  }

  if (highRiskTools.length > 0 && !hasHumanGate) {
    findings.push({
      id: 'over-privileged-mcp',
      severity: 'critical',
      title: '過度授權／資料毀損風險（Critical）',
      detail: `已掛載高風險 MCP 工具（${highRiskTools.join('、')}），但未啟用 human_approval_gate 人工審批閘道。`,
      remediation: '立即啟用 human_approval_gate，或移除不必要的高風險工具以回歸最小權限原則。',
      nodeIds: ['mcp_boundary', 'guard_gate'],
      edgeIds: ['e-mcp-guard'],
    });
  }

  if (hasExecutor && hasWritePatch && !hasReviewer) {
    findings.push({
      id: 'missing-review-gate',
      severity: 'warning',
      title: '缺乏驗證閘道（Warning）',
      detail: 'Executor 持有 write_patch 寫入權限，卻沒有獨立的 Reviewer 把關輸出品質與破壞性變更。',
      remediation: '加入 Reviewer 角色負責檢查 diff 與測試結果，避免錯誤直接流向下游。',
      nodeIds: ['executor', 'mcp_boundary', 'output'],
      edgeIds: ['e-guard-output'],
    });
  }

  if (hasExecutor && !hasPlanner && mcpTools.length >= 2) {
    findings.push({
      id: 'goal-drift-risk',
      severity: 'warning',
      title: '目標漂移風險（Warning）',
      detail: `Executor 直接面對 ${mcpTools.length} 項 MCP 工具且缺乏 Planner 事前拆解，容易在多步驟執行時偏離原始目標或誤呼工具。`,
      remediation: '啟用 Planner 角色先產生明確步驟與工具白名單，再交給 Executor 執行。',
      nodeIds: ['trigger', 'executor'],
      edgeIds: ['e-chain-0'],
    });
  }

  if (agents.length >= 2 && !hasProgressive) {
    findings.push({
      id: 'context-bloat',
      severity: 'warning',
      title: 'Context 膨脹與 Token 浪費（Warning）',
      detail: `目前配置 ${agents.length} 個代理，卻未啟用 progressive_disclosure；所有技能說明與參考資料會在每輪交接中全量重複載入。`,
      remediation: '啟用 progressive_disclosure，將 SKILL.md 拆為 Metadata → Instructions → On-demand 三層載入。',
      nodeIds: ['skill_ctx'],
      edgeIds: ['e-trigger-ctx'],
    });
  }

  return findings;
}

/**
 * Builds deterministic simulation handover steps based on current blueprint & findings.
 */
export function buildSimulationSteps(
  rawConfig: Ch6BlueprintConfig,
  diagnostics: BlueprintDiagnostic[]
): SimulationStep[] {
  const { agents, mcpTools, skillTriggers } = sanitizeCh6Config(rawConfig);
  const triggerLabels = skillTriggers.filter(
    (t) => SKILL_TRIGGER_MAP.get(t)?.category === 'trigger'
  );
  const hasProgressive = skillTriggers.includes('progressive_disclosure');
  const hasMaxRetries = skillTriggers.includes('max_retries_2');
  const hasHumanGate = skillTriggers.includes('human_approval_gate');
  const highRiskTools = mcpTools.filter((id) => MCP_TOOL_MAP.get(id)?.highRisk);

  const steps: SimulationStep[] = [];
  const tick = (n: number) => `T+${(n * 0.4).toFixed(1)}s`;

  steps.push({
    id: 'step-trigger',
    timestamp: tick(0),
    actor: 'Skill Trigger',
    action:
      triggerLabels.length > 0
        ? `命中觸發條件：${triggerLabels.join(', ')}`
        : '手動觸發工作流（未指定條件觸發器）',
    status: triggerLabels.length > 0 ? 'info' : 'warning',
    activeNodeIds: ['trigger', 'skill_ctx'],
    activeEdgeIds: ['e-trigger-ctx'],
    traceDetail: hasProgressive
      ? '漸進式揭露啟用：先讀取 Tier 1 Metadata（~80 tokens），確認命中後才載入 Tier 2 Instructions（~950 tokens）。'
      : '未啟用漸進式揭露：一次將所有規則與參考表全量塞入 Context（預估 > 6,500 tokens）。',
  });

  if (agents.length === 0) {
    steps.push({
      id: 'step-missing',
      timestamp: tick(1),
      actor: 'Router',
      action: '無法分派任務：藍圖未配置任何 Agent 角色',
      status: 'error',
      activeNodeIds: ['missing_agent'],
      activeEdgeIds: ['e-trigger-missing'],
      traceDetail: '請至少選擇 1 個執行角色（Planner / Researcher / Executor / Reviewer）後再重新模擬。',
    });
    return steps;
  }

  let stepIdx = 1;
  agents.forEach((agentId, idx) => {
    const role = AGENT_MAP.get(agentId);
    if (!role) return;
    const edgeId = `e-chain-${idx}`;

    if (agentId === 'planner') {
      steps.push({
        id: `step-${agentId}`,
        timestamp: tick(stepIdx++),
        actor: 'Planner',
        action: '拆解子任務、指定工具白名單與驗收準則',
        status: 'info',
        activeNodeIds: ['planner'],
        activeEdgeIds: [edgeId],
        traceDetail: `輸出 3 個循序子任務，授權 MCP 範圍：${mcpTools.length > 0 ? mcpTools.join(', ') : '無外部工具'}。`,
      });
    } else if (agentId === 'researcher') {
      const readTools = mcpTools.filter((id) => MCP_TOOL_MAP.get(id)?.scope === 'read');
      steps.push({
        id: `step-${agentId}`,
        timestamp: tick(stepIdx++),
        actor: 'Researcher',
        action: '唯讀檢索檔案脈絡與規格限制',
        status: 'info',
        activeNodeIds: ['researcher', ...(readTools.length > 0 ? ['mcp_boundary'] : [])],
        activeEdgeIds: [edgeId],
        traceDetail:
          readTools.length > 0
            ? `透過唯讀 MCP（${readTools.join(', ')}）收集上下文並產出附引用摘要。`
            : '未掛載唯讀 MCP 工具，僅依輸入 Prompt 進行靜態分析。',
      });
    } else if (agentId === 'executor') {
      const driftRisk = !agents.includes('planner') && mcpTools.length >= 2;
      steps.push({
        id: `step-${agentId}`,
        timestamp: tick(stepIdx++),
        actor: 'Executor',
        action:
          mcpTools.length > 0
            ? `呼叫 MCP 工具：${mcpTools.join(', ')}`
            : '產生純文字分析草稿（未呼叫外部工具）',
        status: highRiskTools.length > 0 && !hasHumanGate ? 'error' : driftRisk ? 'warning' : 'info',
        activeNodeIds: ['executor', 'mcp_boundary'],
        activeEdgeIds: [edgeId, 'e-agent-mcp'],
        traceDetail:
          highRiskTools.length > 0 && !hasHumanGate
            ? `警報：Executor 直接取得高風險工具（${highRiskTools.join(', ')}）且缺少人工審批阻斷！`
            : driftRisk
              ? '警告：缺乏 Planner 前置拆解，Executor 需自行在多工具間決定呼叫順序，存在目標漂移風險。'
              : '遵循最小權限邊界執行完成，並將 Diff / 輸出交接給下一節點。',
      });
    } else if (agentId === 'reviewer') {
      const loopRisk = !hasMaxRetries;
      steps.push({
        id: `step-${agentId}`,
        timestamp: tick(stepIdx++),
        actor: 'Reviewer',
        action: loopRisk ? '判定 REVISE → 退回重試（無上限！）' : '檢查型別契約、安全與重試上限',
        status: loopRisk ? 'error' : 'info',
        activeNodeIds: ['reviewer', 'guard_gate'],
        activeEdgeIds: [edgeId, 'e-review-guard'],
        traceDetail: loopRisk
          ? '警報：缺少 max_retries_2 終止規則，退回後可能無限循環（Retry #3 → #4 → #5…）。'
          : '已套用 max_retries_2 護欄：第 1 次修正檢查 PASS，未超過上限 2 次。',
      });
    }
  });

  const criticalCount = diagnostics.filter((d) => d.severity === 'critical').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  if (highRiskTools.length > 0) {
    steps.push({
      id: 'step-human-gate',
      timestamp: tick(stepIdx++),
      actor: 'Human Gate',
      action: hasHumanGate
        ? '攔截高風險操作，等待工程師人工簽核'
        : '護欄缺失：高風險指令未經人工審批直接放行',
      status: hasHumanGate ? 'warning' : 'error',
      activeNodeIds: ['mcp_boundary', 'guard_gate'],
      activeEdgeIds: ['e-mcp-guard'],
      traceDetail: hasHumanGate
        ? `已暫停 ${highRiskTools.join(', ')} 呼叫，輸出風險摘要與 Rollback 步驟供人工確認。`
        : `危險：${highRiskTools.join(', ')} 可能造成不可逆線上中斷或正式資料庫毀損。`,
    });
  }

  steps.push({
    id: 'step-final',
    timestamp: tick(stepIdx),
    actor: 'Result',
    action:
      criticalCount > 0
        ? `模擬結束：攔截到 ${criticalCount} 項 Critical、${warningCount} 項 Warning 缺陷`
        : warningCount > 0
          ? `模擬結束：可執行，但建議修正 ${warningCount} 項 Warning 風險`
          : '模擬結束：全部護欄通過，藍圖可安全匯出為 SKILL.md',
    status: criticalCount > 0 ? 'error' : warningCount > 0 ? 'warning' : 'success',
    activeNodeIds: ['guard_gate', 'output'],
    activeEdgeIds: ['e-guard-output'],
    traceDetail:
      criticalCount > 0
        ? '請依據右側「架構缺陷掃描器」紅燈項目補齊終止上限與人工審批閘道後再次驗證。'
        : '最小權限邊界、終止條件與漸進式揭露狀態已同步反映至下方 SKILL.md 預覽。',
  });

  return steps;
}

/**
 * Generates a standards-compliant SKILL.md string (pure client-side text).
 */
export function generateSkillMarkdown(rawConfig: Ch6BlueprintConfig): string {
  const { agents, mcpTools, skillTriggers } = sanitizeCh6Config(rawConfig);

  const hasPlanner = agents.includes('planner');
  const hasResearcher = agents.includes('researcher');
  const hasExecutor = agents.includes('executor');
  const hasReviewer = agents.includes('reviewer');

  const triggerOnly = skillTriggers.filter(
    (t) => SKILL_TRIGGER_MAP.get(t)?.category === 'trigger'
  );
  const hasMaxRetries = skillTriggers.includes('max_retries_2');
  const hasHumanGate = skillTriggers.includes('human_approval_gate');
  const hasProgressive = skillTriggers.includes('progressive_disclosure');

  const readOnlyTools = mcpTools.filter((id) => MCP_TOOL_MAP.get(id)?.scope === 'read');
  const writeTools = mcpTools.filter((id) => MCP_TOOL_MAP.get(id)?.scope === 'write');
  const execTools = mcpTools.filter((id) => MCP_TOOL_MAP.get(id)?.scope === 'exec');
  const highRiskTools = mcpTools.filter((id) => MCP_TOOL_MAP.get(id)?.highRisk);

  const skillName =
    triggerOnly.includes('on_schema_change') && triggerOnly.includes('on_pr_review')
      ? 'pr-schema-guard'
      : triggerOnly.includes('on_schema_change')
        ? 'schema-contract-reviewer'
        : triggerOnly.includes('on_pr_review')
          ? 'pr-workflow-assistant'
          : 'custom-agent-workflow';

  const triggerDesc =
    triggerOnly.length > 0
      ? triggerOnly
          .map((t) => (t === 'on_schema_change' ? 'Schema/DTO 變更' : 'PR 審查流程'))
          .join(' 或 ')
      : '工程師手動呼叫時';

  const workflowLines: string[] = [];
  let idx = 1;
  if (hasPlanner) {
    workflowLines.push(`${idx++}. **Planner（任務拆解）**：列出變更範圍、受影響契約與工具白名單，禁止超出範圍修改。`);
  }
  if (hasResearcher) {
    workflowLines.push(`${idx++}. **Researcher（唯讀查證）**：先查閱相關文件與程式碼脈絡，輸出附引用位置的摘要。`);
  }
  if (hasExecutor) {
    workflowLines.push(
      `${idx++}. **Executor（受控執行）**：僅使用授權的 MCP 工具執行${mcpTools.length > 0 ? `（${mcpTools.join('、')}）` : '純文字分析'}，並附上執行紀錄。`
    );
  }
  if (hasReviewer) {
    workflowLines.push(`${idx++}. **Reviewer（品質審查）**：獨立檢驗 Breaking Change、安全邊界與測試結果，輸出 \`PASS\` 或 \`REVISE\`。`);
  }
  if (workflowLines.length === 0) {
    workflowLines.push('1. **尚未配置 Agent 角色**：請先於上方沙盒至少勾選一個代理角色。');
  }

  const mcpScopeLines: string[] = [];
  if (readOnlyTools.length > 0) mcpScopeLines.push(`- **唯讀（READ）**：\`${readOnlyTools.join('`, `')}\``);
  if (writeTools.length > 0) mcpScopeLines.push(`- **寫入（WRITE）**：\`${writeTools.join('`, `')}\``);
  if (execTools.length > 0) mcpScopeLines.push(`- **執行（EXEC）**：\`${execTools.join('`, `')}\``);
  if (mcpScopeLines.length === 0) mcpScopeLines.push('- **零外部工具權限**：僅進行文字分析與建議產出。');
  if (highRiskTools.length > 0) {
    mcpScopeLines.push(
      hasHumanGate
        ? `- **高風險隔離**：\`${highRiskTools.join('`, `')}\` 必須通過人工審批閘道後方可執行。`
        : `- **[WARNING] 高風險未受控**：\`${highRiskTools.join('`, `')}\` 尚未綁定人工審批閘道，請勿直接部署。`
    );
  } else {
    mcpScopeLines.push('- **禁止操作**：未經授權不得執行 Shell 部署或寫入正式資料庫。');
  }

  const guardrailLines: string[] = [
    hasMaxRetries
      ? '- **終止上限**：Reviewer 最多退回修正 **2 次**（`max_retries_2`）；超過上限立即停止並交由人類接手。'
      : '- **[CRITICAL] 缺乏終止上限**：建議加入 `max_retries_2` 以防多代理死迴圈。',
    hasHumanGate
      ? '- **人工審批閘道**：任何高風險寫入、部署或不可逆操作前，必須暫停並等待工程師簽核（`human_approval_gate`）。'
      : highRiskTools.length > 0
        ? '- **[CRITICAL] 缺乏人工審批閘道**：已啟用高風險工具但未設定簽核阻斷。'
        : '- **人工審批策略**：目前僅包含低風險工具；若未來新增部署或 DB 寫入，須強制開啟人工審批。',
    hasProgressive
      ? '- **漸進式揭露（Progressive Disclosure）**：常駐僅保留 YAML Frontmatter；命中觸發條件才載入本檔指令；詳細檢查表與腳本置於 `references/` 與 `scripts/` 按需讀取。'
      : '- **[WARNING] 未啟用漸進式揭露**：目前指令與參考內容易全量常駐 Context，建議拆分三層結構以節省 Token。',
  ];

  const triggerList =
    triggerOnly.length > 0 ? triggerOnly.map((t) => `\`${t}\``).join('、') : '手動啟用';

  return `---
name: ${skillName}
description: 執行受控的 ${agents.length > 0 ? agents.join(' → ') : 'unassigned'} 工作流與最小權限 MCP 邊界檢查；僅於${triggerDesc}觸發。
---

# ${skillName}

## 1. 觸發條件與漸進式揭露
- **啟用時機**：${triggerList}
- **Tier 1（Metadata）**：常駐 \`name\` 與 \`description\`，供路由判斷是否命中。
- **Tier 2（Instructions）**：命中觸發條件後才載入本節步驟與護欄。
- **Tier 3（On-demand）**：大型規範表與確定性驗證腳本請放進 \`references/\` 與 \`scripts/\` 按需讀取。

## 2. 代理分工與交接契約
${workflowLines.join('\n')}

## 3. 最小權限 MCP 工具範圍
${mcpScopeLines.join('\n')}

## 4. 護欄與終止條件
${guardrailLines.join('\n')}

## 5. 輸出格式
回傳精簡的結構化摘要：
- 狀態判定（\`PASS\` / \`REVISE\` / \`NEEDS_HUMAN_APPROVAL\`）
- 關鍵變更與受影響檔案 / 端點清單
- 風險項目與重試計數（\`attempt: X / ${hasMaxRetries ? '2' : 'unlimited'}\`）`;
}
