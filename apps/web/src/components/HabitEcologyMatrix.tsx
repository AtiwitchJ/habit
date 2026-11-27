import { useState, useMemo } from 'react';
import {
  computeHabitEcologyReport,
  type HabitEcologyReport,
  type PairwiseEcologyResult,
  type KeystoneHabitRank,
  type EcologyInsightCard,
} from '@habit/core/habitEcology';
import type { LogicalDate } from '@habit/core/logical-date';
import type { HabitRecord, LogRecord } from '@habit/core/repo';

interface Props {
  habits: HabitRecord[];
  logs: Record<string, LogRecord[]>;
  today: LogicalDate;
  onSelectHabit?(habit: HabitRecord): void;
}

export function HabitEcologyMatrix({ habits, logs, today, onSelectHabit }: Props) {
  const [windowDays, setWindowDays] = useState<14 | 30 | 60>(30);
  const [selectedPair, setSelectedPair] = useState<PairwiseEcologyResult | null>(null);
  const [activeTab, setActiveTab] = useState<'matrix' | 'keystones' | 'domino' | 'insights'>('matrix');
  const [circuitBreakerTriggered, setCircuitBreakerTriggered] = useState<Record<string, boolean>>({});

  const report: HabitEcologyReport = useMemo(() => {
    return computeHabitEcologyReport(habits, logs, today, windowDays, 'th');
  }, [habits, logs, today, windowDays]);

  const activeHabits = useMemo(() => {
    return habits.filter((h) => !h.archivedAt && !h.deletedAt);
  }, [habits]);

  // Lookup map for fast pair retrieval
  const pairMap = useMemo(() => {
    const map = new Map<string, PairwiseEcologyResult>();
    for (const p of report.pairwiseMatrix) {
      map.set(`${p.habitIdA}:${p.habitIdB}`, p);
    }
    return map;
  }, [report.pairwiseMatrix]);

  const topKeystone: KeystoneHabitRank | undefined = report.keystoneRankings[0];

  function getCellColor(phi: number, status: string): string {
    if (status !== 'VALID') return 'rgba(255, 255, 255, 0.05)';
    if (phi >= 0.5) return 'linear-gradient(135deg, #059669, #10b981)';
    if (phi >= 0.25) return 'rgba(16, 185, 129, 0.4)';
    if (phi >= 0.1) return 'rgba(16, 185, 129, 0.2)';
    if (phi <= -0.4) return 'linear-gradient(135deg, #dc2626, #ef4444)';
    if (phi <= -0.2) return 'rgba(239, 68, 68, 0.4)';
    if (phi <= -0.1) return 'rgba(239, 68, 68, 0.2)';
    return 'rgba(148, 163, 184, 0.15)'; // Neutral
  }

  function handleTriggerCircuitBreaker(pairKey: string) {
    setCircuitBreakerTriggered((prev) => ({ ...prev, [pairKey]: true }));
  }

  return (
    <section className="card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
      {/* Header & Window Selector */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          paddingBottom: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span>🕸️</span> นิเวศวิทยาพฤติกรรม (Habit Ecology & Keystone Matrix)
          </h2>
          <p
            style={{
              margin: '0.25rem 0 0 0',
              fontSize: '0.825rem',
              color: 'var(--text-secondary, #94a3b8)',
            }}
          >
            ถอดรหัสความเชื่อมโยงข้ามพฤติกรรม ตรวจจับเสาหลักชีวิต (Keystone) และสกัดกั้นโดมิโนพังทลาย
          </p>
        </div>

        {/* Time Window Buttons */}
        <div style={{ display: 'flex', gap: '0.25rem', background: 'rgba(0,0,0,0.2)', padding: '2px', borderRadius: '8px' }}>
          {([14, 30, 60] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setWindowDays(days)}
              style={{
                fontSize: '0.75rem',
                padding: '0.25rem 0.6rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: windowDays === days ? 'var(--accent, #6366f1)' : 'transparent',
                color: windowDays === days ? '#fff' : 'var(--text-secondary, #94a3b8)',
                fontWeight: windowDays === days ? 600 : 400,
                transition: 'all 0.15s ease',
              }}
            >
              {days} วัน
            </button>
          ))}
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          style={{
            padding: '0.35rem 0.75rem',
            borderRadius: '9999px',
            border: 'none',
            fontSize: '0.8rem',
            cursor: 'pointer',
            background: activeTab === 'matrix' ? 'var(--accent, #10b981)' : 'rgba(255,255,255,0.06)',
            color: activeTab === 'matrix' ? '#fff' : 'inherit',
          }}
        >
          📊 เมทริกซ์ความสัมพันธ์ (Heatmap)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('keystones')}
          style={{
            padding: '0.35rem 0.75rem',
            borderRadius: '9999px',
            border: 'none',
            fontSize: '0.8rem',
            cursor: 'pointer',
            background: activeTab === 'keystones' ? 'var(--accent, #6366f1)' : 'rgba(255,255,255,0.06)',
            color: activeTab === 'keystones' ? '#fff' : 'inherit',
          }}
        >
          🌟 เสาหลักพฤติกรรม (Keystones) ({report.keystoneRankings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('domino')}
          style={{
            padding: '0.35rem 0.75rem',
            borderRadius: '9999px',
            border: 'none',
            fontSize: '0.8rem',
            cursor: 'pointer',
            background: activeTab === 'domino' ? 'var(--accent, #ef4444)' : 'rgba(255,255,255,0.06)',
            color: activeTab === 'domino' ? '#fff' : 'inherit',
          }}
        >
          ⚠️ เตือนภัยโดมิโน (Domino Risk) ({report.dominoAlerts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('insights')}
          style={{
            padding: '0.35rem 0.75rem',
            borderRadius: '9999px',
            border: 'none',
            fontSize: '0.8rem',
            cursor: 'pointer',
            background: activeTab === 'insights' ? 'var(--accent, #f59e0b)' : 'rgba(255,255,255,0.06)',
            color: activeTab === 'insights' ? '#fff' : 'inherit',
          }}
        >
          💡 ข้อเสนอแนะเชิงพฤติกรรม ({report.actionableInsights.length})
        </button>
      </div>

      {/* Top Keystone Spotlight Banner */}
      {topKeystone && topKeystone.keystoneScore > 0.15 && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.1))',
            border: '1px solid rgba(168, 85, 247, 0.3)',
            borderRadius: '12px',
            padding: '0.85rem 1rem',
            marginBottom: '1rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.4rem',
                boxShadow: '0 4px 10px rgba(99, 102, 241, 0.4)',
              }}
            >
              🌟
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#c084fc', fontWeight: 700 }}>
                {topKeystone.tier === 'ALPHA_KEYSTONE' ? 'ALPHA KEYSTONE HABIT (เสาหลักระดับสูงสุด)' : 'CATALYST HABIT (ตัวเร่งปฏิกิริยา)'}
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc' }}>
                {topKeystone.habitName}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                ส่งแรงส่งเชิงบวก (Spillover) ไปยังอีก {topKeystone.outboundInfluenceCount} นิสัย • พลังค้ำจุน {(topKeystone.keystoneScore * 100).toFixed(0)}%
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span
              style={{
                fontSize: '0.75rem',
                background: 'rgba(168, 85, 247, 0.2)',
                color: '#e9d5ff',
                padding: '0.2rem 0.6rem',
                borderRadius: '9999px',
                border: '1px solid rgba(168, 85, 247, 0.4)',
              }}
            >
              +20% Keystone XP Multiplier
            </span>
          </div>
        </div>
      )}

      {/* TAB 1: CORRELATION HEATMAP MATRIX */}
      {activeTab === 'matrix' && (
        <div>
          {activeHabits.length < 2 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
              ต้องมีนิสัยอย่างน้อย 2 นิสัยเพื่อวิเคราะห์ปฏิสัมพันธ์ข้ามพฤติกรรม
            </div>
          ) : (
            <>
              <div style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
                <table
                  style={{
                    borderCollapse: 'separate',
                    borderSpacing: '3px',
                    width: '100%',
                    minWidth: `${activeHabits.length * 60 + 120}px`,
                    fontSize: '0.75rem',
                  }}
                >
                  <thead>
                    <tr>
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '0.4rem',
                          color: '#94a3b8',
                          maxWidth: '120px',
                        }}
                      >
                        นิสัย
                      </th>
                      {activeHabits.map((h) => (
                        <th
                          key={h.id}
                          style={{
                            textAlign: 'center',
                            padding: '0.35rem 0.2rem',
                            color: '#e2e8f0',
                            maxWidth: '70px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={h.name}
                        >
                          {h.icon ?? '🎯'} {h.name.slice(0, 5)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeHabits.map((rowHabit) => (
                      <tr key={rowHabit.id}>
                        <td
                          style={{
                            padding: '0.4rem',
                            fontWeight: 600,
                            color: '#e2e8f0',
                            maxWidth: '120px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={rowHabit.name}
                        >
                          {rowHabit.icon ?? '🎯'} {rowHabit.name}
                        </td>
                        {activeHabits.map((colHabit) => {
                          if (rowHabit.id === colHabit.id) {
                            return (
                              <td
                                key={colHabit.id}
                                style={{
                                  background: 'rgba(255, 255, 255, 0.1)',
                                  textAlign: 'center',
                                  padding: '0.4rem',
                                  borderRadius: '4px',
                                  color: '#94a3b8',
                                  fontWeight: 600,
                                }}
                              >
                                1.00
                              </td>
                            );
                          }

                          const pair = pairMap.get(`${rowHabit.id}:${colHabit.id}`);
                          const phi = pair?.sameDayCorrelation ?? 0;
                          const status = pair?.status ?? 'INSUFFICIENT_DATA';
                          const bg = getCellColor(phi, status);

                          return (
                            <td
                              key={colHabit.id}
                              onClick={() => pair && setSelectedPair(pair)}
                              style={{
                                background: bg,
                                textAlign: 'center',
                                padding: '0.4rem',
                                borderRadius: '4px',
                                cursor: pair ? 'pointer' : 'default',
                                color: Math.abs(phi) >= 0.25 ? '#fff' : '#cbd5e1',
                                fontWeight: Math.abs(phi) >= 0.25 ? 700 : 500,
                                transition: 'transform 0.1s ease',
                              }}
                              title={
                                pair
                                  ? `${rowHabit.name} vs ${colHabit.name}\nPhi: ${phi.toFixed(2)}\np: ${pair.pValue}\n${pair.directionality}`
                                  : 'ไม่มีข้อมูล'
                              }
                            >
                              {status === 'INSUFFICIENT_DATA'
                                ? '—'
                                : (phi > 0 ? `+${phi.toFixed(2)}` : phi.toFixed(2))}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Heatmap Legend */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  alignItems: 'center',
                  marginTop: '0.75rem',
                  fontSize: '0.72rem',
                  color: '#94a3b8',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '12px', height: '12px', background: '#10b981', borderRadius: '3px' }} />
                  <span>เกื้อหนุนสูง (+0.3 ถึง +1.0)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '12px', height: '12px', background: '#64748b', borderRadius: '3px' }} />
                  <span>เป็นอิสระต่อกัน (-0.2 ถึง +0.2)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '12px', height: '12px', background: '#ef4444', borderRadius: '3px' }} />
                  <span>ขัดแย้ง/แย่งพลังงาน (&lt; -0.2)</span>
                </div>
                <div style={{ marginLeft: 'auto', fontStyle: 'italic' }}>
                  *แตะที่ช่องเพื่อเปิดดูวิเคราะห์แบบเจาะลึก
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: KEYSTONE RANKINGS */}
      {activeTab === 'keystones' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {report.keystoneRankings.map((k, index) => (
            <div
              key={k.habitId}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                background: index === 0 ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255,255,255,0.03)',
                border: index === 0 ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#f8fafc' }}>
                    #{index + 1} {k.habitName}
                  </span>
                  <span
                    style={{
                      fontSize: '0.65rem',
                      padding: '0.15rem 0.45rem',
                      borderRadius: '9999px',
                      background:
                        k.tier === 'ALPHA_KEYSTONE'
                          ? '#8b5cf6'
                          : k.tier === 'CATALYST'
                          ? '#059669'
                          : k.tier === 'SUPPORTIVE'
                          ? '#0284c7'
                          : '#64748b',
                      color: '#fff',
                      fontWeight: 600,
                    }}
                  >
                    {k.tier}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                  สร้างแรงผลักดันเชิงบวกให้กับ {k.outboundInfluenceCount} นิสัย • เกราะลดทอนความเสี่ยงสูงสุด {k.dominoProtectionPower.toFixed(1)}x
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: index === 0 ? '#a855f7' : '#38bdf8' }}>
                  {(k.keystoneScore * 100).toFixed(0)}%
                </div>
                <div style={{ fontSize: '0.65rem', color: '#64748b' }}>Keystone Score</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: DOMINO RISK ALERTS */}
      {activeTab === 'domino' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {report.dominoAlerts.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
              🎉 ไม่พบความเสี่ยงโดมิโนรุนแรงในระยะเวลา {windowDays} วันที่ผ่านมา (นิสัยของคุณมีความมั่นคง)
            </div>
          ) : (
            report.dominoAlerts.map((alert) => {
              const pairKey = `${alert.habitIdA}:${alert.habitIdB}`;
              const isArmed = circuitBreakerTriggered[pairKey];

              return (
                <div
                  key={pairKey}
                  style={{
                    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12), rgba(220, 38, 38, 0.05))',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    borderRadius: '10px',
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#fca5a5', fontWeight: 700, fontSize: '0.85rem' }}>
                      <span>⚠️</span> พลาด {alert.habitNameA} ➔ ฉุด {alert.habitNameB} พังทลาย
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '0.25rem' }}>
                      หากพลาด {alert.habitNameA} ความน่าจะเป็นที่จะหลุด {alert.habitNameB} จะเพิ่มขึ้นสูงถึง{' '}
                      <strong style={{ color: '#f87171' }}>{alert.dominoRiskRatio} เท่า</strong>
                    </div>
                  </div>

                  <div>
                    {isArmed ? (
                      <span
                        style={{
                          fontSize: '0.75rem',
                          background: '#059669',
                          color: '#fff',
                          padding: '0.3rem 0.7rem',
                          borderRadius: '6px',
                          fontWeight: 600,
                        }}
                      >
                        🛡️ ป้องกันแล้ว: Circuit Breaker MVA ทำงาน
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleTriggerCircuitBreaker(pairKey)}
                        style={{
                          fontSize: '0.75rem',
                          background: '#dc2626',
                          color: '#fff',
                          border: 'none',
                          padding: '0.35rem 0.75rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: 600,
                          transition: 'background 0.15s ease',
                        }}
                      >
                        ⚡ สกัดกั้นโดมิโน (Arm Circuit Breaker)
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: ACTIONABLE INSIGHT CARDS */}
      {activeTab === 'insights' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {report.actionableInsights.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
              กำลังรวบรวมข้อมูลเพิ่มเติมเพื่อสกัดอินไซต์เชิงลึก
            </div>
          ) : (
            report.actionableInsights.map((card) => (
              <div
                key={card.id}
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#f8fafc' }}>
                    {card.title}
                  </div>
                  <span
                    style={{
                      fontSize: '0.65rem',
                      background: 'rgba(99, 102, 241, 0.2)',
                      color: '#a5b4fc',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '9999px',
                      fontWeight: 600,
                    }}
                  >
                    อิมแพ็ก {card.impactScore}%
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1', margin: '0.4rem 0' }}>
                  {card.narrativeText}
                </div>
                <div
                  style={{
                    fontSize: '0.74rem',
                    color: '#34d399',
                    background: 'rgba(16, 185, 129, 0.1)',
                    padding: '0.35rem 0.6rem',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <span>💡 คำแนะนำ:</span>
                  <span>{card.actionRecommendation}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* DETAIL MODAL FOR SELECTED PAIRWISE INTERACTION */}
      {selectedPair && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => setSelectedPair(null)}
        >
          <div
            style={{
              background: '#18181b',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '14px',
              maxWidth: '480px',
              width: '100%',
              padding: '1.25rem',
              color: '#f8fafc',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>
                🕸️ ปฏิสัมพันธ์คู่พฤติกรรม (Pairwise Analysis)
              </h3>
              <button
                type="button"
                onClick={() => setSelectedPair(null)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.05)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                {selectedPair.habitNameA} ➔ {selectedPair.habitNameB}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                กลุ่มตัวอย่างวันที่กำหนดทำคู่กัน: {selectedPair.sampleSize} วัน
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>สัมประสิทธิ์ Phi (วันเดียวกัน)</div>
                <div
                  style={{
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: selectedPair.sameDayCorrelation >= 0.25 ? '#10b981' : selectedPair.sameDayCorrelation <= -0.2 ? '#ef4444' : '#e2e8f0',
                  }}
                >
                  {selectedPair.sameDayCorrelation > 0 ? `+${selectedPair.sameDayCorrelation.toFixed(3)}` : selectedPair.sameDayCorrelation.toFixed(3)}
                </div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>ความเสี่ยงสัมพัทธ์ (Relative Risk)</div>
                <div
                  style={{
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: selectedPair.dominoRiskRatio >= 2.0 ? '#ef4444' : '#38bdf8',
                  }}
                >
                  {selectedPair.dominoRiskRatio.toFixed(2)}x
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                ทิศทางของความสัมพันธ์ (Directionality):
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.6rem',
                  borderRadius: '9999px',
                  background: 'rgba(99, 102, 241, 0.2)',
                  color: '#a5b4fc',
                  fontWeight: 600,
                }}
              >
                {selectedPair.directionality}
              </span>
            </div>

            {/* Time-Lagged Cross-Correlation Spectrum */}
            {selectedPair.laggedProfile.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.4rem' }}>
                  การเคลื่อนที่ตามกาลเวลา (Time-Lagged Cross-Correlation):
                </div>
                <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'flex-end', height: '60px', background: 'rgba(0,0,0,0.2)', padding: '0.4rem', borderRadius: '6px' }}>
                  {selectedPair.laggedProfile.map((p) => {
                    const heightPercent = Math.min(100, Math.max(10, Math.abs(p.coefficient) * 100));
                    const isPositive = p.coefficient >= 0;
                    return (
                      <div
                        key={p.lagDays}
                        style={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          height: '100%',
                        }}
                      >
                        <div
                          style={{
                            width: '100%',
                            height: `${heightPercent}%`,
                            background: isPositive ? '#10b981' : '#ef4444',
                            borderRadius: '2px',
                          }}
                          title={`Lag ${p.lagDays} วัน: ${p.coefficient.toFixed(2)}`}
                        />
                        <span style={{ fontSize: '0.6rem', color: '#94a3b8', marginTop: '2px' }}>
                          {p.lagDays > 0 ? `+${p.lagDays}` : p.lagDays}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSelectedPair(null)}
              style={{
                width: '100%',
                padding: '0.6rem',
                borderRadius: '8px',
                border: 'none',
                background: 'var(--accent, #6366f1)',
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
