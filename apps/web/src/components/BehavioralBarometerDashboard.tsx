import React, { useState, useMemo, useEffect } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  type BarometerEntry,
  type RootCauseBottleneck,
  BOTTLENECK_CATALOG,
  REST_EXCUSE_CATALOG,
  calculateBarometerMetrics,
  getSampleBarometerHistory,
} from '@habit/core/behavioralBarometer';
import { BarometerCheckinModal } from './BarometerCheckinModal.tsx';

const STORAGE_BAROMETER_KEY = 'habit_barometer_entries_v1';

interface Props {
  habits: HabitRecord[];
  today: LogicalDate;
}

export const BehavioralBarometerDashboard: React.FC<Props> = ({ habits, today }) => {
  const [entries, setEntries] = useState<BarometerEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BAROMETER_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse barometer entries from storage:', e);
    }
    // Seed with rich sample data for demonstration if none exists
    const initialSeed: BarometerEntry[] = [];
    if (habits.length > 0) {
      initialSeed.push(...getSampleBarometerHistory(habits[0].id));
      if (habits.length > 1) {
        initialSeed.push(...getSampleBarometerHistory(habits[1].id).map(e => ({ ...e, habitId: habits[1].id, id: `${e.id}_h2` })));
      }
    } else {
      initialSeed.push(...getSampleBarometerHistory('sample-keystone'));
    }
    return initialSeed;
  });

  const [selectedHabitId, setSelectedHabitId] = useState<string>(() => habits[0]?.id || 'all');
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    habit?: HabitRecord;
    date: string;
    existingEntry?: BarometerEntry;
  }>({
    isOpen: false,
    date: today,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BAROMETER_KEY, JSON.stringify(entries));
    } catch (e) {
      console.error('Failed to save barometer entries to storage:', e);
    }
  }, [entries]);

  // Compute 14-day date window ending on `today`
  const last14Days = useMemo(() => {
    const dates: string[] = [];
    const baseDate = new Date(`${today}T00:00:00Z`);
    for (let i = 13; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setUTCDate(baseDate.getUTCDate() - i);
      dates.push(d.toISOString().slice(0, 10));
    }
    return dates;
  }, [today]);

  // Filter entries for the selected habit or aggregate all
  const filteredEntries = useMemo(() => {
    if (selectedHabitId === 'all') return entries;
    return entries.filter((e) => e.habitId === selectedHabitId);
  }, [entries, selectedHabitId]);

  // Metrics calculation
  const metrics = useMemo(() => {
    return calculateBarometerMetrics(filteredEntries, 30);
  }, [filteredEntries]);

  const handleSaveEntry = (newEntry: BarometerEntry) => {
    setEntries((prev) => {
      const existingIdx = prev.findIndex((e) => e.habitId === newEntry.habitId && e.date === newEntry.date);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = newEntry;
        return next;
      }
      return [newEntry, ...prev];
    });
  };

  const handleCellClick = (habit: HabitRecord, date: string) => {
    const existing = entries.find((e) => e.habitId === habit.id && e.date === date);
    setModalConfig({
      isOpen: true,
      habit,
      date,
      existingEntry: existing,
    });
  };

  return (
    <div
      className="barometer-dashboard"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        color: '#f8fafc',
        padding: '8px 0',
      }}
    >
      {/* Top Banner & Psychological Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
          border: '1px solid #334155',
          borderRadius: '20px',
          padding: '24px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '1.8rem' }}>📊</span>
              <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#f8fafc' }}>
                4-State Behavioral Barometer & CBT Friction Analyzer
              </h2>
            </div>
            <p style={{ margin: '8px 0 0', fontSize: '0.88rem', color: '#94a3b8', maxWidth: '720px', lineHeight: 1.5 }}>
              ก้าวข้ามการบันทึกแบบทวินิยม (สำเร็จ/ล้มเหลว) ที่สร้างบาดแผลทางอารมณ์ ด้วย <strong>โมเดลบารอมิเตอร์ 4 สถานะ</strong> (สำเร็จ, พักผ่อนชอบธรรม, ก้าวเล็กๆ, และสะดุดหลุดเป้า) ผสาน <strong>CBT Root-Cause Diagnostics</strong> แปลงทุกการสะดุดเป็นพิมพ์เขียวในการขจัดแรงเสียดทาน
            </p>
          </div>

          {/* Habit Filter Pill Selector */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>ฟิลเตอร์นิสัย:</span>
            <select
              value={selectedHabitId}
              onChange={(e) => setSelectedHabitId(e.target.value)}
              style={{
                background: '#1e293b',
                color: '#f8fafc',
                border: '1px solid #475569',
                padding: '8px 12px',
                borderRadius: '10px',
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <option value="all">🌟 รวมทุกนิสัย (All Habits)</option>
              {habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Primary KPI Gauges */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '14px',
            marginTop: '22px',
          }}
        >
          {/* Success Rate */}
          <div
            style={{
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: '14px',
              padding: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: '#6ee7b7', fontWeight: 600 }}>ความสำเร็จฉลุย (Active)</span>
              <span style={{ fontSize: '1.2rem' }}>✅</span>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#34d399', margin: '4px 0' }}>
              {Math.round(metrics.successRate * 100)}%
            </div>
            <div style={{ fontSize: '0.74rem', color: '#a7f3d0' }}>
              {metrics.successCount} วัน (จาก {metrics.totalLoggedDays} วันที่บันทึก)
            </div>
          </div>

          {/* Rest Integrity Score */}
          <div
            style={{
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              borderRadius: '14px',
              padding: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: '#93c5fd', fontWeight: 600 }}>สมดุลการพักฟื้น (Rest Integrity)</span>
              <span style={{ fontSize: '1.2rem' }}>🧘</span>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#60a5fa', margin: '4px 0' }}>
              {metrics.restIntegrityScore}%
            </div>
            <div style={{ fontSize: '0.74rem', color: '#bfdbfe' }}>
              {metrics.restSkipCount} วันพักฟื้นชอบธรรม (ป้องกันหมดไฟ)
            </div>
          </div>

          {/* Partial Momentum */}
          <div
            style={{
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: '14px',
              padding: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: '#fcd34d', fontWeight: 600 }}>โมเมนตัมยืดหยุ่น (Elastic Steps)</span>
              <span style={{ fontSize: '1.2rem' }}>⚡</span>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#fbbf24', margin: '4px 0' }}>
              {metrics.partialCount} วัน
            </div>
            <div style={{ fontSize: '0.74rem', color: '#fde68a' }}>
              คงวงจรประสาทแม้ในวันที่ติดขัด
            </div>
          </div>

          {/* Friction Vulnerability Score (FVS) */}
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '14px',
              padding: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: '#fca5a5', fontWeight: 600 }}>ดัชนีคอขวดสะดุด (FVS)</span>
              <span style={{ fontSize: '1.2rem' }}>🛑</span>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f87171', margin: '4px 0' }}>
              {metrics.frictionVulnerabilityScore} / 100
            </div>
            <div style={{ fontSize: '0.74rem', color: '#fecaca' }}>
              {metrics.frictionSlipCount} วันสะดุด (ข้อมูลสำหรับแก้ปัญหา)
            </div>
          </div>
        </div>
      </div>

      {/* 14-Day Visual Barometer Matrix (Way of Life Inspired) */}
      <div
        style={{
          background: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: '18px',
          padding: '20px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#e2e8f0' }}>
              ตารางบารอมิเตอร์รายวัน (14-Day Barometer Matrix)
            </h3>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
              คลิกที่ช่องวันที่ของแต่ละนิสัย เพื่อบันทึกสถานะหรืออ่านการสะท้อนความคิดย้อนหลัง
            </div>
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', fontSize: '0.75rem', color: '#94a3b8' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: '#10b981', display: 'inline-block' }} /> สำเร็จ
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: '#3b82f6', display: 'inline-block' }} /> พักผ่อน
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: '#f59e0b', display: 'inline-block' }} /> ก้าวเล็ก
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: '#ef4444', display: 'inline-block' }} /> สะดุด
            </span>
          </div>
        </div>

        {/* Matrix Container */}
        <div style={{ overflowX: 'auto', paddingBottom: '8px' }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '6px' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '6px 12px', fontSize: '0.8rem', color: '#64748b', minWidth: '160px' }}>
                  นิสัย
                </th>
                {last14Days.map((d) => {
                  const isToday = d === today;
                  const dayNum = parseInt(d.slice(8), 10);
                  return (
                    <th
                      key={d}
                      style={{
                        textAlign: 'center',
                        fontSize: '0.72rem',
                        color: isToday ? '#38bdf8' : '#64748b',
                        fontWeight: isToday ? 800 : 500,
                        padding: '4px',
                        minWidth: '32px',
                      }}
                    >
                      <div>{d.slice(5, 7)}/{dayNum}</div>
                      {isToday && <div style={{ fontSize: '0.62rem', color: '#0ea5e9' }}>วันนี้</div>}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {habits.map((h) => {
                return (
                  <tr key={h.id}>
                    <td style={{ padding: '6px 12px', fontSize: '0.85rem', fontWeight: 600, color: '#f1f5f9' }}>
                      {h.name}
                    </td>
                    {last14Days.map((dateStr) => {
                      const entry = entries.find((e) => e.habitId === h.id && e.date === dateStr);
                      let bgColor = '#1e293b';
                      let icon = '';
                      let border = '1px solid #334155';

                      if (entry) {
                        switch (entry.status) {
                          case 'success':
                            bgColor = '#10b981';
                            border = '1px solid #059669';
                            icon = '✓';
                            break;
                          case 'rest_skip':
                            bgColor = '#3b82f6';
                            border = '1px solid #2563eb';
                            icon = '🧘';
                            break;
                          case 'partial_step':
                            bgColor = '#f59e0b';
                            border = '1px solid #d97706';
                            icon = '⚡';
                            break;
                          case 'friction_slip':
                            bgColor = '#ef4444';
                            border = '1px solid #dc2626';
                            icon = '✕';
                            break;
                        }
                      }

                      return (
                        <td key={dateStr} style={{ textAlign: 'center', padding: '0' }}>
                          <button
                            type="button"
                            onClick={() => handleCellClick(h, dateStr)}
                            title={`${h.name} (${dateStr}): ${entry ? entry.status : 'ยังไม่ได้บันทึก'}`}
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '8px',
                              background: bgColor,
                              border,
                              color: '#ffffff',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'transform 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.15)')}
                            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1.0)')}
                          >
                            {icon}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2-Column Section: Pareto Bottleneck Breakdown & Active CBT Intervention */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '20px',
        }}
      >
        {/* Pareto Bottleneck Chart */}
        <div
          style={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: '18px',
            padding: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <span style={{ fontSize: '1.3rem' }}>🩺</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#f1f5f9' }}>
                แผนภูมิพาเรโตคอขวดพฤติกรรม (Root-Cause Pareto)
              </h3>
              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                การกระจายตัวของ 6 แรงเสียดทานหลักจากบันทึกที่สะดุด
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {(Object.keys(BOTTLENECK_CATALOG) as RootCauseBottleneck[]).map((key) => {
              const def = BOTTLENECK_CATALOG[key];
              const stat = metrics.bottleneckBreakdown[key];
              const isDominant = metrics.dominantBottleneck === key && stat.count > 0;

              return (
                <div key={key}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isDominant ? '#f87171' : '#cbd5e1', fontWeight: isDominant ? 700 : 500 }}>
                      <span>{def.icon}</span>
                      <span>{def.title.split(' ')[0]}</span>
                      {isDominant && (
                        <span style={{ fontSize: '0.65rem', background: 'rgba(239, 68, 68, 0.25)', color: '#f87171', padding: '1px 6px', borderRadius: '4px' }}>
                          คอขวดหลัก (Primary)
                        </span>
                      )}
                    </span>
                    <span style={{ color: '#94a3b8', fontSize: '0.78rem' }}>
                      {stat.count} ครั้ง ({stat.percentage}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#1e293b', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${stat.percentage}%`,
                        height: '100%',
                        background: def.frictionColor,
                        borderRadius: '4px',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active CBT Intervention Card */}
        <div
          style={{
            background: 'linear-gradient(145deg, #182234, #0f172a)',
            border: '1px solid #334155',
            borderRadius: '18px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span style={{ fontSize: '1.4rem' }}>💡</span>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#38bdf8' }}>
                  มาตรการจิตวิทยาบำบัดทางความคิด (CBT Nudge)
                </h3>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                  คำแนะนำปรับสภาพแวดล้อมเฉพาะบุคคล
                </div>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(15, 23, 42, 0.7)',
                borderLeft: '4px solid #38bdf8',
                borderRadius: '10px',
                padding: '14px',
                marginBottom: '16px',
              }}
            >
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#7dd3fc', marginBottom: '6px', textTransform: 'uppercase' }}>
                แผนปฏิบัติการแก้ไขแรงเสียดทาน (Tailored Intervention):
              </div>
              <div style={{ fontSize: '0.88rem', color: '#f8fafc', lineHeight: 1.5 }}>
                {metrics.suggestedIntervention}
              </div>
            </div>

            {metrics.dominantBottleneck && (
              <div style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.4, marginBottom: '12px' }}>
                <strong>ดัดแปลงมุมมอง (Cognitive Reframe):</strong>
                <p style={{ margin: '4px 0 0', fontStyle: 'italic', color: '#e2e8f0' }}>
                  "{BOTTLENECK_CATALOG[metrics.dominantBottleneck].cbtReframe}"
                </p>
              </div>
            )}
          </div>

          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              fontSize: '0.78rem',
              color: '#bae6fd',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span>🛡️</span>
            <span>
              <strong>หลักจิตวิทยา Relapse Prevention:</strong> เมื่อหลุดเป้า อย่าลงโทษตัวเอง
              การหาสาเหตุที่แท้จริงช่วยคืนพลังใจและตัดวงจรความรู้สึกผิด (Abstinence Violation Effect)
            </span>
          </div>
        </div>
      </div>

      {/* Modal Integration */}
      {modalConfig.isOpen && modalConfig.habit && (
        <BarometerCheckinModal
          habit={modalConfig.habit}
          date={modalConfig.date}
          isOpen={modalConfig.isOpen}
          onClose={() => setModalConfig({ isOpen: false, date: today })}
          onSave={handleSaveEntry}
          existingEntry={modalConfig.existingEntry}
        />
      )}
    </div>
  );
};
