import React, { useState, useMemo, useEffect } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  type SkillTreeDefinition,
  type TreeNodeDefinition,
  type UserNodeState,
  type NodeStatus,
  type NodeTier,
  type SynergyBuffDefinition,
  validateDAGTopology,
  calculateMasteryScore,
  resolveTreeStatuses,
  calculateActiveSynergies,
  commitUserNode,
  masterUserNode,
  getPrebuiltSkillTrees,
} from '@habit/core/skillTree';

const STORAGE_PROGRESS_KEY = 'habit_skill_trees_progress_v1';

interface Props {
  habits?: HabitRecord[];
  today?: LogicalDate;
  onCheckInHabit?: (habitId: string, amount?: number) => Promise<void> | void;
  onAwardPrana?: (amount: number) => void;
}

const TIER_META: Record<
  NodeTier,
  { labelTh: string; color: string; badge: string; icon: string }
> = {
  keystone: {
    labelTh: 'วิชาหลักค้ำจุน (Keystone)',
    color: 'text-amber-400',
    badge: 'bg-amber-950/60 border-amber-500/40 text-amber-300',
    icon: '🏛️',
  },
  major: {
    labelTh: 'วิชาเอก (Major)',
    color: 'text-cyan-400',
    badge: 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300',
    icon: '⭐',
  },
  minor: {
    labelTh: 'วิชารอง (Minor)',
    color: 'text-emerald-400',
    badge: 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300',
    icon: '🔹',
  },
  mastery: {
    labelTh: 'มงกุฎสำเร็จวิชา (Mastery)',
    color: 'text-violet-400',
    badge: 'bg-violet-950/60 border-violet-500/40 text-violet-300',
    icon: '👑',
  },
};

const STATUS_META: Record<
  NodeStatus,
  { labelTh: string; color: string; badge: string }
> = {
  locked: {
    labelTh: 'ล็อก (รอปลดล็อกวิชาขั้นต้น)',
    color: 'text-slate-400',
    badge: 'bg-slate-800/60 border-slate-700 text-slate-400',
  },
  available: {
    labelTh: 'พร้อมฝึกฝน (Available)',
    color: 'text-amber-400',
    badge: 'bg-amber-950/60 border-amber-500/40 text-amber-300 animate-pulse',
  },
  in_progress: {
    labelTh: 'กำลังฝึกฝน (In Progress)',
    color: 'text-cyan-400',
    badge: 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300',
  },
  mastered: {
    labelTh: 'สำเร็จวิชา (Mastered)',
    color: 'text-violet-400',
    badge: 'bg-violet-950/60 border-violet-500/40 text-violet-300',
  },
};

