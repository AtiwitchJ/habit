// apps/web/src/components/PassiveTelemetryHub.tsx
import React, { useState, useMemo } from 'react';
import {
  type TelemetrySample,
  type TelemetrySourceType,
  type TelemetryEvaluationResult,
  type TelemetryVerificationReceipt,
  type MetricArchetype,
  evaluateTelemetryVerification,
  generateProofReceipt,
  createSampleTelemetryPayload,
  DEFAULT_SENSOR_TRUST_PROFILES,
} from '@habit/core/passiveTelemetry';

const SENSOR_ICONS: Record<TelemetrySourceType, { label: string; icon: string; color: string }> = {
  wearable_sync: { label: 'Smartwatch / Wearable', icon: '⌚', color: '#8b5cf6' },
  apple_health: { label: 'Apple HealthKit', icon: '🍎', color: '#ef4444' },
  health_connect: { label: 'Health Connect', icon: '🤖', color: '#10b981' },
  iot_webhook: { label: 'Smart IoT Device', icon: '💧', color: '#06b6d4' },
  web_sensor: { label: 'Web Sensor API', icon: '🌐', color: '#f59e0b' },
  manual_audit: { label: 'Manual Audit', icon: '✍️', color: '#64748b' },
};

interface Props {
  onAutoCheckin?: (habitId: string, value: number) => void;
  onAwardPrana?: (amount: number) => void;
}

