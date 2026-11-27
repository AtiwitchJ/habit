// apps/web/src/components/DiagnosticFunnel.tsx
import React, { useState } from 'react';
import {
  type DiagnosticAnswers,
  type PsychographicProfile,
  classifyPsychographicProfile,
} from '@habit/core/journey';

interface DiagnosticFunnelProps {
  onComplete: (profile: PsychographicProfile, answers: DiagnosticAnswers) => void;
  onSkip?: () => void;
}

export const DiagnosticFunnel: React.FC<DiagnosticFunnelProps> = ({ onComplete, onSkip }) => {
  const [step, setStep] = useState<number>(1);
  const [answers, setAnswers] = useState<Partial<DiagnosticAnswers>>({
    primaryGoal: 'energy',
    chronotype: 'bear_steady',
    energyDipTime: 'after_lunch',
    pastFailureReason: 'overambitious',
    dailyCommitmentMinutes: 2,
    identityStatement: 'ผู้ที่มีพลังชีวิตสดชื่นและรักษาคำพูดต่อตัวเอง',
  });
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const totalSteps = 4;

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      setIsAnalyzing(true);
      setTimeout(() => {
        const fullAnswers = answers as DiagnosticAnswers;
        const profile = classifyPsychographicProfile(fullAnswers);
        setIsAnalyzing(false);
        onComplete(profile, fullAnswers);
      }, 1400);
    }
  };

  if (isAnalyzing) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '380px',
          padding: '32px',
          textAlign: 'center',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(249, 115, 22, 0.04) 100%)',
          borderRadius: '24px',
          border: '1px solid rgba(245, 158, 11, 0.25)',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            border: '4px solid #f59e0b',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '20px',
          }}
        />
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text, #1e293b)', marginBottom: '8px' }}>
          🧠 กำลังวิเคราะห์และสอบเทียบโครงสร้างพฤติกรรมของคุณ...
        </h3>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted, #64748b)', maxWidth: '420px', lineHeight: 1.6 }}>
          ประมวลผลสมการ Circadian Chronobiology, กฎเพดาน Cognitive Load ของ Sweller และอัลกอริทึม Duke Behavioral Economics เพื่อกำหนดแผนที่เส้นทางที่เหมาะกับคุณที่สุด
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: '560px',
        margin: '0 auto',
        background: 'var(--card-bg, #ffffff)',
        borderRadius: '24px',
        boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.1)',
        border: '1px solid var(--border, rgba(0, 0, 0, 0.08))',
        padding: '28px',
      }}
    >
      {/* Progress Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div
          style={{
            flex: 1,
            backgroundColor: 'var(--border, rgba(0, 0, 0, 0.08))',
            height: '8px',
            borderRadius: '999px',
            overflow: 'hidden',
            marginRight: '16px',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(90deg, #f59e0b, #ea580c)',
              height: '100%',
              width: `${(step / totalSteps) * 100}%`,
              transition: 'width 0.4s ease',
            }}
          />
        </div>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f59e0b' }}>
          ขั้นตอน {step} จาก {totalSteps}
        </span>
      </div>

      {/* Step 1: Core Goal */}
      {step === 1 && (
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: '8px', color: 'var(--text, #1e293b)' }}>
            1. อะไรคือการเปลี่ยนแปลงที่คุณต้องการมากที่สุดในชีวิตตอนนี้?
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', marginBottom: '16px' }}>
            เลือกจุดยึดเหนี่ยวหลัก (Core Behavioral Anchor) เราจะปรับแต่งบทเรียนรอบสิ่งนี้
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { id: 'energy', label: '⚡ พลังชีวิตและความสดชื่น (Physical Energy)', desc: 'ทลายความอ่อนเพลียเรื้อรังและอาการเฉื่อยชายามเช้า' },
              { id: 'focus', label: '🎯 สมาธิโฟกัสลึกซึ้ง (Deep Mental Focus)', desc: 'พิชิตสิ่งรบกวนจากหน้าจอและอาการสมองล้า (Brain Fog)' },
              { id: 'calm', label: '🌿 ความสงบและสมดุลทางอารมณ์ (Emotional Calm)', desc: 'ลดความวิตกกังวลและความกดดันแบบ Perfectionist' },
              { id: 'consistency', label: '🛡️ วินัยและความสม่ำเสมอ (Unshakeable Consistency)', desc: 'หยุดวงจรล้มเลิกนิสัยหลังจากทำไปได้เพียง 3-4 วัน' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAnswers({ ...answers, primaryGoal: opt.id as any })}
                style={{
                  padding: '14px 18px',
                  borderRadius: '16px',
                  border: answers.primaryGoal === opt.id ? '2px solid #f59e0b' : '1px solid var(--border, rgba(0, 0, 0, 0.1))',
                  backgroundColor: answers.primaryGoal === opt.id ? 'rgba(245, 158, 11, 0.08)' : 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: answers.primaryGoal === opt.id ? '#d97706' : 'inherit' }}>
                  {opt.label}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted, #64748b)', marginTop: '4px' }}>
                  {opt.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Chronotype */}
      {step === 2 && (
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: '8px', color: 'var(--text, #1e293b)' }}>
            2. ช่วงเวลาใดที่สมองของคุณตื่นตัวและมีสมาธิตามธรรมชาติ?
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', marginBottom: '16px' }}>
            เราปรับนิสัยให้สอดรับกับชีววิทยาของคุณ ไม่บังคับตื่นตี 5 อย่างไร้หลักวิทยาศาสตร์
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { id: 'lion_morning', label: '🌅 นกเช้า / สิงโต (Early Lark Peak)', desc: 'ตื่นง่าย สดชื่นและมีสมาธิสูงสุดก่อนเที่ยงวัน' },
              { id: 'bear_steady', label: '☀️ หมีแสงตะวัน (Steady Bear Daylight)', desc: 'ตื่นตัวตามแสงอาทิตย์ มีพลังสม่ำเสมอระหว่าง 10:00 - 16:00 น.' },
              { id: 'wolf_evening', label: '🌙 หมาป่ายามค่ำ (Night Owl Evening)', desc: 'เครื่องติดช้าในยามเช้า แต่สมองแล่นและมีความคิดสร้างสรรค์หลังอาทิตย์ตก' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAnswers({ ...answers, chronotype: opt.id as any })}
                style={{
                  padding: '14px 18px',
                  borderRadius: '16px',
                  border: answers.chronotype === opt.id ? '2px solid #f59e0b' : '1px solid var(--border, rgba(0, 0, 0, 0.1))',
                  backgroundColor: answers.chronotype === opt.id ? 'rgba(245, 158, 11, 0.08)' : 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: answers.chronotype === opt.id ? '#d97706' : 'inherit' }}>
                  {opt.label}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted, #64748b)', marginTop: '4px' }}>
                  {opt.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Past Failure Vector */}
      {step === 3 && (
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: '8px', color: 'var(--text, #1e293b)' }}>
            3. อะไรคืออุปสรรคที่เคยทำให้คุณหลุดจากแผนการสร้างนิสัยในอดีต?
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', marginBottom: '16px' }}>
            การระบุจุดเปราะบางช่วยให้เราสร้างเกราะป้องกันทางจิตวิทยาที่ตรงจุด
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { id: 'overambitious', label: '💥 กับดัก All-or-Nothing (ไฟแรงแล้ววูบ)', desc: 'ตั้งเป้าหมายใหญ่เกินไป พอทำไม่ได้ครบก็ถอดใจล้มเลิกทั้งหมด' },
              { id: 'discouraged', label: '💔 ความรู้สึกผิดเมื่อพลาดไป 1 วัน (AVE Trap)', desc: 'ขาดการทำไปวันเดียว รู้สึกว่าทุกอย่างพังทลายจนไม่อยากเปิดแอป' },
              { id: 'low_energy', label: '🪫 อ่อนเพลียจนไม่มีแรงใจ (Ego Depletion)', desc: 'เหนื่อยล้าจากภาระงานจนไม่มีพลังงานสมองเหลือไว้สร้างสิ่งใหม่' },
              { id: 'forgot', label: '🌫️ ลืมทำเพราะขาดตัวกระตุ้นที่ชัดเจน (Cue Absence)', desc: 'ยุ่งจนวันหมดไปโดยไม่ได้นึกถึง ไม่มีจุดเชื่อมโยงกับกิจวัตรเดิม' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAnswers({ ...answers, pastFailureReason: opt.id as any })}
                style={{
                  padding: '14px 18px',
                  borderRadius: '16px',
                  border: answers.pastFailureReason === opt.id ? '2px solid #f59e0b' : '1px solid var(--border, rgba(0, 0, 0, 0.1))',
                  backgroundColor: answers.pastFailureReason === opt.id ? 'rgba(245, 158, 11, 0.08)' : 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: answers.pastFailureReason === opt.id ? '#d97706' : 'inherit' }}>
                  {opt.label}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted, #64748b)', marginTop: '4px' }}>
                  {opt.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 4: Identity Statement & 2-Minute Promise */}
      {step === 4 && (
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: '8px', color: 'var(--text, #1e293b)' }}>
            4. คุณกำลังจะลงคะแนนเสียงเพื่อก้าวสู่การเป็นคนแบบไหน?
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', marginBottom: '16px' }}>
            James Clear ชี้ว่าการเปลี่ยนแปลงนิสัยที่ยั่งยืนคือ "การเปลี่ยนตัวตน (Identity Shift)" ไม่ใช่แค่การติ๊กถูก
          </p>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#f59e0b', marginBottom: '6px' }}>
              คำประกาศตัวตนของคุณ (Identity Declaration)
            </label>
            <input
              type="text"
              value={answers.identityStatement || ''}
              onChange={(e) => setAnswers({ ...answers, identityStatement: e.target.value })}
              placeholder="เช่น ผู้ที่มีพลังชีวิตสดชื่นและรักษาคำพูดต่อตัวเอง"
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '14px',
                border: '1px solid var(--border, rgba(0, 0, 0, 0.15))',
                background: 'var(--input-bg, rgba(0,0,0,0.02))',
                fontSize: '0.9rem',
                fontWeight: 600,
                color: 'var(--text, inherit)',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div
            style={{
              padding: '14px',
              borderRadius: '16px',
              backgroundColor: 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.2)',
              fontSize: '0.82rem',
              color: '#b45309',
              lineHeight: 1.5,
            }}
          >
            🛡️ <strong>คำสัญญา 2 นาที (The 2-Minute Promise):</strong> ในบทที่ 1 คุณจะได้รับมอบหมายเพียง 1 กิจวัตรเล็กๆ ที่ใช้เวลาไม่เกิน 120 วินาทีต่อวัน เราจะไม่ยอมให้คุณล้มเหลวเพราะความเหนื่อยล้าอีกต่อไป
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--border, rgba(0, 0, 0, 0.08))' }}>
        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--text-muted, #94a3b8)',
              cursor: 'pointer',
            }}
          >
            ข้ามไปยังหน้ากระดานหลัก
          </button>
        )}
        <div style={{ marginLeft: 'auto' }}>
          <button
            type="button"
            onClick={handleNext}
            style={{
              padding: '12px 24px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.9rem',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 8px 16px -4px rgba(234, 88, 12, 0.3)',
              transition: 'transform 0.1s ease',
            }}
          >
            {step === totalSteps ? 'ปลดล็อกพิมพ์เขียวประจำตัว ➔' : 'ต่อไป ➔'}
          </button>
        </div>
      </div>
    </div>
  );
};
