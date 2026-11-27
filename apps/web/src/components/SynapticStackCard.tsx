import React, { useState, useEffect } from 'react';
import {
  type SynapticEdge,
  type PrimedAnchor,
  type DominoCascadeResult,
  createSynapticEdge,
  triggerAnchor,
  evaluateTargetCompletion,
  generateTwoMinuteBridge,
  computeSynapticStackMetrics,
  pruneExpiredPrimedAnchors,
} from '@habit/core/habitStacking';

const STACK_STORAGE_KEY = 'habit_synaptic_edges_v1';
const PRIMED_STORAGE_KEY = 'habit_synaptic_primed_v1';

const PRESET_EDGES: SynapticEdge[] = [
  createSynapticEdge({
    id: 'edge-morning-ritual',
    userId: 'local-user',
    anchorType: 'habit',
    anchorId: 'coffee_anchor',
    anchorLabel: '☕ ชงกาแฟยามเช้า',
    anchorIcon: '☕',
    targetHabitId: 'read_10_pages',
    targetHabitTitle: 'อ่านหนังสือ 10 หน้า',
    targetHabitIcon: '📖',
    latencyWindowMinutes: 20,
    momentumMultiplier: 1.5,
    initialStrength: 0.58, // reinforced_pathway
  }),
  createSynapticEdge({
    id: 'edge-work-focus',
    userId: 'local-user',
    anchorType: 'situational',
    anchorId: 'arrive_desk',
    anchorLabel: '🖥️ นั่งลงที่โต๊ะทำงาน',
    anchorIcon: '🖥️',
    targetHabitId: 'daily_priorities',
    targetHabitTitle: 'เขียน 3 ลำดับความสำคัญประจำวัน',
    targetHabitIcon: '🎯',
    latencyWindowMinutes: 15,
    momentumMultiplier: 1.75,
    initialStrength: 0.35, // fragile_synapse
  }),
];

interface SynapticStackCardProps {
  onCascadeReward?: (result: DominoCascadeResult) => void;
}