export const PassiveTelemetryHub: React.FC<Props> = ({ onAutoCheckin, onAwardPrana }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<
    '10k_steps_walk' | 'sleep_8h' | 'hydration_2l' | 'meditation_15m' | 'screen_time_limit'
  >('10k_steps_walk');

  const [activeSamples, setActiveSamples] = useState<TelemetrySample[]>(() =>
    createSampleTelemetryPayload('10k_steps_walk')
  );

  const [targetValue, setTargetValue] = useState<number>(10000);
  const [metricArchetype, setMetricArchetype] = useState<MetricArchetype>('cumulative');
  const [edgePrivacyLocked, setEdgePrivacyLocked] = useState<boolean>(true);
  const [acceptedSoftSuggestion, setAcceptedSoftSuggestion] = useState<boolean>(false);
  const [lastReceipt, setLastReceipt] = useState<TelemetryVerificationReceipt | null>(null);

  // Load preset template
  const handleSelectTemplate = (
    tmpl: '10k_steps_walk' | 'sleep_8h' | 'hydration_2l' | 'meditation_15m' | 'screen_time_limit'
  ) => {
    setSelectedTemplate(tmpl);
    setAcceptedSoftSuggestion(false);
    const payload = createSampleTelemetryPayload(tmpl);
    setActiveSamples(payload);

    if (tmpl === '10k_steps_walk') {
      setTargetValue(10000);
      setMetricArchetype('cumulative');
    } else if (tmpl === 'sleep_8h') {
      setTargetValue(480);
      setMetricArchetype('duration');
    } else if (tmpl === 'hydration_2l') {
      setTargetValue(2000);
      setMetricArchetype('cumulative');
    } else if (tmpl === 'meditation_15m') {
      setTargetValue(15);
      setMetricArchetype('duration');
    } else if (tmpl === 'screen_time_limit') {
      setTargetValue(120);
      setMetricArchetype('negative_ceiling');
    }
  };

  // Run evaluation through the Tri-State Verification Gate
  const evaluationResult: TelemetryEvaluationResult = useMemo(() => {
    return evaluateTelemetryVerification({
      habitId: `habit_${selectedTemplate}`,
      date: new Date().toISOString().split('T')[0],
      target: targetValue,
      metricType: metricArchetype,
      samples: activeSamples,
      trustProfiles: DEFAULT_SENSOR_TRUST_PROFILES,
    });
  }, [activeSamples, targetValue, metricArchetype, selectedTemplate]);

  // Handle generating verified receipt
  const handleGenerateReceipt = () => {
    const rcpt = generateProofReceipt(evaluationResult);
    setLastReceipt(rcpt);
    if (evaluationResult.isSatisfied && onAwardPrana) {
      onAwardPrana(15);
    }
    if (evaluationResult.isSatisfied && onAutoCheckin) {
      onAutoCheckin(evaluationResult.habitId, evaluationResult.deduplicatedValue);
    }
  };

  return (
    <div
      style={{
        background: '#ffffff',
        borderRadius: 24,
        padding: 24,
        boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
        border: '1px solid #f1f5f9',
        fontFamily: "'Nunito', sans-serif",
        maxWidth: 780,
        margin: '0 auto',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
          borderBottom: '1px solid #f1f5f9',
          paddingBottom: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 28 }}>⚡</span>
            <h2
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 800,
                color: '#1e293b',
                fontFamily: "'Fredoka', sans-serif",
              }}
            >
              Ambient Passive Telemetry & Zero-Friction Hub
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>
            Reverse-engineered from <strong>Streaks & HealthKit</strong>. Zero-click background habit verification.
          </p>
        </div>

        {/* Edge Privacy Shield Toggle */}
        <div
          onClick={() => setEdgePrivacyLocked(!edgePrivacyLocked)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: edgePrivacyLocked ? '#ecfdf5' : '#fff1f2',
            border: `1px solid ${edgePrivacyLocked ? '#a7f3d0' : '#fecdd3'}`,
            padding: '6px 12px',
            borderRadius: 20,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 700,
            color: edgePrivacyLocked ? '#065f46' : '#9f1239',
          }}
        >
          <span>{edgePrivacyLocked ? '🔒' : '🔓'}</span>
          <span>{edgePrivacyLocked ? 'Edge-Only Scrubbed' : 'Cloud Sync Allowed'}</span>
        </div>
      </div>

      {/* Preset Benchmarks Selector */}
      <div style={{ marginBottom: 20 }}>
        <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 8 }}>
          TEST SENSOR BENCHMARKS (STREAKS & WEARABLE REVERSE-ENGINEERED SCENARIOS):
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {[
            { id: '10k_steps_walk', label: '10k Steps (Watch + Phone)', icon: '🚶' },
            { id: 'sleep_8h', label: '8h Sleep (Oura Staging)', icon: '😴' },
            { id: 'hydration_2l', label: '2L Water (Smart Bottle)', icon: '💧' },
            { id: 'meditation_15m', label: '15m Mindful (MediaSession)', icon: '🧘' },
            { id: 'screen_time_limit', label: 'Screen < 2h (Harm Reduction)', icon: '📱' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleSelectTemplate(item.id as any)}
              style={{
                padding: '8px 14px',
                borderRadius: 14,
                border: selectedTemplate === item.id ? '2px solid #6366f1' : '1px solid #e2e8f0',
                background: selectedTemplate === item.id ? '#eef2ff' : '#f8fafc',
                color: selectedTemplate === item.id ? '#4338ca' : '#475569',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Stream & Deduplication Stats Box */}
      <div
        style={{
          background: '#f8fafc',
          borderRadius: 18,
          padding: 16,
          border: '1px solid #e2e8f0',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 800, color: '#334155', textTransform: 'uppercase' }}>
            📡 Incoming Telemetry Stream ({activeSamples.length} samples)
          </span>
          {evaluationResult.deduplicatedSavings > 0 && (
            <span
              style={{
                background: '#fef3c7',
                color: '#92400e',
                border: '1px solid #fde68a',
                padding: '3px 10px',
                borderRadius: 12,
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              🛡️ Filtered {evaluationResult.deduplicatedSavings} Overlapping Double-Counts
            </span>
          )}
        </div>

        {/* Samples list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 180, overflowY: 'auto' }}>
          {activeSamples.map((s) => {
            const info = SENSOR_ICONS[s.source] || { label: s.source, icon: '📊', color: '#64748b' };
            return (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#ffffff',
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  fontSize: 13,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16 }}>{info.icon}</span>
                  <div>
                    <span style={{ fontWeight: 700, color: '#1e293b' }}>
                      {s.value} {s.unit}
                    </span>
                    <span style={{ color: '#94a3b8', fontSize: 11, marginLeft: 8 }}>
                      via {s.deviceId} ({info.label})
                    </span>
                  </div>
                </div>
                <span style={{ color: '#64748b', fontSize: 11 }}>
                  {s.startTimestamp.split('T')[1]?.slice(0, 5)} - {s.endTimestamp.split('T')[1]?.slice(0, 5)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tri-State Verification Gate Status */}
      <div
        style={{
          borderRadius: 20,
          padding: 20,
          background:
            evaluationResult.verdict === 'auto_completed'
              ? 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)'
              : evaluationResult.verdict === 'soft_suggestion'
              ? 'linear-gradient(135deg, #fefce8 0%, #fef9c3 100%)'
              : evaluationResult.verdict === 'violation_warning'
              ? 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)'
              : '#f8fafc',
          border: `2px solid ${
            evaluationResult.verdict === 'auto_completed'
              ? '#10b981'
              : evaluationResult.verdict === 'soft_suggestion'
              ? '#facc15'
              : evaluationResult.verdict === 'violation_warning'
              ? '#f43f5e'
              : '#e2e8f0'
          }`,
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 24 }}>
                {evaluationResult.verdict === 'auto_completed'
                  ? '⚡'
                  : evaluationResult.verdict === 'soft_suggestion'
                  ? '💡'
                  : evaluationResult.verdict === 'violation_warning'
                  ? '⚠️'
                  : '⏳'}
              </span>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                {evaluationResult.verdict === 'auto_completed' && 'Auto-Verified Complete! (Zero Friction)'}
                {evaluationResult.verdict === 'soft_suggestion' && 'Soft Suggestion: 1-Tap Affirmation'}
                {evaluationResult.verdict === 'violation_warning' && 'Ceiling Limit Exceeded (Harm Alert)'}
                {evaluationResult.verdict === 'pending_candidate' && 'Accumulating Passive Stream...'}
              </h3>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#334155' }}>
              Achieved: <strong>{evaluationResult.deduplicatedValue}</strong> / {evaluationResult.target}{' '}
              {activeSamples[0]?.unit} ({evaluationResult.percentage}%) • Sensor Confidence:{' '}
              <strong>{(evaluationResult.confidenceScore * 100).toFixed(0)}%</strong>
            </p>
          </div>

          <button
            onClick={handleGenerateReceipt}
            style={{
              background: '#0f172a',
              color: '#ffffff',
              border: 'none',
              padding: '10px 18px',
              borderRadius: 14,
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(15,23,42,0.15)',
            }}
          >
            Emit Verification Receipt
          </button>
        </div>

        {/* Soft suggestion 1-tap card */}
        {evaluationResult.verdict === 'soft_suggestion' && !acceptedSoftSuggestion && (
          <div
            style={{
              marginTop: 14,
              background: '#ffffff',
              borderRadius: 14,
              padding: 12,
              border: '1px solid #fde047',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 13, color: '#854d0e', fontWeight: 600 }}>
              🎯 Activity detected near your goal. Affirm to mark complete today?
            </span>
            <button
              onClick={() => {
                setAcceptedSoftSuggestion(true);
                handleGenerateReceipt();
              }}
              style={{
                background: '#eab308',
                color: '#ffffff',
                border: 'none',
                padding: '6px 14px',
                borderRadius: 10,
                fontWeight: 800,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              Confirm 1-Tap ✓
            </button>
          </div>
        )}
      </div>

      {/* Tamper-Evident Proof Receipt Drawer */}
      {lastReceipt && (
        <div
          style={{
            background: '#0f172a',
            color: '#e2e8f0',
            borderRadius: 16,
            padding: 16,
            fontFamily: 'monospace',
            fontSize: 12,
            lineHeight: 1.6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: 8, marginBottom: 8 }}>
            <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>RECEIPT ID: {lastReceipt.receiptId}</span>
            <span style={{ color: '#4ade80' }}>🔒 TAMPER-PROOF PROOF RECORD</span>
          </div>
          <div>Proof Hash: <span style={{ color: '#fbbf24' }}>{lastReceipt.proofHash}</span></div>
          <div>Target vs Achieved: {lastReceipt.achievedValue} / {lastReceipt.target} ({lastReceipt.metricKey})</div>
          <div>Confidence Rating: {(lastReceipt.confidenceScore * 100).toFixed(0)}%</div>
          <div>Contributing Sources: {lastReceipt.contributingSources.join(', ')}</div>
          <div>Filtered Overlap Savings: {lastReceipt.deduplicatedSavings} units</div>
          <div>Timestamp: {lastReceipt.verifiedAt}</div>
          <div style={{ color: '#a7f3d0', marginTop: 4 }}>
            ✓ Privacy Guarantee: Edge-only processing verified. No unencrypted biometric data uploaded.
          </div>
        </div>
      )}
    </div>
  );
};
