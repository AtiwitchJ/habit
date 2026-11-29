import React, { useState, useEffect, useMemo } from 'react';
import {
  calculateWillingness,
  calculateValuesCongruencyIndex,
  calculateCommittedActionProbability,
  defusionTextReframing,
  getPrebuiltDefusionAirlockExercises,
  getDefusionExerciseById,
  assessHexaflexPillars,
  generateHexaflexProfile,
  getValueDomainMetadata,
  formatHexaflexPillarName,
  getValueDomainVector,
  getHabitCategoryVector,
  type HexaflexPillar,
  type ValueDomain,
  type DefusionMetaphorType,
  type DefusionAirlockExercise,
  type ValuesCommitment,
  type DefusionAirlockLog,
  type HexaflexRadarData
} from '@habit/core/psychologicalFlexibility';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface PsychologicalFlexibilityHubProps {
  userPrana: number;
  habits: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEYS = {
  LOGS: 'habit_act_defusion_logs_v1',
  COMMITMENTS: 'habit_act_values_commitments_v1',
  WILLINGNESS_DIAL: 'habit_act_willingness_dial_v1',
};

export const PsychologicalFlexibilityHub: React.FC<PsychologicalFlexibilityHubProps> = ({
  userPrana,
  habits,
  onAwardPrana,
  onSyncNotification,
}) => {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    'hexaflex_radar' | 'defusion_airlock' | 'willingness_dial' | 'values_compass' | 'act_journal'
  >('hexaflex_radar');

  // Logs & Commitments State
  const [logs, setLogs] = useState<DefusionAirlockLog[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOGS);
      if (saved) return JSON.parse(saved);
    } catch {}
    // Initial sample logs
    return [
      {
        id: 'init-log-1',
        habitId: habits[0]?.id || 'demo-1',
        stickyThoughtContent: 'รู้สึกเหนื่อยเกินไปและไม่มีสมาธิเลย',
        defusionTechnique: 'leaves_on_stream',
        willingnessPre: 3,
        willingnessPost: 8,
        avoidanceIntensity: 4,
        committedActionTaken: true,
        pranaEarned: 20,
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
      },
    ];
  });

  const [commitments, setCommitments] = useState<ValuesCommitment[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COMMITMENTS);
      if (saved) return JSON.parse(saved);
    } catch {}
    // Default initial commitment for first habit if available
    if (habits.length > 0) {
      return [
        {
          id: 'vc-init-1',
          habitId: habits[0].id,
          habitName: habits[0].name,
          valueDomain: 'vitality_health',
          underlyingWhyStatement: 'เพื่อทะนุถนอมร่างกายและมีพลังงานสร้างสรรค์สิ่งดีๆ ให้ชีวิต',
          vciScore: 0.92,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
    }
    return [];
  });

  // Willingness Dial State
  const [willingnessDial, setWillingnessDial] = useState<number>(() => {
    try {
      const val = localStorage.getItem(STORAGE_KEYS.WILLINGNESS_DIAL);
      return val ? Number(val) : 7;
    } catch {
      return 7;
    }
  });
  const [avoidanceUrge, setAvoidanceUrge] = useState<number>(3);
  const [defusionClarity, setDefusionClarity] = useState<number>(3);

  // Defusion Airlock Active Session State
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('leaves_on_stream');
  const [stickyThoughtInput, setStickyThoughtInput] = useState<string>('ฉันยังไม่พร้อม ทำไปก็ไม่เห็นผลอะไร');
  const [airlockSelectedHabitId, setAirlockSelectedHabitId] = useState<string>(habits[0]?.id || '');
  const [airlockWillingnessPre, setAirlockWillingnessPre] = useState<number>(3);
  const [airlockWillingnessPost, setAirlockWillingnessPost] = useState<number>(7);
  const [isAirlockActive, setIsAirlockActive] = useState<boolean>(false);
  const [airlockTimeRemaining, setAirlockTimeRemaining] = useState<number>(30);
  const [airlockStepIndex, setAirlockStepIndex] = useState<number>(0);
  const [airlockCommittedCheck, setAirlockCommittedCheck] = useState<boolean>(true);
  const [airlockSuccessMessage, setAirlockSuccessMessage] = useState<string | null>(null);

  // New Values Commitment Form State
  const [formHabitId, setFormHabitId] = useState<string>(habits[0]?.id || '');
  const [formValueDomain, setFormValueDomain] = useState<ValueDomain>('vitality_health');
  const [formWhyStatement, setFormWhyStatement] = useState<string>('');

  // Persist State
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    } catch {}
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.COMMITMENTS, JSON.stringify(commitments));
    } catch {}
  }, [commitments]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WILLINGNESS_DIAL, willingnessDial.toString());
    } catch {}
  }, [willingnessDial]);

  // Derived Calculations
  const exercises = useMemo(() => getPrebuiltDefusionAirlockExercises(), []);
  const activeExercise = useMemo(
    () => getDefusionExerciseById(selectedExerciseId) || exercises[0],
    [selectedExerciseId, exercises]
  );

  const reframedThought = useMemo(
    () => defusionTextReframing(stickyThoughtInput),
    [stickyThoughtInput]
  );

  const currentWillingnessScore = useMemo(
    () => calculateWillingness(willingnessDial, avoidanceUrge, defusionClarity),
    [willingnessDial, avoidanceUrge, defusionClarity]
  );

  const hexaflexRadar: HexaflexRadarData = useMemo(
    () => assessHexaflexPillars(logs, commitments, 7),
    [logs, commitments]
  );

  // Airlock Timer Effect
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    if (isAirlockActive && airlockTimeRemaining > 0) {
      timer = setInterval(() => {
        setAirlockTimeRemaining((prev) => {
          if (prev <= 1) {
            setIsAirlockActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isAirlockActive, airlockTimeRemaining]);

  // Progress steps for airlock
  useEffect(() => {
    if (!isAirlockActive) return;
    const totalDuration = activeExercise.durationSeconds;
    const elapsed = totalDuration - airlockTimeRemaining;
    const stepCount = activeExercise.scriptTh.length;
    const stepDuration = totalDuration / stepCount;
    const currentStep = Math.min(stepCount - 1, Math.floor(elapsed / stepDuration));
    setAirlockStepIndex(currentStep);
  }, [airlockTimeRemaining, isAirlockActive, activeExercise]);

  const handleStartAirlock = () => {
    setAirlockTimeRemaining(activeExercise.durationSeconds);
    setAirlockStepIndex(0);
    setIsAirlockActive(true);
    setAirlockSuccessMessage(null);
  };

  const handleCompleteAirlock = () => {
    const newLog: DefusionAirlockLog = {
      id: `log-${Date.now()}`,
      habitId: airlockSelectedHabitId || 'general',
      stickyThoughtContent: stickyThoughtInput.trim(),
      defusionTechnique: activeExercise.metaphorType,
      willingnessPre: airlockWillingnessPre,
      willingnessPost: airlockWillingnessPost,
      avoidanceIntensity: 3,
      committedActionTaken: airlockCommittedCheck,
      pranaEarned: activeExercise.pranaReward,
      timestamp: new Date().toISOString(),
    };

    setLogs((prev) => [newLog, ...prev]);
    onAwardPrana(activeExercise.pranaReward);
    setIsAirlockActive(false);
    setAirlockSuccessMessage(
      `🚪 ปลดพันธนาการความคิดสำเร็จ! รับ +${activeExercise.pranaReward} ปราณ พร้อมก้าวสู่การกระทำตามคุณค่า`
    );

    if (onSyncNotification) {
      onSyncNotification(
        `🚪 ผ่านแอร์ล็อคถอยห่างจากความคิด: "${activeExercise.nameTh}" (+${activeExercise.pranaReward} ปราณ)`
      );
    }
  };

  const handleSaveCommitment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formHabitId || !formWhyStatement.trim()) return;

    const matchedHabit = habits.find((h) => h.id === formHabitId);
    const habitCategoryVec = getHabitCategoryVector(matchedHabit?.name || '');
    const valueDomainVec = getValueDomainVector(formValueDomain);
    const calculatedVci = calculateValuesCongruencyIndex(habitCategoryVec, valueDomainVec);

    const newCommitment: ValuesCommitment = {
      id: `vc-${Date.now()}`,
      habitId: formHabitId,
      habitName: matchedHabit?.name || 'นิสัยของคุณ',
      valueDomain: formValueDomain,
      underlyingWhyStatement: formWhyStatement.trim(),
      vciScore: calculatedVci,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setCommitments((prev) => {
      const filtered = prev.filter((c) => c.habitId !== formHabitId);
      return [...filtered, newCommitment];
    });

    setFormWhyStatement('');
    if (onSyncNotification) {
      onSyncNotification(`🧭 ผูกพันธสัญญานิสัย "${matchedHabit?.name}" กับคุณค่าสำเร็จ (VCI: ${calculatedVci})`);
    }
  };

  const handleDeleteCommitment = (id: string) => {
    setCommitments((prev) => prev.filter((c) => c.id !== id));
  };

  // Helper to calculate radar chart points
  const radarPoints = useMemo(() => {
    const totalPillars = 6;
    const centerX = 150;
    const centerY = 150;
    const maxRadius = 100;

    return hexaflexRadar.pillars.map((p, index) => {
      const angle = (Math.PI * 2 * index) / totalPillars - Math.PI / 2;
      const radius = p.score * maxRadius;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      return { x, y, pillar: p.pillar, score: p.score };
    });
  }, [hexaflexRadar]);

  const radarPolygonPoints = radarPoints.map((pt) => `${pt.x},${pt.y}`).join(' ');

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-teal-900/40 via-emerald-900/30 to-sky-900/40 border border-teal-500/30 backdrop-blur-md relative overflow-hidden shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🧠</span>
              <h2 className="text-xl font-bold text-white tracking-wide">
                สถาปัตยกรรมความยืดหยุ่นทางจิตวิทยา (ACT Hexaflex & Values Engine)
              </h2>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Sprint 65
              </span>
            </div>
            <p className="text-sm text-stone-300 max-w-2xl leading-relaxed">
              เปลี่ยนจากการต่อสู้กับความคิด มาเป็นการโอบรับความอึดอัดและลงมือทำตามคุณค่าที่แท้จริง
              ด้วยหลักการจิตวิทยาคลินิก Acceptance & Commitment Therapy (Dr. Steven C. Hayes)
            </p>
          </div>

          <div className="flex items-center gap-3 bg-stone-900/60 px-4 py-2 rounded-2xl border border-stone-800">
            <span className="text-xl">✨</span>
            <div>
              <div className="text-[10px] text-stone-400 uppercase font-semibold">พลังปราณจิตใจ</div>
              <div className="text-lg font-black text-amber-400">{userPrana} ปราณ</div>
            </div>
          </div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('hexaflex_radar')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'hexaflex_radar'
              ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          🕸️ เรดาร์ความยืดหยุ่นใจ (Hexaflex Radar)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('defusion_airlock')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'defusion_airlock'
              ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          🚪 แอร์ล็อคถอยห่างจากความคิด 30 วิ (Defusion Airlock)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('willingness_dial')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'willingness_dial'
              ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          🎛️ ปุ่มหมุนขยายพื้นที่ใจ (Willingness Dial)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('values_compass')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'values_compass'
              ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          🧭 เข็มทิศคุณค่า & พันธสัญญา (Values Compass)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('act_journal')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'act_journal'
              ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          📜 ประวัติแอร์ล็อค & สถิติ ({logs.length})
        </button>
      </div>

      {/* TAB 1: HEXAFLEX SPIDER RADAR */}
      {activeTab === 'hexaflex_radar' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Radar Visualizer */}
            <div className="lg:col-span-1 p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col items-center justify-center text-center">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">
                ดัชนีความยืดหยุ่นใจ 6 เสาหลัก (Hexaflex)
              </span>

              <div className="relative w-72 h-72 my-2">
                <svg className="w-full h-full" viewBox="0 0 300 300">
                  {/* Concentric Hexagon Background Grid */}
                  {[0.25, 0.5, 0.75, 1.0].map((scale, i) => {
                    const r = 100 * scale;
                    const pts = Array.from({ length: 6 }).map((_, idx) => {
                      const ang = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
                      return `${150 + r * Math.cos(ang)},${150 + r * Math.sin(ang)}`;
                    }).join(' ');
                    return (
                      <polygon
                        key={i}
                        points={pts}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                        className="text-stone-200 dark:text-stone-800"
                        strokeDasharray={scale < 1.0 ? '3 3' : undefined}
                      />
                    );
                  })}

                  {/* 6 Radial Axis Lines */}
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const ang = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
                    return (
                      <line
                        key={idx}
                        x1="150"
                        y1="150"
                        x2={150 + 100 * Math.cos(ang)}
                        y2={150 + 100 * Math.sin(ang)}
                        stroke="currentColor"
                        strokeWidth="1"
                        className="text-stone-200 dark:text-stone-800"
                      />
                    );
                  })}

                  {/* Dynamic Hexaflex Area Polygon */}
                  <polygon
                    points={radarPolygonPoints}
                    fill="rgba(20, 184, 166, 0.25)"
                    stroke="#14b8a6"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    className="transition-all duration-700 ease-out"
                  />

                  {/* Vertex Points */}
                  {radarPoints.map((pt, idx) => (
                    <circle
                      key={idx}
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      fill="#0d9488"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  ))}
                </svg>
              </div>

              <div className="mt-2 space-y-1">
                <div className="text-2xl font-black text-stone-900 dark:text-white">
                  {Math.round(hexaflexRadar.overallFlexibilityIndex * 100)}%
                </div>
                <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  {hexaflexRadar.flexibilityTierTh}
                </div>
              </div>
            </div>

            {/* 6 Pillar Details Grid */}
            <div className="lg:col-span-2 space-y-4">
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/50 border border-stone-200 dark:border-stone-800 flex items-center justify-between">
                <div>
                  <div className="text-xs text-stone-400 uppercase font-semibold">จุดแข็งนำหน้า</div>
                  <div className="text-sm font-bold text-teal-400">
                    {formatHexaflexPillarName(hexaflexRadar.primaryStrength).nameTh}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-stone-400 uppercase font-semibold">พื้นที่การบ่มเพาะ (Growth Edge)</div>
                  <div className="text-sm font-bold text-amber-400">
                    {formatHexaflexPillarName(hexaflexRadar.primaryGrowthEdge).nameTh}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {hexaflexRadar.pillars.map((pillar) => (
                  <div
                    key={pillar.pillar}
                    className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                        {pillar.nameTh}
                      </span>
                      <span className="text-xs font-mono font-bold text-teal-400">
                        {Math.round(pillar.score * 100)}%
                      </span>
                    </div>

                    <div className="w-full bg-stone-100 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-teal-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.round(pillar.score * 100)}%` }}
                      />
                    </div>

                    <p className="text-[11px] text-stone-400 line-clamp-2 leading-relaxed">
                      {pillar.descriptionTh}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 30-SECOND DEFUSION AIRLOCK */}
      {activeTab === 'defusion_airlock' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Metaphor Exercise Selector */}
            <div className="lg:col-span-1 space-y-3">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                เลือกรูปแบบแอร์ล็อคถอยห่างจากความคิด
              </span>

              <div className="space-y-2">
                {exercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExerciseId(ex.id)}
                    className={`w-full p-4 rounded-2xl text-left border transition-all ${
                      selectedExerciseId === ex.id
                        ? 'bg-teal-950/40 border-teal-500 text-white shadow-sm'
                        : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-stone-400'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{ex.icon}</span>
                      <div className="flex-1">
                        <div className="text-sm font-bold">{ex.nameTh}</div>
                        <div className="text-xs text-stone-400 line-clamp-1">{ex.taglineTh}</div>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        +{ex.pranaReward}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Habit Picker */}
              <div className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2">
                <label className="text-xs font-semibold text-stone-400">นิสัยที่กำลังเผชิญแรงต้าน</label>
                <select
                  value={airlockSelectedHabitId}
                  onChange={(e) => setAirlockSelectedHabitId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.icon || '🎯'} {h.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Airlock Workspace */}
            <div className="lg:col-span-2 space-y-6">
              {/* Sticky Thought Input & 3-Stage Reframing */}
              <div className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-4">
                <div>
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                    1. เสียงในหัว / ความคิดที่กำลังฉุดรั้งคุณในตอนนี้
                  </label>
                  <input
                    type="text"
                    value={stickyThoughtInput}
                    onChange={(e) => setStickyThoughtInput(e.target.value)}
                    placeholder="เช่น ฉันเหนื่อยเกินไป ไว้ค่อยทำพรุ่งนี้ดีกว่า..."
                    className="mt-1 w-full p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {/* 3-Stage Cognitive Defusion Box */}
                <div className="space-y-2 bg-stone-50 dark:bg-stone-950 p-4 rounded-xl border border-stone-200 dark:border-stone-800/80">
                  <div className="text-xs font-bold text-teal-400 uppercase">
                    การถอยห่าง 3 ระดับ (Metacognitive Defusion Shift):
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="p-2 rounded-lg bg-red-500/10 text-red-300 border border-red-500/20">
                      <span className="font-bold">ระดับ 0 (หลอมรวม):</span> &quot;{reframedThought.original}&quot;
                    </div>
                    <div className="p-2 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      <span className="font-bold">ระดับ 1 (สังเกตเห็น):</span> {reframedThought.defusedStage1}
                    </div>
                    <div className="p-2 rounded-lg bg-teal-500/10 text-teal-300 border border-teal-500/20">
                      <span className="font-bold">ระดับ 2 (ผืนฟ้าโอบเมฆ):</span> {reframedThought.defusedStage2}
                    </div>
                  </div>
                </div>

                {/* Airlock Interactive Runner */}
                <div className="p-6 rounded-2xl bg-gradient-to-b from-stone-900 to-stone-950 border border-stone-800 text-center space-y-4">
                  <div className="flex items-center justify-between text-xs text-stone-400">
                    <span>{activeExercise.nameTh}</span>
                    <span>{airlockTimeRemaining} วินาที</span>
                  </div>

                  {/* Pulsing Aura Circle */}
                  <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
                    <div
                      className={`absolute inset-0 rounded-full bg-teal-500/20 transition-all duration-1000 ${
                        isAirlockActive ? 'animate-ping scale-110' : ''
                      }`}
                    />
                    <div className="relative z-10 w-28 h-28 rounded-full bg-stone-900 border-2 border-teal-500/50 flex flex-col items-center justify-center">
                      <span className="text-3xl">{activeExercise.icon}</span>
                      <span className="text-xs font-bold text-teal-300 mt-1">
                        {isAirlockActive ? `${airlockTimeRemaining}s` : 'พร้อม'}
                      </span>
                    </div>
                  </div>

                  {/* Guided Script */}
                  <div className="min-h-[60px] flex items-center justify-center">
                    <p className="text-sm font-medium text-stone-200 max-w-lg leading-relaxed">
                      {isAirlockActive
                        ? activeExercise.scriptTh[airlockStepIndex] || activeExercise.taglineTh
                        : activeExercise.taglineTh}
                    </p>
                  </div>

                  {/* Action Button */}
                  {!isAirlockActive && airlockTimeRemaining > 0 && (
                    <button
                      type="button"
                      onClick={handleStartAirlock}
                      className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm shadow-md transition-all"
                    >
                      🚀 เริ่มต้นแอร์ล็อค 30 วินาที
                    </button>
                  )}

                  {isAirlockActive && (
                    <div className="text-xs text-stone-400 animate-pulse">
                      กำลังปรับความดันความคิด... หายใจเข้าลึกๆ และเฝ้ามองความคิดลอยผ่านไป
                    </div>
                  )}

                  {airlockTimeRemaining === 0 && !airlockSuccessMessage && (
                    <div className="space-y-4 pt-2">
                      <div className="p-3 rounded-xl bg-teal-950/60 border border-teal-500/40 text-xs text-teal-300 font-semibold">
                        ✨ สภาวะจิตใจปลอดโปร่งขึ้นแล้ว! ประเมินความพร้อมและยืนยันการกระทำ
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-left">
                        <div>
                          <label className="text-[11px] text-stone-400 font-medium">ความเต็มใจก่อนทำ (1-10)</label>
                          <input
                            type="range"
                            min="1"
                            max="10"
                            value={airlockWillingnessPre}
                            onChange={(e) => setAirlockWillingnessPre(Number(e.target.value))}
                            className="w-full accent-teal-500"
                          />
                          <div className="text-xs font-bold text-stone-300">{airlockWillingnessPre}/10</div>
                        </div>

                        <div>
                          <label className="text-[11px] text-stone-400 font-medium">ความเต็มใจหลังทำ (1-10)</label>
                          <input
                            type="range"
                            min="1"
                            max="10"
                            value={airlockWillingnessPost}
                            onChange={(e) => setAirlockWillingnessPost(Number(e.target.value))}
                            className="w-full accent-teal-500"
                          />
                          <div className="text-xs font-bold text-teal-400">{airlockWillingnessPost}/10</div>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 justify-center text-xs text-stone-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={airlockCommittedCheck}
                          onChange={(e) => setAirlockCommittedCheck(e.target.checked)}
                          className="rounded accent-teal-500"
                        />
                        <span>ฉันเลือกที่จะก้าวไปข้างหน้าเพื่อคุณค่าของฉัน (Committed Action)</span>
                      </label>

                      <button
                        type="button"
                        onClick={handleCompleteAirlock}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md transition-all"
                      >
                        ✅ บันทึกความก้าวหน้า & รับ +{activeExercise.pranaReward} ปราณ
                      </button>
                    </div>
                  )}

                  {airlockSuccessMessage && (
                    <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-300 font-bold">
                      {airlockSuccessMessage}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DISCOMFORT-WILLINGNESS DIAL */}
      {activeTab === 'willingness_dial' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-6">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                🎛️ ปุ่มหมุนขยายพื้นที่ใจ (The Discomfort-Willingness Dial)
              </h3>
              <p className="text-xs text-stone-400 leading-relaxed max-w-2xl">
                ความพยายามจะ &quot;กำจัดความอึดอัด&quot; คือสิ่งที่ทำให้สตรีคพัง (The Struggle Switch)
                ในทางกลับกัน การหมุนปุ่มเพิ่มความยินดีที่จะโอบรับความไม่สบายใจ จะปลดล็อกพลังในการลงมือทำทันที
              </p>
            </div>

            {/* Dial Interactive Panel */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* Dial Control */}
              <div className="md:col-span-2 space-y-5 p-5 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-stone-800 dark:text-stone-200">
                      ระดับความยินดีที่จะเปิดรับความอึดอัด (Willingness Setting: {willingnessDial}/10)
                    </span>
                    <span className="text-xs font-bold text-teal-400">
                      {willingnessDial <= 3
                        ? 'ปิดกั้น/พยายามหนี'
                        : willingnessDial <= 7
                        ? 'เปิดรับพอประมาณ'
                        : 'โอบรับเต็มหัวใจ'}
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={willingnessDial}
                    onChange={(e) => setWillingnessDial(Number(e.target.value))}
                    className="w-full h-3 bg-stone-200 dark:bg-stone-800 rounded-lg appearance-none cursor-pointer accent-teal-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-400">
                      ความแรงของแรงกระตุ้นให้อยากหนี (Avoidance: {avoidanceUrge}/5)
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={avoidanceUrge}
                      onChange={(e) => setAvoidanceUrge(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-400">
                      ความชัดเจนในการถอยห่าง (Defusion Clarity: {defusionClarity}/5)
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={defusionClarity}
                      onChange={(e) => setDefusionClarity(Number(e.target.value))}
                      className="w-full accent-teal-500"
                    />
                  </div>
                </div>
              </div>

              {/* Calculated Somatic Capacity */}
              <div className="p-6 rounded-2xl bg-gradient-to-b from-teal-950/40 to-stone-900 border border-teal-500/30 text-center space-y-2">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                  คะแนนสภาวะความพร้อมใจ (Ψ)
                </span>
                <div className="text-4xl font-black text-teal-400">
                  {Math.round(currentWillingnessScore * 100)}%
                </div>
                <p className="text-xs text-stone-300">
                  {currentWillingnessScore >= 0.75
                    ? 'ภาชนะในใจกว้างใหญ่พอที่จะรองรับความยากลำบาก'
                    : currentWillingnessScore >= 0.45
                    ? 'มีพื้นที่เพียงพอสำหรับก้าวแรก 2 นาที'
                    : 'แนะนำให้ผ่านแอร์ล็อค 30 วิก่อนเริ่ม'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: VALUES COMPASS & COMMITTED ACTION */}
      {activeTab === 'values_compass' && (
        <div className="space-y-6">
          {/* Values Domains Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(
              [
                'vitality_health',
                'mastery_growth',
                'authentic_connection',
                'courage_integrity',
                'inner_tranquility',
              ] as ValueDomain[]
            ).map((domain) => {
              const meta = getValueDomainMetadata(domain);
              const count = commitments.filter((c) => c.valueDomain === domain).length;
              return (
                <div
                  key={domain}
                  className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{meta.icon}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-500">
                      {count} นิสัย
                    </span>
                  </div>
                  <div className="text-xs font-bold text-stone-800 dark:text-stone-200 line-clamp-1">
                    {meta.titleTh}
                  </div>
                  <p className="text-[11px] text-stone-400 line-clamp-2 leading-relaxed">
                    {meta.descriptionTh}
                  </p>
                </div>
              );
            })}
          </div>

          {/* New Commitment Form */}
          <form
            onSubmit={handleSaveCommitment}
            className="p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-4 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">🧭</span>
              <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                ผูกพันธสัญญานิสัยเข้ากับเข็มทิศคุณค่า (Values Commitment Mapping)
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-stone-400">เลือกนิสัย</label>
                <select
                  value={formHabitId}
                  onChange={(e) => setFormHabitId(e.target.value)}
                  className="mt-1 w-full p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.icon || '🎯'} {h.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-400">เลือกมิติคุณค่าหลัก</label>
                <select
                  value={formValueDomain}
                  onChange={(e) => setFormValueDomain(e.target.value as ValueDomain)}
                  className="mt-1 w-full p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  <option value="vitality_health">🌱 พลังชีวิต & สุขภาวะ (Vitality & Health)</option>
                  <option value="mastery_growth">📚 ความเชี่ยวชาญ & การเรียนรู้ (Mastery & Growth)</option>
                  <option value="authentic_connection">🤝 ความผูกพันแท้จริง (Authentic Connection)</option>
                  <option value="courage_integrity">🛡️ ความกล้าหาญ & สัจจะ (Courage & Integrity)</option>
                  <option value="inner_tranquility">🪷 ความสงบภายใน & สติ (Inner Tranquility)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-400">
                เหตุผลเบื้องลึก (Underlying Why Statement — ทำสิ่งนี้เพื่อคุณค่าอะไรในชีวิตคุณ?)
              </label>
              <input
                type="text"
                value={formWhyStatement}
                onChange={(e) => setFormWhyStatement(e.target.value)}
                placeholder="เช่น เพื่อให้ร่างกายมีเรี่ยวแรงอยู่เคียงข้างคนที่รักไปอีกยาวนาน..."
                className="mt-1 w-full p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-md transition-all"
            >
              ➕ ผูกพันธสัญญาคุณค่าใหม่
            </button>
          </form>

          {/* Existing Commitments List */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
              พันธสัญญาคุณค่าที่มีอยู่ ({commitments.length})
            </span>

            {commitments.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-800 text-stone-400 text-sm">
                ยังไม่มีการผูกพันธสัญญาคุณค่า เริ่มสร้างนิสัยแรกของคุณด้านบนได้ทันที
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {commitments.map((c) => {
                  const meta = getValueDomainMetadata(c.valueDomain);
                  const actionProb = calculateCommittedActionProbability(
                    c.vciScore,
                    currentWillingnessScore
                  );

                  return (
                    <div
                      key={c.id}
                      className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-3 shadow-sm relative group"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{meta.icon}</span>
                          <div>
                            <div className="text-sm font-bold text-stone-900 dark:text-white">
                              {c.habitName || 'นิสัย'}
                            </div>
                            <div className="text-xs text-teal-400 font-medium">{meta.titleTh}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteCommitment(c.id)}
                          className="text-stone-400 hover:text-red-400 text-xs p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ✕ ลบ
                        </button>
                      </div>

                      <p className="text-xs text-stone-600 dark:text-stone-300 italic bg-stone-50 dark:bg-stone-950 p-2.5 rounded-xl border border-stone-200 dark:border-stone-800/80">
                        &quot;{c.underlyingWhyStatement}&quot;
                      </p>

                      <div className="flex items-center justify-between pt-1 border-t border-stone-100 dark:border-stone-800 text-[11px]">
                        <span className="text-stone-400">
                          ความสอดคล้องคุณค่า (VCI):{' '}
                          <strong className="text-stone-700 dark:text-stone-200">
                            {Math.round(c.vciScore * 100)}%
                          </strong>
                        </span>
                        <span className="text-stone-400">
                          โอกาสลงมือทำ: <strong className="text-teal-400">{Math.round(actionProb * 100)}%</strong>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ACT DEFUSION LOGS & HISTORY */}
      {activeTab === 'act_journal' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
              บันทึกการก้าวผ่านแอร์ล็อค ({logs.length} รายการ)
            </span>
          </div>

          {logs.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-800 text-stone-400 text-sm">
              ยังไม่มีประวัติการทำแอร์ล็อค
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => {
                const diff = log.willingnessPost - log.willingnessPre;
                return (
                  <div
                    key={log.id}
                    className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-stone-800 dark:text-stone-200">
                          &quot;{log.stickyThoughtContent}&quot;
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400 font-mono text-[10px]">
                          {log.defusionTechnique}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-400">
                        {new Date(log.timestamp).toLocaleString('th-TH')}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-[10px] text-stone-400">ความเต็มใจ</div>
                        <div className="font-bold">
                          {log.willingnessPre} ➔ {log.willingnessPost}{' '}
                          <span className={diff >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                            ({diff >= 0 ? `+${diff}` : diff})
                          </span>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 font-bold border border-amber-500/20">
                        +{log.pranaEarned} ปราณ
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
