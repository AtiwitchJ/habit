// apps/web/src/components/HabitStackingDagHub.tsx
import React, { useState, useMemo } from 'react';
import {
  type HabitDagChain,
  type HabitDagNode,
  type ContextTrigger,
  createDefaultMorningDagChain,
  evaluateChainCascade,
  bypassNodeGracefully,
  evaluateContextTriggerMesh,
  computeDagChainMetrics,
  calculateDominoMomentum,
  detectCyclesInDag,
} from '@habit/core/habitStackingDag';

interface Props {
  onCheckInHabit?: (habitId: string, habitName: string) => void;
  onAwardPrana?: (amount: number) => void;
  userPrana?: number;
}

export const HabitStackingDagHub: React.FC<Props> = ({
  onCheckInHabit,
  onAwardPrana,
  userPrana = 100,
}) => {
  const [chain, setChain] = useState<HabitDagChain>(() => createDefaultMorningDagChain());
  const [selectedNodeId, setSelectedNodeId] = useState<string>('node_wake_coffee');
  const [activeSensorLog, setActiveSensorLog] = useState<string | null>(null);
  const [lastCascadeMessage, setLastCascadeMessage] = useState<string | null>(null);

  const metrics = useMemo(() => computeDagChainMetrics(chain), [chain]);
  const cycleInfo = useMemo(() => detectCyclesInDag(chain.nodes, chain.edges), [chain]);

  const selectedNode = useMemo(
    () => chain.nodes.find((n) => n.id === selectedNodeId) || chain.nodes[0],
    [chain.nodes, selectedNodeId]
  );

  // Incoming and outgoing edges for the selected node
  const incomingEdges = useMemo(
    () => chain.edges.filter((e) => e.targetNodeId === selectedNode?.id),
    [chain.edges, selectedNode?.id]
  );
  const outgoingEdges = useMemo(
    () => chain.edges.filter((e) => e.sourceNodeId === selectedNode?.id),
    [chain.edges, selectedNode?.id]
  );

  // Layout coordinates for SVG graph nodes
  // Organize nodes by topological rank in a responsive horizontal/vertical grid
  const nodePositions = useMemo(() => {
    const pos: Record<string, { x: number; y: number }> = {};
    const count = chain.nodes.length;
    const width = 760;
    const startX = 80;
    const stepX = count > 1 ? (width - 160) / (count - 1) : 0;

    chain.nodes.forEach((node, index) => {
      // Gentle sine curve wave for organic biological feel
      const yOffset = index % 2 === 0 ? 110 : 170;
      pos[node.id] = {
        x: Math.round(startX + index * stepX),
        y: yOffset,
      };
    });
    return pos;
  }, [chain.nodes]);

  // Handle completing a node
  const handleCompleteNode = (nodeId: string) => {
    const target = chain.nodes.find((n) => n.id === nodeId);
    if (!target) return;

    const evaluation = evaluateChainCascade(chain, nodeId);
    setChain(evaluation.updatedChain);
    setLastCascadeMessage(evaluation.summaryMessage);

    if (onCheckInHabit) {
      onCheckInHabit(target.habitId, target.habitTitle);
    }

    if (evaluation.pranaAwarded > 0 && onAwardPrana) {
      onAwardPrana(evaluation.pranaAwarded);
    }
  };

  // Handle graceful bypass
  const handleBypassNode = (nodeId: string) => {
    const target = chain.nodes.find((n) => n.id === nodeId);
    if (!target) return;

    const bypass = bypassNodeGracefully(chain, nodeId);
    setChain(bypass.updatedChain);
    setLastCascadeMessage(bypass.bypassMessage);
  };

  // Simulate context sensor trigger
  const handleSimulateTrigger = (trigger: ContextTrigger) => {
    const result = evaluateContextTriggerMesh(chain, {
      triggerType: trigger.triggerType,
      triggerValue: trigger.triggerValue,
    });

    if (result.primedNodeIds.length > 0) {
      setSelectedNodeId(result.primedNodeIds[0]);
      setActiveSensorLog(
        `📡 ตรวจพบเซนเซอร์ [${trigger.label}]: ไพรม์โหนด "${chain.nodes.find((n) => n.id === result.primedNodeIds[0])?.habitTitle}" ทันที!`
      );
    }
  };

  // Reset chain back to pending for testing & daily repeat
  const handleResetChain = () => {
    setChain((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => ({
        ...n,
        completionStatus: 'pending',
        completedAt: undefined,
      })),
      edges: createDefaultMorningDagChain().edges,
    }));
    setLastCascadeMessage('🔄 รีเซ็ตห่วงโซ่เริ่มต้นรอบใหม่เรียบร้อยแล้ว');
    setActiveSensorLog(null);
  };

  return (
    <div
      style={{
        background: '#ffffff',
        borderRadius: 20,
        padding: '24px',
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.06)',
        border: '1px solid #e2e8f0',
        marginBottom: 28,
        fontFamily: "'Nunito', 'Prompt', sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 16,
          borderBottom: '1px solid #f1f5f9',
          paddingBottom: 18,
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{ fontSize: 28 }}>⚡</span>
            <h2
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 800,
                color: '#0f172a',
                letterSpacing: '-0.02em',
              }}
            >
              ห่วงโซ่ซ้อนทับนิสัย & เครือข่ายเซนเซอร์บริบท (Habit Stacking DAG)
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 14, color: '#64748b' }}>
            {chain.title} · James Clear & BJ Fogg Chaining + Kahn's Topological Order & Domino Physics
          </p>
        </div>

        {/* Global Action / Stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            onClick={handleResetChain}
            style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              padding: '8px 14px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 700,
              color: '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>🔄</span> รีเซ็ตห่วงโซ่วันนี้
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div
          style={{
            background: '#f8fafc',
            padding: '12px 16px',
            borderRadius: 14,
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>ความคืบหน้าห่วงโซ่</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
            {metrics.completedCount} / {metrics.totalNodes} ({metrics.completionRatePct}%)
          </div>
        </div>

        <div
          style={{
            background: metrics.hasActiveSurge ? '#fef3c7' : '#f8fafc',
            padding: '12px 16px',
            borderRadius: 14,
            border: metrics.hasActiveSurge ? '1px solid #fde047' : '1px solid #e2e8f0',
          }}
        >
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Synaptic Surge</div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: metrics.hasActiveSurge ? '#b45309' : '#0f172a',
              marginTop: 4,
            }}
          >
            {metrics.hasActiveSurge ? '⚡ +20% XP ปลดล็อก!' : 'รอครบห่วงโซ่'}
          </div>
        </div>

        <div
          style={{
            background: '#f8fafc',
            padding: '12px 16px',
            borderRadius: 14,
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>เวลารวม (Critical Path)</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
            ~{metrics.criticalPathMinutes} นาที
          </div>
        </div>

        <div
          style={{
            background: '#f8fafc',
            padding: '12px 16px',
            borderRadius: 14,
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>แรงเชื่อมโยงเฉลี่ย</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#0284c7', marginTop: 4 }}>
            {Math.round(metrics.avgSynapticWeight * 100)}% Synapse
          </div>
        </div>

        <div
          style={{
            background: '#f8fafc',
            padding: '12px 16px',
            borderRadius: 14,
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>ความสำเร็จสะสม</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>
            {chain.totalCascadesCompleted} ครั้ง
          </div>
        </div>
      </div>

      {/* Last Cascade Feedback Alert */}
      {lastCascadeMessage && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            borderRadius: 12,
            padding: '12px 16px',
            fontSize: 14,
            fontWeight: 600,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span>✨</span>
          <span>{lastCascadeMessage}</span>
        </div>
      )}

      {/* Sensor Simulation Alert */}
      {activeSensorLog && (
        <div
          style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e40af',
            borderRadius: 12,
            padding: '12px 16px',
            fontSize: 14,
            fontWeight: 600,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span>📡</span>
          <span>{activeSensorLog}</span>
        </div>
      )}

      {/* Interactive SVG Network Graph (DAG Visualization) */}
      <div
        style={{
          background: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          padding: '16px',
          marginBottom: 20,
          overflowX: 'auto',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, color: '#64748b' }}>
          <span style={{ fontWeight: 700 }}>🌐 Directed Acyclic Graph (DAG) Topology</span>
          <span>คลิกที่โหนดเพื่อตรวจดูฟิสิกส์โดมิโน หรือเช็กอิน 1-Tap</span>
        </div>

        <svg
          viewBox="0 0 760 280"
          style={{ width: '100%', minWidth: 640, height: 280, display: 'block' }}
        >
          <defs>
            <linearGradient id="edgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="edgeGradBypass" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.8" />
            </linearGradient>
            <marker
              id="arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#3b82f6" />
            </marker>
            <marker
              id="arrowBypass"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#f59e0b" />
            </marker>
          </defs>

          {/* Render Directed Edges (Bezier curves) */}
          {chain.edges.map((edge) => {
            const src = nodePositions[edge.sourceNodeId];
            const tgt = nodePositions[edge.targetNodeId];
            if (!src || !tgt) return null;

            const isBypass = edge.id.startsWith('bypass_');
            const midX = (src.x + tgt.x) / 2;
            const midY = (src.y + tgt.y) / 2 + (isBypass ? 50 : 0);

            const pathD = `M ${src.x} ${src.y} Q ${midX} ${midY} ${tgt.x} ${tgt.y}`;

            return (
              <g key={edge.id}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={isBypass ? 'url(#edgeGradBypass)' : 'url(#edgeGrad)'}
                  strokeWidth={isBypass ? 2.5 : 3.5}
                  strokeDasharray={isBypass ? '4,4' : undefined}
                  markerEnd={isBypass ? 'url(#arrowBypass)' : 'url(#arrow)'}
                  style={{ opacity: 0.85 }}
                />
                {/* Synaptic weight pill */}
                <rect
                  x={midX - 34}
                  y={midY - 12}
                  width="68"
                  height="22"
                  rx="11"
                  fill="#ffffff"
                  stroke={isBypass ? '#f59e0b' : '#3b82f6'}
                  strokeWidth="1.5"
                  style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.06))' }}
                />
                <text
                  x={midX}
                  y={midY + 3}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={isBypass ? '#d97706' : '#1e40af'}
                >
                  {Math.round(edge.synapticWeight * 100)}% · {edge.delayMinutes}m
                </text>
              </g>
            );
          })}

          {/* Render Graph Nodes */}
          {chain.nodes.map((node) => {
            const pos = nodePositions[node.id];
            if (!pos) return null;

            const isSelected = selectedNode?.id === node.id;
            const isCompleted = node.completionStatus === 'completed';
            const isSkipped = node.completionStatus === 'skipped';

            let nodeFill = '#ffffff';
            let nodeStroke = '#cbd5e1';
            let iconBadge = node.icon || '📌';

            if (isCompleted) {
              nodeFill = '#f0fdf4';
              nodeStroke = '#22c55e';
            } else if (isSkipped) {
              nodeFill = '#fffbeb';
              nodeStroke = '#f59e0b';
            } else if (node.isAnchor) {
              nodeFill = '#faf5ff';
              nodeStroke = '#a855f7';
            }

            if (isSelected) {
              nodeStroke = '#3b82f6';
            }

            return (
              <g
                key={node.id}
                onClick={() => setSelectedNodeId(node.id)}
                style={{ cursor: 'pointer' }}
              >
                {/* Selection halo */}
                {isSelected && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="44"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="3"
                    strokeDasharray="4,4"
                    opacity="0.6"
                  />
                )}

                {/* Node Outer Circle */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="36"
                  fill={nodeFill}
                  stroke={nodeStroke}
                  strokeWidth={isSelected ? 3.5 : 2.5}
                  style={{
                    filter: isSelected
                      ? 'drop-shadow(0 6px 12px rgba(59, 130, 246, 0.25))'
                      : 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.05))',
                    transition: 'all 0.2s ease',
                  }}
                />

                {/* Node Icon */}
                <text
                  x={pos.x}
                  y={pos.y + 7}
                  textAnchor="middle"
                  fontSize="22"
                  style={{ userSelect: 'none' }}
                >
                  {isCompleted ? '✅' : iconBadge}
                </text>

                {/* Node Label Below */}
                <text
                  x={pos.x}
                  y={pos.y + 54}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#1e293b"
                  style={{ userSelect: 'none' }}
                >
                  {node.habitTitle.split(' ')[0]}
                </text>

                {/* Anchor tag or Status */}
                {node.isAnchor && (
                  <rect
                    x={pos.x - 28}
                    y={pos.y - 48}
                    width="56"
                    height="18"
                    rx="9"
                    fill="#9333ea"
                  />
                )}
                {node.isAnchor && (
                  <text
                    x={pos.x}
                    y={pos.y - 35}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#ffffff"
                  >
                    ANCHOR
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspection & 1-Tap Cascade Drawer */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
          marginBottom: 24,
        }}
      >
        {/* Node Detail Card */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: 16,
            border: '1px solid #e2e8f0',
            padding: '18px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 800,
                textTransform: 'uppercase',
                color: selectedNode?.isAnchor ? '#9333ea' : '#3b82f6',
                background: selectedNode?.isAnchor ? '#faf5ff' : '#eff6ff',
                padding: '4px 10px',
                borderRadius: 8,
              }}
            >
              {selectedNode?.isAnchor ? 'Anchor Keystone Habit' : 'Chained Target Habit'}
            </span>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color:
                  selectedNode?.completionStatus === 'completed'
                    ? '#16a34a'
                    : selectedNode?.completionStatus === 'skipped'
                    ? '#d97706'
                    : '#64748b',
              }}
            >
              สถานะ: {selectedNode?.completionStatus.toUpperCase()}
            </span>
          </div>

          <h3 style={{ margin: '0 0 8px 0', fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
            {selectedNode?.icon} {selectedNode?.habitTitle}
          </h3>

          <div style={{ display: 'flex', gap: 12, fontSize: 13, color: '#64748b', marginBottom: 14 }}>
            <span>⏱️ ใช้เวลา ~{selectedNode?.estimatedMinutes} นาที</span>
            <span>⚡ Executive Cost: {selectedNode?.energyCost}/10</span>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={selectedNode?.completionStatus === 'completed'}
              onClick={() => handleCompleteNode(selectedNode.id)}
              style={{
                flex: 1,
                minWidth: 140,
                background:
                  selectedNode?.completionStatus === 'completed'
                    ? '#cbd5e1'
                    : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff',
                border: 'none',
                padding: '10px 16px',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 800,
                cursor: selectedNode?.completionStatus === 'completed' ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
              }}
            >
              {selectedNode?.completionStatus === 'completed' ? '✅ ทำเสร็จแล้ว' : '⚡ 1-Tap เช็กอิน & ส่งต่อโดมิโน'}
            </button>

            <button
              type="button"
              disabled={selectedNode?.completionStatus === 'completed'}
              onClick={() => handleBypassNode(selectedNode.id)}
              style={{
                background: '#fffbeb',
                color: '#b45309',
                border: '1px solid #fde68a',
                padding: '10px 14px',
                borderRadius: 12,
                fontSize: 13,
                fontWeight: 700,
                cursor: selectedNode?.completionStatus === 'completed' ? 'not-allowed' : 'pointer',
              }}
            >
              🛡️ ทางลัดนุ่มนวล (Bypass)
            </button>
          </div>
        </div>

        {/* Domino Physics Inspector Card */}
        <div
          style={{
            background: '#f8fafc',
            borderRadius: 16,
            border: '1px solid #e2e8f0',
            padding: '18px',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: '#334155', marginBottom: 10 }}>
            🧮 ฟิสิกส์แรงส่งโดมิโน (Domino Physics & Transition Prompt)
          </div>

          {outgoingEdges.length > 0 ? (
            <div>
              {outgoingEdges.map((edge) => {
                const targetNode = chain.nodes.find((n) => n.id === edge.targetNodeId);
                const momentum = calculateDominoMomentum(selectedNode, edge);
                return (
                  <div
                    key={edge.id}
                    style={{
                      background: '#ffffff',
                      borderRadius: 12,
                      padding: '12px',
                      border: '1px solid #e2e8f0',
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                      ส่งต่อแรงกระตุ้นสู่: {targetNode?.habitTitle}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>
                      💬 "{edge.transitionPrompt}"
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                      <span style={{ color: '#16a34a', fontWeight: 700 }}>
                        โอกาสสำเร็จ: {Math.round(momentum.successProbability * 100)}%
                      </span>
                      <span style={{ color: '#2563eb', fontWeight: 700 }}>
                        ลดแรงต้านทาน: -{momentum.cognitiveResistanceReductionPct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: '#64748b', fontStyle: 'italic', paddingTop: 10 }}>
              โหนดนี้เป็นจุดสิ้นสุดของห่วงโซ่ (Leaf Node) เมื่อทำสำเร็จจะปลดล็อก Synaptic Surge ทันที!
            </div>
          )}
        </div>
      </div>

      {/* Contextual Sensory Trigger Mesh (Smart Prompts) */}
      <div
        style={{
          background: '#f8fafc',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          padding: '18px',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
              📡 เครือข่ายเซนเซอร์บริบท (Contextual Trigger Mesh)
            </h4>
            <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
              กระตุ้นเตือนนิสัยในเสี้ยววินาทีที่บริบทพร้อมที่สุด (NFC, Wi-Fi, ชาร์จแบต)
            </p>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#16a34a', background: '#dcfce7', padding: '4px 8px', borderRadius: 6 }}>
            {chain.triggers.filter((t) => t.isEnabled).length} เซนเซอร์พร้อมทำงาน
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {chain.triggers.map((trigger) => (
            <button
              key={trigger.id}
              type="button"
              onClick={() => handleSimulateTrigger(trigger)}
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                padding: '10px 14px',
                borderRadius: 12,
                fontSize: 13,
                fontWeight: 700,
                color: '#334155',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
              }}
            >
              <span>
                {trigger.triggerType === 'nfc_tag'
                  ? '🏷️'
                  : trigger.triggerType === 'wifi_ssid'
                  ? '📶'
                  : '🔌'}
              </span>
              <span>{trigger.label}</span>
              <span style={{ fontSize: 11, color: '#64748b', background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>
                จำลอง
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Kahn's Topological Order & Guardrail */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          fontSize: 12,
          color: '#64748b',
          borderTop: '1px solid #f1f5f9',
          paddingTop: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: '#16a34a', fontWeight: 800 }}>✅ ปลอดภัยจาก Deadlock:</span>
          <span>Kahn's Topological Order: {cycleInfo.topologicalOrder.join(' ➔ ')}</span>
        </div>
        <div>
          <span>Prana ในคลัง: <strong style={{ color: '#0284c7' }}>{userPrana} ✨</strong></span>
        </div>
      </div>
    </div>
  );
};
