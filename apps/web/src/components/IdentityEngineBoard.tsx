import React, { useState, useEffect, useMemo } from 'react';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import { addDays, startOfIsoWeek, type LogicalDate } from '@habit/core/logical-date';
import {
  type IdentityDef,
  type IdentityVoteRecord,
  type IdentityAspect,
  type IdentityEvaluation,
  type PortfolioBalanceReport,
  type WOOPPlan,
  createPresetIdentities,
  castIdentityVote,
  evaluateIdentity,
  evaluateIdentityPortfolio,
  generateAffirmationToast,
} from '@habit/core/identityHabit';

const STORAGE_IDENTITIES_KEY = 'habit_identities_v1';
const STORAGE_VOTES_KEY = 'habit_identity_votes_v1';

interface Props {
  habits: HabitRecord[];
  logs: Record<string, LogRecord[]> | LogRecord[];
  today: LogicalDate;
  onSelectHabit?: (habit: HabitRecord) => void;
}

export const IdentityEngineBoard: React.FC<Props> = ({
  habits,
  logs,
  today,
  onSelectHabit,
}) => {
  // 1. Load identities from localStorage or seed with defaults
  const [identities, setIdentities] = useState<IdentityDef[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_IDENTITIES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    const defaults = createPresetIdentities();
    // Auto-map habits if present
    if (habits.length > 0) {
      defaults[0].habitIds = habits.slice(0, 1).map((h) => h.id);
      if (habits.length > 1) defaults[1].habitIds = habits.slice(1, 2).map((h) => h.id);
      if (habits.length > 2) defaults[2].habitIds = habits.slice(2, 3).map((h) => h.id);
    }
    return defaults;
  });

  // 2. Load votes from localStorage
  const [votes, setVotes] = useState<IdentityVoteRecord[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_VOTES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  // UI state
  const [selectedIdentityId, setSelectedIdentityId] = useState<string | null>(null);
  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
  const [editingIdentity, setEditingIdentity] = useState<Partial<IdentityDef> | null>(null);
  const [affirmationToast, setAffirmationToast] = useState<string | null>(null);
  const [manualNote, setManualNote] = useState('');

  // Persist identities
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_IDENTITIES_KEY, JSON.stringify(identities));
    } catch {}
  }, [identities]);

  // Persist votes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VOTES_KEY, JSON.stringify(votes));
    } catch {}
  }, [votes]);

  // Calculate current week start
  const currentWeekStart = useMemo(() => startOfIsoWeek(today), [today]);

  // Evaluate portfolio
  const portfolioReport: PortfolioBalanceReport = useMemo(() => {
    return evaluateIdentityPortfolio(identities, votes, currentWeekStart);
  }, [identities, votes, currentWeekStart]);

  // Auto-sync completed habit logs into identity votes if not already registered
  useEffect(() => {
    const rawLogs: LogRecord[] = Array.isArray(logs)
      ? logs
      : Object.values(logs).flat();

    const completedLogs = rawLogs.filter((l) => l.kind === 'complete' && !l.deletedAt);
    if (completedLogs.length === 0 || identities.length === 0) return;

    let newVotesAdded = false;
    const existingVoteKeys = new Set(votes.map((v) => `${v.identityId}_${v.habitId}_${v.logicalDate}`));
    const newVotesToAppend: IdentityVoteRecord[] = [];

    for (const log of completedLogs) {
      for (const idDef of identities) {
        if (idDef.habitIds.includes(log.habitId)) {
          const key = `${idDef.id}_${log.habitId}_${log.logicalDate}`;
          if (!existingVoteKeys.has(key)) {
            existingVoteKeys.add(key);
            const habitObj = habits.find((h) => h.id === log.habitId);
            const habitName = habitObj?.name || 'นิสัย';
            const vote = castIdentityVote(
              idDef.id,
              log.habitId,
              habitName,
              log.logicalDate,
              log.value && log.value > 1 ? Math.min(3, log.value) : 1.0,
              log.note || 'เช็กอินนิสัยสำเร็จ'
            );
            newVotesToAppend.push(vote);
            newVotesAdded = true;
          }
        }
      }
    }

    if (newVotesAdded && newVotesToAppend.length > 0) {
      setVotes((prev) => [...prev, ...newVotesToAppend]);
    }
  }, [logs, identities, habits, votes]);

  // Trigger manual vote
  const handleManualVote = (identity: IdentityDef) => {
    const defaultHabit = habits.find((h) => identity.habitIds.includes(h.id)) || habits[0];
    const habitId = defaultHabit?.id || 'manual-action';
    const habitName = defaultHabit?.name || 'การลงมือทำด้วยตนเอง';

    const newVote = castIdentityVote(
      identity.id,
      habitId,
      habitName,
      today,
      1.0,
      manualNote.trim() || 'ยืนยันตัวตนประจำวัน'
    );

    const updatedVotes = [...votes, newVote];
    setVotes(updatedVotes);
    setManualNote('');

    // Trigger psychological affirmation toast
    const currentEval = evaluateIdentity(identity, updatedVotes, currentWeekStart);
    const toast = generateAffirmationToast(identity, currentEval, 1.0);
    setAffirmationToast(toast);
    setTimeout(() => setAffirmationToast(null), 5000);
  };

  // Save or Update identity
  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIdentity || !editingIdentity.title?.trim()) return;

    if (editingIdentity.id) {
      // Update existing
      setIdentities((prev) =>
        prev.map((item) =>
          item.id === editingIdentity.id
            ? ({
                ...item,
                ...editingIdentity,
                title: editingIdentity.title!.trim(),
                mantra: editingIdentity.mantra?.trim() || item.mantra,
              } as IdentityDef)
            : item
        )
      );
    } else {
      // Create new
      const newDef: IdentityDef = {
        id: `identity-${Date.now().toString(36)}`,
        title: editingIdentity.title.trim(),
        aspect: (editingIdentity.aspect as IdentityAspect) || 'ignis',
        icon: editingIdentity.icon || '🌟',
        mantra: editingIdentity.mantra?.trim() || 'ฉันยืนหยัดในตัวตนนี้ทุกวัน',
        color: editingIdentity.color || '#3b82f6',
        habitIds: editingIdentity.habitIds || [],
        targetVotesPerWeek: editingIdentity.targetVotesPerWeek || 5,
        woopPlan: editingIdentity.woopPlan,
        createdAt: new Date().toISOString(),
      };
      setIdentities((prev) => [...prev, newDef]);
    }

    setIsEditingModalOpen(false);
    setEditingIdentity(null);
  };

  const handleDeleteIdentity = (id: string) => {
    if (confirm('คุณแน่ใจหรือไม่ว่าต้องการลบอัตลักษณ์นี้? (ประวัติการโหวตจะไม่สูญหาย)')) {
      setIdentities((prev) => prev.filter((i) => i.id !== id));
      if (selectedIdentityId === id) setSelectedIdentityId(null);
    }
  };

  // Helper for stage styling
  const getStageBadgeStyle = (stage: string) => {
    switch (stage) {
      case 'unshakeable':
        return { background: '#f59e0b', color: '#fff', border: '1px solid #d97706' };
      case 'embodied':
        return { background: '#10b981', color: '#fff', border: '1px solid #059669' };
      case 'emerging':
        return { background: '#3b82f6', color: '#fff', border: '1px solid #2563eb' };
      default:
        return { background: '#6b7280', color: '#fff', border: '1px solid #4b5563' };
    }
  };

  const getAspectBadge = (aspect: IdentityAspect) => {
    switch (aspect) {
      case 'ignis':
        return { label: '🔥 ไฟ (Ignis)', bg: '#fee2e2', color: '#991b1b' };
      case 'terra':
        return { label: '🌍 ดิน (Terra)', bg: '#dcfce7', color: '#166534' };
      case 'aqua':
        return { label: '💧 น้ำ (Aqua)', bg: '#e0f2fe', color: '#075985' };
      case 'aer':
        return { label: '💨 ลม (Aer)', bg: '#f0fdf4', color: '#15803d' };
      case 'aether':
        return { label: '✨ จิตวิญญาณ (Aether)', bg: '#f3e8ff', color: '#6b21a8' };
    }
  };

  return (
    <div className="identity-engine-board" style={{ padding: '8px 0', fontFamily: 'inherit' }}>
      {/* Psychological Affirmation Toast */}
      {affirmationToast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            backgroundColor: '#0f172a',
            color: '#f8fafc',
            border: '2px solid #38bdf8',
            borderRadius: '12px',
            padding: '14px 20px',
            maxWidth: '420px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.4)',
            animation: 'fadeIn 0.3s ease-out',
            fontSize: '0.92rem',
            lineHeight: '1.45',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '1.2rem' }}>🗳️</span>
            <strong>บันทึกหลักฐานความสำเร็จ</strong>
          </div>
          <div>{affirmationToast}</div>
        </div>
      )}

      {/* Hero Header & Portfolio Health Banner */}
      <section
        style={{
          background: 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)',
          color: '#f8fafc',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '20px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '2rem' }}>💎</span>
              <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#f8fafc' }}>
                สถาปัตยกรรมอัตลักษณ์และการลงคะแนนหลักฐาน
              </h2>
            </div>
            <p style={{ margin: '8px 0 0', color: '#94a3b8', fontSize: '0.92rem', maxWidth: '680px' }}>
              <em>"ทุกการกระทำที่คุณทำ คือการลงคะแนนเสียงให้กับตัวตนที่คุณปรารถนาจะเป็น"</em> — James Clear (Atomic Habits)
              <br />
              ระบบถอดรหัสความเชื่อมั่นตนเอง วัดระดับความอัตโนมัติ 66 วันตามงานวิจัย Dr. Phillippa Lally (UCL)
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingIdentity({
                aspect: 'ignis',
                icon: '🌟',
                targetVotesPerWeek: 5,
                color: '#3b82f6',
                habitIds: [],
              });
              setIsEditingModalOpen(true);
            }}
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              backgroundColor: '#3b82f6',
              color: '#ffffff',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.4)',
            }}
          >
            <span>+</span> สร้างอัตลักษณ์ใหม่
          </button>
        </div>

        {/* Portfolio Balance Metric Card */}
        <div
          style={{
            marginTop: '20px',
            padding: '16px',
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
          }}
        >
          <div>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              คะแนนโหวตหลักฐานสะสมทั้งหมด
            </span>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#38bdf8', marginTop: '2px' }}>
              {portfolioReport.totalVotesAll} <span style={{ fontSize: '1rem', fontWeight: 400, color: '#94a3b8' }}>โหวต</span>
            </div>
          </div>

          <div>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              ความสมดุลมิติชีวิต (Entropy)
            </span>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#a78bfa', marginTop: '2px' }}>
              {Math.round(portfolioReport.balanceEntropy * 100)}%
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  marginLeft: '8px',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  backgroundColor:
                    portfolioReport.portfolioHealthTier === 'harmonious'
                      ? '#10b981'
                      : portfolioReport.portfolioHealthTier === 'balanced'
                      ? '#3b82f6'
                      : portfolioReport.portfolioHealthTier === 'skewed'
                      ? '#f59e0b'
                      : '#ef4444',
                  color: '#ffffff',
                }}
              >
                {portfolioReport.portfolioHealthTier.toUpperCase()}
              </span>
            </div>
          </div>

          <div style={{ gridColumn: 'span 2' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              คำแนะนำด้านความสมดุล (Portfolio Balance Advice)
            </span>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: '#e2e8f0', lineHeight: 1.4 }}>
              💡 {portfolioReport.portfolioAdvice}
            </p>
          </div>
        </div>
      </section>

      {/* Identities Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
        {portfolioReport.identities.map((evaluation) => {
          const originalDef = identities.find((i) => i.id === evaluation.identityId)!;
          const aspectMeta = getAspectBadge(evaluation.aspect);

          return (
            <div
              key={evaluation.identityId}
              style={{
                backgroundColor: 'var(--card-bg, #ffffff)',
                borderRadius: '16px',
                border: `2px solid ${evaluation.color}40`,
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
              }}
            >
              {/* Card Header with Color Accent */}
              <div
                style={{
                  padding: '16px',
                  borderBottom: '1px solid var(--border-color, #e2e8f0)',
                  backgroundColor: `${evaluation.color}15`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span
                    style={{
                      fontSize: '1.8rem',
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      backgroundColor: 'rgba(255, 255, 255, 0.8)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
                    }}
                  >
                    {evaluation.icon}
                  </span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>
                      {evaluation.title}
                    </h3>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          padding: '2px 8px',
                          borderRadius: '8px',
                          backgroundColor: aspectMeta.bg,
                          color: aspectMeta.color,
                          fontWeight: 600,
                        }}
                      >
                        {aspectMeta.label}
                      </span>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          padding: '2px 8px',
                          borderRadius: '8px',
                          fontWeight: 600,
                          ...getStageBadgeStyle(evaluation.stage),
                        }}
                      >
                        {evaluation.stageLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    title="แก้ไข"
                    onClick={() => {
                      setEditingIdentity(originalDef);
                      setIsEditingModalOpen(true);
                    }}
                    style={{
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      opacity: 0.6,
                    }}
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    title="ลบ"
                    onClick={() => handleDeleteIdentity(evaluation.identityId)}
                    style={{
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      opacity: 0.6,
                    }}
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {/* Card Body */}
              <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Mantra Box */}
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--bg-secondary, #f8fafc)',
                    borderLeft: `4px solid ${evaluation.color}`,
                    fontSize: '0.85rem',
                    fontStyle: 'italic',
                    color: 'var(--text-secondary, #475569)',
                  }}
                >
                  "{evaluation.mantra}"
                </div>

                {/* Dr. Lally 66-day Automaticity Progress Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-secondary, #475569)' }}>
                      ความคุ้นชินอัตโนมัติ (Lally Model)
                    </span>
                    <strong style={{ color: evaluation.color }}>
                      {Math.round(evaluation.automaticityScore)}%
                    </strong>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: '10px',
                      borderRadius: '5px',
                      backgroundColor: '#e2e8f0',
                      overflow: 'hidden',
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        width: `${evaluation.automaticityScore}%`,
                        height: '100%',
                        backgroundColor: evaluation.color,
                        borderRadius: '5px',
                        transition: 'width 0.4s ease',
                      }}
                    />
                    {/* 66-day plateau threshold mark (~88%) */}
                    <div
                      title="เกณฑ์ Lally 66 วัน (88%)"
                      style={{
                        position: 'absolute',
                        left: '88%',
                        top: 0,
                        bottom: 0,
                        width: '2px',
                        backgroundColor: '#0f172a',
                        opacity: 0.6,
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#94a3b8', marginTop: '3px' }}>
                    <span>0 โหวต</span>
                    <span>📍 66 โหวต (Plateau)</span>
                    <span>100+ โหวต</span>
                  </div>
                </div>

                {/* Evidence Metrics */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px',
                    backgroundColor: 'var(--bg-secondary, #f8fafc)',
                    borderRadius: '10px',
                    padding: '12px',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>คะแนนโหวตทั้งหมด</span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary, #0f172a)' }}>
                      {evaluation.totalVotes} <span style={{ fontSize: '0.8rem', fontWeight: 400 }}>หลักฐาน</span>
                    </div>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>สัปดาห์นี้ / เป้าหมาย</span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary, #0f172a)' }}>
                      {evaluation.weeklyVotes} / {evaluation.targetVotesPerWeek}
                    </div>
                  </div>
                </div>

                {/* Associated Habits */}
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
                    นิสัยที่ร่วมส่งคะแนนโหวต ({evaluation.associatedHabitCount})
                  </span>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                    {originalDef.habitIds.length === 0 ? (
                      <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontStyle: 'italic' }}>
                        ยังไม่ได้ผูกนิสัย (กดแก้ไขเพื่อเชื่อมโยง)
                      </span>
                    ) : (
                      originalDef.habitIds.map((hid) => {
                        const hObj = habits.find((h) => h.id === hid);
                        return (
                          <button
                            key={hid}
                            type="button"
                            onClick={() => hObj && onSelectHabit && onSelectHabit(hObj)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '6px',
                              backgroundColor: '#e2e8f0',
                              color: '#1e293b',
                              fontSize: '0.75rem',
                              border: 'none',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <span>{hObj?.icon || '⚡'}</span>
                            <span>{hObj?.name || hid}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* WOOP Implementation Intention Card (If configured) */}
                {evaluation.woopPlan && (
                  <div
                    style={{
                      borderRadius: '8px',
                      border: '1px solid #fed7aa',
                      backgroundColor: '#fff7ed',
                      padding: '10px 12px',
                      fontSize: '0.78rem',
                    }}
                  >
                    <div style={{ fontWeight: 700, color: '#c2410c', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span>🛡️</span> แผนรับมืออุปสรรค WOOP (If-Then Plan)
                    </div>
                    <div style={{ color: '#431407', lineHeight: 1.35 }}>
                      <strong>อุปสรรค:</strong> {evaluation.woopPlan.obstacle}
                      <br />
                      <strong>แผนเผชิญหน้า:</strong> {evaluation.woopPlan.plan}
                    </div>
                  </div>
                )}

                {/* Manual Vote Button */}
                <div style={{ marginTop: 'auto', paddingTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => handleManualVote(originalDef)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: '8px',
                      backgroundColor: evaluation.color,
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    }}
                  >
                    <span>🗳️</span> ลงคะแนนหลักฐานให้ตัวตนนี้ (+1 โหวต)
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit / Create Identity Modal */}
      {isEditingModalOpen && editingIdentity && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--card-bg, #ffffff)',
              color: 'var(--text-primary, #0f172a)',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>
                {editingIdentity.id ? 'แก้ไขอัตลักษณ์' : 'สร้างอัตลักษณ์ใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsEditingModalOpen(false);
                  setEditingIdentity(null);
                }}
                style={{ border: 'none', background: 'none', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveIdentity} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
                  ชื่ออัตลักษณ์ (Identity Title) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น นักเขียนผู้มีสมาธิ, นักรบสุขภาพ"
                  value={editingIdentity.title || ''}
                  onChange={(e) => setEditingIdentity({ ...editingIdentity, title: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
                    ธาตุศักดิ์สิทธิ์ (Aspect)
                  </label>
                  <select
                    value={editingIdentity.aspect || 'ignis'}
                    onChange={(e) => setEditingIdentity({ ...editingIdentity, aspect: e.target.value as IdentityAspect })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="ignis">🔥 ไฟ (Ignis) - พลังกาย/การลงมือทำ</option>
                    <option value="terra">🌍 ดิน (Terra) - วินัย/ความมั่นคง</option>
                    <option value="aqua">💧 น้ำ (Aqua) - สติ/ความยืดหยุ่น</option>
                    <option value="aer">💨 ลม (Aer) - ปัญญา/ความคิดสร้างสรรค์</option>
                    <option value="aether">✨ จิตวิญญาณ (Aether) - ความหมายชีวิต</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
                    ไอคอน (Icon Emoji)
                  </label>
                  <input
                    type="text"
                    value={editingIdentity.icon || '🌟'}
                    onChange={(e) => setEditingIdentity({ ...editingIdentity, icon: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
                  คำปฏิญาณตน (Identity Mantra)
                </label>
                <input
                  type="text"
                  placeholder="เช่น ฉันลงมือเขียนทุกวันแม้เพียงหนึ่งประโยค"
                  value={editingIdentity.mantra || ''}
                  onChange={(e) => setEditingIdentity({ ...editingIdentity, mantra: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
                    สีประจำตัวตน (Color Accent)
                  </label>
                  <input
                    type="color"
                    value={editingIdentity.color || '#3b82f6'}
                    onChange={(e) => setEditingIdentity({ ...editingIdentity, color: e.target.value })}
                    style={{ width: '100%', height: '42px', padding: '4px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
                    เป้าหมายโหวตต่อสัปดาห์
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={editingIdentity.targetVotesPerWeek || 5}
                    onChange={(e) => setEditingIdentity({ ...editingIdentity, targetVotesPerWeek: parseInt(e.target.value, 10) || 5 })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              {/* Habit Linking Checkboxes */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>
                  ผูกนิสัยเพื่อสะสมคะแนนโหวตอัตโนมัติเมื่อเช็กอิน
                </label>
                <div style={{ maxHeight: '130px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px' }}>
                  {habits.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>ยังไม่มีนิสัยในระบบ</span>
                  ) : (
                    habits.map((h) => {
                      const isChecked = (editingIdentity.habitIds || []).includes(h.id);
                      return (
                        <label key={h.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0', fontSize: '0.85rem' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const currentIds = editingIdentity.habitIds || [];
                              const nextIds = e.target.checked
                                ? [...currentIds, h.id]
                                : currentIds.filter((id) => id !== h.id);
                              setEditingIdentity({ ...editingIdentity, habitIds: nextIds });
                            }}
                          />
                          <span>{h.icon || '⚡'}</span>
                          <span>{h.name}</span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* WOOP Section */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
                <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#c2410c' }}>
                  🛡️ แผนเผชิญหน้าอุปสรรค WOOP (Gabriele Oettingen)
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                  <input
                    type="text"
                    placeholder="อุปสรรคที่อาจทำให้ล้มเลิก (Obstacle)"
                    value={editingIdentity.woopPlan?.obstacle || ''}
                    onChange={(e) =>
                      setEditingIdentity({
                        ...editingIdentity,
                        woopPlan: {
                          wish: editingIdentity.woopPlan?.wish || '',
                          outcome: editingIdentity.woopPlan?.outcome || '',
                          obstacle: e.target.value,
                          plan: editingIdentity.woopPlan?.plan || '',
                        },
                      })
                    }
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                  />
                  <input
                    type="text"
                    placeholder="แผน If-Then: ถ้า [อุปสรรค] ฉันจะ [การกระทำทดแทน] (Plan)"
                    value={editingIdentity.woopPlan?.plan || ''}
                    onChange={(e) =>
                      setEditingIdentity({
                        ...editingIdentity,
                        woopPlan: {
                          wish: editingIdentity.woopPlan?.wish || '',
                          outcome: editingIdentity.woopPlan?.outcome || '',
                          obstacle: editingIdentity.woopPlan?.obstacle || '',
                          plan: e.target.value,
                        },
                      })
                    }
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              {/* Modal Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingModalOpen(false);
                    setEditingIdentity(null);
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#3b82f6',
                    color: '#ffffff',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