export const SynapticStackCard: React.FC<SynapticStackCardProps> = ({ onCascadeReward }) => {
  const [edges, setEdges] = useState<SynapticEdge[]>(() => {
    try {
      const stored = localStorage.getItem(STACK_STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    return PRESET_EDGES;
  });

  const [primed, setPrimed] = useState<PrimedAnchor[]>(() => {
    try {
      const stored = localStorage.getItem(PRIMED_STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  });

  const [now, setNow] = useState<number>(Date.now());
  const [lastEventMsg, setLastEventMsg] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  // Update clock every 5 seconds for live countdowns
  useEffect(() => {
    const timer = setInterval(() => {
      const cur = Date.now();
      setNow(cur);
      setPrimed((prev) => pruneExpiredPrimedAnchors(prev, cur));
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const saveEdges = (newEdges: SynapticEdge[]) => {
    setEdges(newEdges);
    try {
      localStorage.setItem(STACK_STORAGE_KEY, JSON.stringify(newEdges));
    } catch {}
  };

  const savePrimed = (newPrimed: PrimedAnchor[]) => {
    setPrimed(newPrimed);
    try {
      localStorage.setItem(PRIMED_STORAGE_KEY, JSON.stringify(newPrimed));
    } catch {}
  };

  const handleTriggerAnchor = (edge: SynapticEdge) => {
    const res = triggerAnchor(edges, primed, edge.anchorId, edge.anchorType, Date.now());
    saveEdges(res.updatedEdges);
    savePrimed(res.updatedPrimed);
    setLastEventMsg(`⚡ ยิง Cue [${edge.anchorLabel}] สำเร็จ! มีเวลา ${edge.latencyWindowMinutes} นาทีเพื่อรับ ${edge.momentumMultiplier}x Momentum!`);
  };

  const handleCompleteTarget = (edge: SynapticEdge, isBridge = false) => {
    const res = evaluateTargetCompletion(edges, primed, edge.targetHabitId, Date.now(), {
      baseXp: 25,
      baseGold: 10,
      isBridgeCompletion: isBridge,
    });

    saveEdges(res.updatedEdges);
    savePrimed(res.updatedPrimed);

    if (res.result) {
      setLastEventMsg(res.result.feedbackMessage);
      if (onCascadeReward) {
        onCascadeReward(res.result);
      }
    }
  };

  const metrics = computeSynapticStackMetrics(edges);

  const getStageColor = (stage: string) => {
    switch (stage) {
      case 'myelinated_reflex':
        return '#8b5cf6'; // Purple
      case 'reinforced_pathway':
        return '#0284c7'; // Sky
      case 'fragile_synapse':
        return '#f59e0b'; // Amber
      default:
        return '#64748b'; // Slate
    }
  };

  const getStageLabel = (stage: string) => {
    switch (stage) {
      case 'myelinated_reflex':
        return '👑 Myelinated Reflex (อัตโนมัติ)';
      case 'reinforced_pathway':
        return '🔷 Reinforced Pathway (มั่นคง)';
      case 'fragile_synapse':
        return '⚡ Fragile Synapse (กำลังฟอร์ม)';
      default:
        return '🌱 Unpaired (แรกเริ่ม)';
    }
  };

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, #fdf8f6 0%, #fef3c7 40%, #f3e8ff 100%)',
        border: '1.5px solid #e9d5ff',
        borderRadius: '18px',
        padding: '18px',
        boxShadow: '0 6px 18px rgba(139, 92, 246, 0.08)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
        }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.5rem' }}>🔗</span>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#4c1d95', fontWeight: 700 }}>
              Synaptic Habit Stacking & Behavioral Dominoes
            </h3>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#6b21a8' }}>
              พลังแห่งการผูกนิสัย (Hebbian Synapses) • {metrics.activeEdges} สายใยประสาท • {metrics.myelinatedCount} เส้นทางอัตโนมัติ
            </p>
          </div>
        </div>
        <button
          type="button"
          style={{
            background: 'rgba(255,255,255,0.7)',
            border: '1px solid #d8b4fe',
            borderRadius: '20px',
            padding: '4px 12px',
            fontSize: '0.8rem',
            color: '#6b21a8',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          {isExpanded ? 'ซ่อน ▲' : 'ดูสายใย ▼'}
        </button>
      </div>

      {lastEventMsg && (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 14px',
            background: 'rgba(255, 255, 255, 0.9)',
            borderLeft: '4px solid #8b5cf6',
            borderRadius: '8px',
            fontSize: '0.85rem',
            color: '#3b0764',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{lastEventMsg}</span>
          <button
            type="button"
            onClick={() => setLastEventMsg(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#9333ea', fontWeight: 'bold' }}
          >
            ✕
          </button>
        </div>
      )}

      {isExpanded && (
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {edges.map((edge) => {
            const activePrimedItem = primed.find((p) => p.targetHabitId === edge.targetHabitId);
            const remainingSec = activePrimedItem ? Math.max(0, Math.floor((activePrimedItem.expiresAt - now) / 1000)) : 0;
            const remainingMin = Math.ceil(remainingSec / 60);
            const isPrimed = Boolean(activePrimedItem && remainingSec > 0);

            return (
              <div
                key={edge.id}
                style={{
                  background: 'rgba(255, 255, 255, 0.85)',
                  border: isPrimed ? '2px solid #8b5cf6' : '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '14px',
                  boxShadow: isPrimed ? '0 0 14px rgba(139, 92, 246, 0.25)' : 'none',
                  transition: 'all 0.3s ease',
                }}
              >
                {/* Edge Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span
                    style={{
                      background: `${getStageColor(edge.automaticityStage)}15`,
                      color: getStageColor(edge.automaticityStage),
                      border: `1px solid ${getStageColor(edge.automaticityStage)}40`,
                      borderRadius: '12px',
                      padding: '3px 8px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {getStageLabel(edge.automaticityStage)}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    ความแข็งแกร่ง: <strong>{Math.round(edge.synapticStrength * 100)}%</strong> (สำเร็จ {edge.successfulResonanceCount} ครั้ง)
                  </span>
                </div>

                {/* Domino Flow: Anchor -> Axon -> Target */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    margin: '8px 0',
                    background: '#f8fafc',
                    padding: '10px 14px',
                    borderRadius: '10px',
                  }}
                >
                  {/* Anchor */}
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.25rem' }}>{edge.anchorIcon || '⚓'}</span>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Anchor (ตัวกระตุ้น)</div>
                      <div style={{ fontSize: '0.9rem', color: '#1e293b', fontWeight: 600 }}>{edge.anchorLabel}</div>
                    </div>
                  </div>

                  {/* Axon Connector */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '80px' }}>
                    <span style={{ fontSize: '0.75rem', color: isPrimed ? '#8b5cf6' : '#94a3b8', fontWeight: 700 }}>
                      {isPrimed ? `⚡ ${remainingMin} นาที!` : `➔ ${edge.momentumMultiplier}x`}
                    </span>
                    <div
                      style={{
                        width: '100%',
                        height: '4px',
                        background: isPrimed ? 'linear-gradient(90deg, #ec4899, #8b5cf6)' : '#cbd5e1',
                        borderRadius: '2px',
                        margin: '3px 0',
                      }}
                    />
                    <span style={{ fontSize: '0.65rem', color: '#64748b' }}>หน้าต่าง {edge.latencyWindowMinutes}m</span>
                  </div>

                  {/* Target Habit */}
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-end', textAlign: 'right' }}>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Chained Habit (เป้าหมาย)</div>
                      <div style={{ fontSize: '0.9rem', color: '#1e293b', fontWeight: 600 }}>{edge.targetHabitTitle}</div>
                    </div>
                    <span style={{ fontSize: '1.25rem' }}>{edge.targetHabitIcon || '🎯'}</span>
                  </div>
                </div>

                {/* Progress bar of Synaptic Strength */}
                <div style={{ margin: '8px 0 12px 0' }}>
                  <div style={{ width: '100%', height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.round(edge.synapticStrength * 100)}%`,
                        height: '100%',
                        background: getStageColor(edge.automaticityStage),
                        transition: 'width 0.5s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => handleTriggerAnchor(edge)}
                    style={{
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      padding: '6px 12px',
                      fontSize: '0.8rem',
                      color: '#334155',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    ⚡ ยิง Cue ({edge.anchorLabel.split(' ')[0]})
                  </button>

                  {isPrimed ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCompleteTarget(edge, false)}
                        style={{
                          background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '6px 14px',
                          fontSize: '0.8rem',
                          color: '#ffffff',
                          cursor: 'pointer',
                          fontWeight: 700,
                          boxShadow: '0 2px 6px rgba(109, 40, 217, 0.3)',
                        }}
                      >
                        🎯 Check-in รับ {edge.momentumMultiplier}x Momentum!
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCompleteTarget(edge, true)}
                        title="ทำฉบับย่อ 2 นาทีเพื่อรักษาสายใยประสาทเมื่อเวลาเหลือน้อย"
                        style={{
                          background: '#fdf4ff',
                          border: '1px solid #e879f9',
                          borderRadius: '8px',
                          padding: '6px 10px',
                          fontSize: '0.8rem',
                          color: '#a21caf',
                          cursor: 'pointer',
                          fontWeight: 600,
                        }}
                      >
                        🌉 2-Minute Bridge
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCompleteTarget(edge, false)}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '0.8rem',
                        color: '#475569',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      ✓ Check-in ปกติ
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