export const SkillTreeDashboard: React.FC<Props> = ({
  habits = [],
  today: _today,
  onCheckInHabit: _onCheckInHabit,
  onAwardPrana,
}) => {
  const trees = useMemo(() => getPrebuiltSkillTrees(), []);
  const [selectedTreeId, setSelectedTreeId] = useState<string>(trees[0]?.id || 'tree-morning-vitality');

  // Local state for user node progress
  const [userStatesMap, setUserStatesMap] = useState<Map<string, UserNodeState>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return new Map(Object.entries(parsed));
      }
    } catch (e) {
      console.warn('Failed to load skill tree progress from storage:', e);
    }
    return new Map();
  });

  // Save to localStorage whenever userStatesMap changes
  useEffect(() => {
    try {
      const obj = Object.fromEntries(userStatesMap.entries());
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(obj));
    } catch (e) {
      console.warn('Failed to persist skill tree progress:', e);
    }
  }, [userStatesMap]);

  const activeTree = useMemo(() => {
    return trees.find(t => t.id === selectedTreeId) || trees[0];
  }, [trees, selectedTreeId]);

  // DAG validation
  const dagCheck = useMemo(() => {
    return validateDAGTopology(activeTree.nodes);
  }, [activeTree]);

  // Resolved statuses for current tree nodes
  const resolvedStatuses = useMemo(() => {
    return resolveTreeStatuses(activeTree.nodes, userStatesMap);
  }, [activeTree.nodes, userStatesMap]);

  // Active synergy calculations
  const synergyResult = useMemo(() => {
    return calculateActiveSynergies(activeTree.synergies, userStatesMap);
  }, [activeTree.synergies, userStatesMap]);

  // Selected node for modal/inspector
  const [inspectingNode, setInspectingNode] = useState<TreeNodeDefinition | null>(null);

  // SVG Bezier Connections
  const connections = useMemo(() => {
    const lines: Array<{
      id: string;
      d: string;
      isUnlocked: boolean;
      isParentMastered: boolean;
    }> = [];

    const nodeMap = new Map(activeTree.nodes.map(n => [n.id, n]));

    for (const node of activeTree.nodes) {
      for (const prereqId of node.prerequisiteNodeIds) {
        const parent = nodeMap.get(prereqId);
        if (parent) {
          const dx = node.posX - parent.posX;
          const dy = node.posY - parent.posY;
          const cx1 = parent.posX;
          const cy1 = parent.posY + dy * 0.5;
          const cx2 = node.posX;
          const cy2 = parent.posY + dy * 0.5;

          const pStatus = resolvedStatuses.get(parent.id) || 'locked';
          const nStatus = resolvedStatuses.get(node.id) || 'locked';

          const isUnlocked = pStatus === 'mastered' || nStatus === 'in_progress' || nStatus === 'mastered';
          const isParentMastered = pStatus === 'mastered';

          lines.push({
            id: `${parent.id}->${node.id}`,
            d: `M ${parent.posX} ${parent.posY} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${node.posX} ${node.posY}`,
            isUnlocked,
            isParentMastered,
          });
        }
      }
    }
    return lines;
  }, [activeTree.nodes, resolvedStatuses]);

  // Handlers
  const handleCommitNode = (node: TreeNodeDefinition) => {
    const existing = userStatesMap.get(node.id);
    const updated = commitUserNode(node, existing);
    setUserStatesMap(prev => {
      const next = new Map(prev);
      next.set(node.id, updated);
      return next;
    });
    setInspectingNode(null);
  };

  const handleSimulateCheckin = (node: TreeNodeDefinition) => {
    const existing = userStatesMap.get(node.id) || commitUserNode(node);
    const updated: UserNodeState = {
      ...existing,
      currentStreak: existing.currentStreak + 1,
      currentHabitStrength: Math.min(100, existing.currentHabitStrength + 6),
      recent30DaysCompletionRate: Math.min(1.0, existing.recent30DaysCompletionRate + 0.05),
    };
    setUserStatesMap(prev => {
      const next = new Map(prev);
      next.set(node.id, updated);
      return next;
    });

    if (onAwardPrana) {
      onAwardPrana(5);
    }
  };

  const handleMasterNode = (node: TreeNodeDefinition) => {
    const existing = userStatesMap.get(node.id) || commitUserNode(node);
    const { updatedState, pranaAwarded } = masterUserNode(node, existing);

    setUserStatesMap(prev => {
      const next = new Map(prev);
      next.set(node.id, updatedState);
      return next;
    });

    if (onAwardPrana && pranaAwarded > 0) {
      onAwardPrana(pranaAwarded);
    }
    setInspectingNode(null);
  };

  const handleResetTreeProgress = () => {
    if (confirm(`คุณต้องการรีเซ็ตความคืบหน้าของกลุ่มดาว "${activeTree.title}" หรือไม่?`)) {
      setUserStatesMap(prev => {
        const next = new Map(prev);
        for (const n of activeTree.nodes) {
          next.delete(n.id);
        }
        return next;
      });
      setInspectingNode(null);
    }
  };

  // Inspecting node details
  const inspectedStatus = inspectingNode ? resolvedStatuses.get(inspectingNode.id) || 'locked' : 'locked';
  const inspectedUserState = inspectingNode ? userStatesMap.get(inspectingNode.id) : undefined;
  const inspectedMastery = inspectingNode ? calculateMasteryScore(inspectingNode, inspectedUserState) : null;

  return (
    <div className="space-y-6">
      {/* Top Banner & Tree Selector */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-3xl p-2 bg-indigo-950/60 border border-indigo-500/30 rounded-2xl">
                {activeTree.icon}
              </span>
              <div>
                <h1 className="text-2xl font-bold font-fredoka text-white tracking-wide">
                  {activeTree.title}
                </h1>
                <p className="text-sm text-slate-400 font-nunito mt-0.5">
                  {activeTree.description}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {trees.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTreeId(t.id);
                  setInspectingNode(null);
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-fredoka font-semibold transition-all duration-200 border flex items-center gap-2 ${
                  t.id === selectedTreeId
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.5)]'
                    : 'bg-slate-800/60 text-slate-400 border-slate-700/60 hover:text-white hover:bg-slate-800'
                }`}
              >
                <span>{t.icon}</span>
                <span>{t.title.split(' ')[0]}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={handleResetTreeProgress}
              className="px-3 py-2.5 rounded-2xl text-xs font-nunito text-slate-500 hover:text-red-400 hover:bg-red-950/30 border border-transparent hover:border-red-900/40 transition-colors"
              title="รีเซ็ตความคืบหน้าของกลุ่มดาวนี้"
            >
              🔄 รีเซ็ต
            </button>
          </div>
        </div>

        {/* Active Synergy Multipliers Bar */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-950/70 border border-indigo-900/40 rounded-2xl p-4 flex items-center gap-3">
            <span className="text-2xl">✨</span>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Active XP Boost
              </div>
              <div className="text-lg font-bold font-fredoka text-indigo-400">
                {synergyResult.totalXpMultiplier.toFixed(2)}x
                {synergyResult.totalXpMultiplier > 1.0 && (
                  <span className="text-xs text-indigo-300 font-normal ml-1">
                    (+{Math.round((synergyResult.totalXpMultiplier - 1.0) * 100)}%)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-amber-900/40 rounded-2xl p-4 flex items-center gap-3">
            <span className="text-2xl">💰</span>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Gold Synergy Multiplier
              </div>
              <div className="text-lg font-bold font-fredoka text-amber-400">
                {synergyResult.totalGoldMultiplier.toFixed(2)}x
                {synergyResult.totalGoldMultiplier > 1.0 && (
                  <span className="text-xs text-amber-300 font-normal ml-1">
                    (+{Math.round((synergyResult.totalGoldMultiplier - 1.0) * 100)}%)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-emerald-900/40 rounded-2xl p-4 flex items-center gap-3">
            <span className="text-2xl">🌿</span>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Anima Prana Flow
              </div>
              <div className="text-lg font-bold font-fredoka text-emerald-400">
                +{synergyResult.totalPranaTickBonus} Prana / วัน
              </div>
            </div>
          </div>
        </div>

        {/* Active Synergy Set Tags */}
        {synergyResult.activeSynergies.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-800 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-nunito font-semibold mr-1">ชุดบัฟที่เปิดใช้งาน:</span>
            {synergyResult.activeSynergies.map(syn => (
              <span
                key={syn.id}
                className="px-3 py-1 rounded-xl text-xs font-fredoka bg-violet-950/60 border border-violet-500/40 text-violet-300 flex items-center gap-1.5 shadow-[0_0_10px_rgba(139,92,246,0.3)]"
              >
                <span>{syn.icon}</span>
                <span>{syn.name}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Constellation SVG Canvas */}
      <div className="relative w-full h-[620px] bg-slate-950 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 select-none">
        {/* Starfield Gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/30 via-slate-950 to-black pointer-events-none" />

        {/* Legend Overlay Top-Right */}
        <div className="absolute top-4 right-4 z-10 flex flex-wrap gap-2 bg-slate-900/80 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-800 text-[11px] font-nunito text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <span>ล็อก</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            <span>พร้อมฝึก</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span>กำลังฝึก</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-400 shadow-[0_0_6px_#a78bfa]" />
            <span>สำเร็จวิชา</span>
          </div>
        </div>

        <svg className="w-full h-full" viewBox="0 0 500 620">
          <defs>
            <linearGradient id="activeSplineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.9" />
            </linearGradient>
            <filter id="splineGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="nodeGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Render Spline Connections */}
          {connections.map(conn => (
            <path
              key={conn.id}
              d={conn.d}
              fill="none"
              stroke={conn.isUnlocked ? 'url(#activeSplineGrad)' : '#1E293B'}
              strokeWidth={conn.isUnlocked ? 3.5 : 2}
              strokeDasharray={conn.isUnlocked ? 'none' : '5 5'}
              filter={conn.isUnlocked ? 'url(#splineGlow)' : undefined}
              className="transition-all duration-700"
            />
          ))}

          {/* Render Constellation Nodes */}
          {activeTree.nodes.map(node => {
            const status = resolvedStatuses.get(node.id) || 'locked';
            const userState = userStatesMap.get(node.id);
            const isInspected = inspectingNode?.id === node.id;

            return (
              <g
                key={node.id}
                transform={`translate(${node.posX}, ${node.posY})`}
                className="cursor-pointer group"
                onClick={() => setInspectingNode(node)}
              >
                {/* Available Pulse Wave */}
                {status === 'available' && (
                  <circle
                    r="36"
                    className="fill-none stroke-amber-400/40 animate-ping"
                    strokeWidth="1.5"
                  />
                )}

                {/* Mastered Prismatic Aura */}
                {status === 'mastered' && (
                  <circle
                    r="34"
                    className="fill-none stroke-violet-400/50"
                    strokeWidth="2"
                    filter="url(#nodeGlow)"
                  />
                )}

                {/* Inspecting Focus Ring */}
                {isInspected && (
                  <circle
                    r="38"
                    className="fill-none stroke-white/80 animate-spin"
                    strokeWidth="2"
                    strokeDasharray="8 6"
                  />
                )}

                {/* Keystone Double Outer Ring */}
                {node.tier === 'keystone' && (
                  <circle
                    r="33"
                    className="fill-none stroke-amber-500/60"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Main Node Body */}
                <circle
                  r="28"
                  className={`transition-all duration-300 ${
                    status === 'mastered'
                      ? 'fill-violet-950 stroke-violet-400 stroke-2 filter drop-shadow-[0_0_12px_rgba(139,92,246,0.7)]'
                      : status === 'in_progress'
                      ? 'fill-cyan-950 stroke-cyan-400 stroke-2 filter drop-shadow-[0_0_10px_rgba(6,182,212,0.6)]'
                      : status === 'available'
                      ? 'fill-amber-950 stroke-amber-400 stroke-2 animate-pulse'
                      : 'fill-slate-900 stroke-slate-700 stroke-1'
                  }`}
                />

                {/* Icon Glyph */}
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={status === 'locked' ? '18' : '22'}
                  className="select-none pointer-events-none"
                >
                  {status === 'locked' ? '🔒' : node.icon}
                </text>

                {/* Node Name Label */}
                <text
                  y="42"
                  textAnchor="middle"
                  className={`text-[11px] font-fredoka font-semibold select-none pointer-events-none ${
                    status === 'mastered'
                      ? 'fill-violet-300'
                      : status === 'in_progress'
                      ? 'fill-cyan-300'
                      : status === 'available'
                      ? 'fill-amber-300'
                      : 'fill-slate-500'
                  }`}
                >
                  {node.name.length > 20 ? node.name.slice(0, 19) + '…' : node.name}
                </text>

                {/* Live Stats Pill */}
                {userState && status !== 'locked' && (
                  <text
                    y="55"
                    textAnchor="middle"
                    className="text-[9px] font-nunito fill-slate-400 select-none pointer-events-none"
                  >
                    🔥 {userState.currentStreak}d | ⚡ {Math.round(userState.currentHabitStrength)}%
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Node Inspector Drawer / Modal */}
      {inspectingNode && inspectedMastery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/80 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5">
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="text-3xl p-3 bg-slate-950 border border-slate-800 rounded-2xl">
                  {inspectingNode.icon}
                </span>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${TIER_META[inspectingNode.tier].badge}`}>
                      {TIER_META[inspectingNode.tier].labelTh}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_META[inspectedStatus].badge}`}>
                      {STATUS_META[inspectedStatus].labelTh}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold font-fredoka text-white">
                    {inspectingNode.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingNode(null)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Tagline & Perk Description */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 space-y-2">
              <p className="text-xs text-slate-300 font-nunito">
                {inspectingNode.tagline}
              </p>
              <div className="pt-2 border-t border-slate-800 flex items-start gap-2">
                <span className="text-amber-400 text-sm">✨</span>
                <p className="text-[11px] text-amber-300 font-nunito">
                  <span className="font-bold">Passive Perk: </span>
                  {inspectingNode.passivePerkDescription}
                </p>
              </div>
            </div>

            {/* Prerequisites Checklist */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-fredoka">
                วิชาขั้นต้นที่ต้องผ่าน (Prerequisites)
              </div>
              {inspectingNode.prerequisiteNodeIds.length === 0 ? (
                <div className="text-xs text-emerald-400 bg-emerald-950/30 border border-emerald-900/40 rounded-xl p-2.5">
                  ✓ เป็นวิชาปฐมบท (Root Keystone) ไม่มีเงื่อนไขวิชาขั้นต้น สามารถฝึกฝนได้ทันที
                </div>
              ) : (
                <div className="space-y-1.5">
                  {inspectingNode.prerequisiteNodeIds.map(prereqId => {
                    const parentNode = activeTree.nodes.find(n => n.id === prereqId);
                    const parentStatus = resolvedStatuses.get(prereqId);
                    const isPassed = parentStatus === 'mastered';

                    return (
                      <div
                        key={prereqId}
                        className={`text-xs p-2.5 rounded-xl border flex items-center justify-between ${
                          isPassed
                            ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
                            : 'bg-slate-950/50 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span>{parentNode?.icon || '•'}</span>
                          <span>{parentNode?.name || prereqId}</span>
                        </div>
                        <span className="font-semibold text-[11px]">
                          {isPassed ? '✓ สำเร็จวิชาแล้ว' : '🔒 ยังไม่สำเร็จวิชา'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mastery Score Gauge */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-fredoka">
                  คะแนนความชำนาญ (Mastery Gauge)
                </span>
                <span className="text-sm font-bold font-fredoka text-white">
                  {inspectedMastery.masteryScore} / 100
                  {inspectedMastery.isMastered && (
                    <span className="text-xs text-emerald-400 ml-1.5">✓ ผ่านเกณฑ์ Mastery</span>
                  )}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    inspectedMastery.masteryScore >= 75
                      ? 'bg-gradient-to-r from-cyan-500 to-violet-500'
                      : 'bg-indigo-500'
                  }`}
                  style={{ width: `${Math.min(100, inspectedMastery.masteryScore)}%` }}
                />
              </div>

              {/* Metrics Breakdown */}
              <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-400 font-nunito pt-1">
                <div>
                  สตรีค: <span className="text-white font-semibold">{inspectedUserState?.currentStreak || 0}</span> / {inspectingNode.minStreakDays} วัน
                </div>
                <div>
                  ความแข็งแกร่ง: <span className="text-white font-semibold">{Math.round(inspectedUserState?.currentHabitStrength || 0)}%</span> / {inspectingNode.minHabitStrength}%
                </div>
                <div>
                  สม่ำเสมอ 30 วัน: <span className="text-white font-semibold">{Math.round((inspectedUserState?.recent30DaysCompletionRate || 0) * 100)}%</span>
                </div>
              </div>

              {/* Missing Requirements Warnings */}
              {inspectedMastery.missingRequirements.length > 0 && (
                <div className="text-[11px] text-amber-400 bg-amber-950/30 border border-amber-900/40 rounded-xl p-2.5 space-y-1">
                  <div className="font-bold">เงื่อนไขที่ยังขาดสำหรับ Mastery:</div>
                  <ul className="list-disc list-inside space-y-0.5">
                    {inspectedMastery.missingRequirements.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Action Buttons Footer */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              {inspectedStatus === 'locked' && (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 rounded-2xl bg-slate-800 text-slate-500 text-xs font-bold font-fredoka cursor-not-allowed border border-slate-700/50"
                >
                  🔒 วิชาถูกล็อก (ต้องสำเร็จวิชาขั้นต้นก่อน)
                </button>
              )}

              {inspectedStatus === 'available' && (
                <button
                  type="button"
                  onClick={() => handleCommitNode(inspectingNode)}
                  className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold font-fredoka shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-all"
                >
                  🎯 ปลดล็อกและเริ่มฝึกฝนวิชานี้ (Commit)
                </button>
              )}

              {inspectedStatus === 'in_progress' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleSimulateCheckin(inspectingNode)}
                    className="w-full py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold font-fredoka shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>⚡</span>
                    <span>จำลองเช็กอินฝึกฝน (+1 วัน)</span>
                  </button>

                  <button
                    type="button"
                    disabled={!inspectedMastery.isMastered}
                    onClick={() => handleMasterNode(inspectingNode)}
                    className={`w-full py-3 rounded-2xl text-xs font-bold font-fredoka transition-all flex items-center justify-center gap-1.5 ${
                      inspectedMastery.isMastered
                        ? 'bg-violet-600 hover:bg-violet-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.6)] cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    }`}
                  >
                    <span>👑</span>
                    <span>สำเร็จวิชาสู่ Mastery</span>
                  </button>
                </>
              )}

              {inspectedStatus === 'mastered' && (
                <div className="w-full flex items-center justify-between p-3 bg-violet-950/40 border border-violet-800/50 rounded-2xl">
                  <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold font-fredoka">
                    <span>👑</span>
                    <span>สำเร็จวิชานี้แล้ว ({inspectedUserState?.timesMastered || 1} ครั้ง)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSimulateCheckin(inspectingNode)}
                    className="px-3 py-1.5 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-[11px] font-bold font-fredoka"
                  >
                    ฝึกฝนทบทวน (+1)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
