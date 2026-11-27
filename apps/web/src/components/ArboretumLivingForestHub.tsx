// apps/web/src/components/ArboretumLivingForestHub.tsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  ARBOREAL_CATALOG,
  type PlantedTreeRecord,
  type ArborealSpecies,
  calculateCircadianWeather,
  calculateLivingCanopyStage,
  computeCanopyHealthScore,
  computeBiodiversityIndex,
  computeArboretumCarbonOffset,
  transmuteWitheredTreeToBiochar,
  issueCarbonOffsetVoucher,
  getPrebuiltGroves,
  type ArboretumGrove,
  type CarbonOffsetVoucher,
  type CircadianWeatherType,
  type LivingCanopyStage,
} from '@habit/core/arboretum';

interface Props {
  onWaterTree?: (treeId: string) => void;
  onAwardPrana?: (amount: number) => void;
  userPrana?: number;
  availableHabits?: Array<{ id: string; name: string }>;
}

const STAGE_LABELS: Record<LivingCanopyStage, { label: string; icon: string; minPct: number }> = {
  seed: { label: 'เมล็ดพันธุ์ในดิน (Seed)', icon: '🌰', minPct: 0 },
  sprout: { label: 'ต้นอ่อนแรกผลิ (Sprout)', icon: '🌱', minPct: 20 },
  sapling: { label: 'กล้าไม้วัยเจริญ (Sapling)', icon: '🌿', minPct: 40 },
  mature: { label: 'ไม้ยืนต้นสมบูรณ์ (Mature)', icon: '🌳', minPct: 70 },
  ancient_tree: { label: 'พฤกษาโบราณ (Ancient)', icon: '🌲', minPct: 90 },
  sacred_blossom: { label: 'บุปผาเรืองแสงศักดิ์สิทธิ์ (Sacred Blossom)', icon: '✨🌸✨', minPct: 100 },
};

const SPECIES_THEMES: Record<string, { leafColor: string; trunkColor: string; auraColor: string }> = {
  oak_wisdom: { leafColor: '#15803d', trunkColor: '#78350f', auraColor: 'rgba(21, 128, 61, 0.2)' },
  sunflower_vitality: { leafColor: '#eab308', trunkColor: '#854d0e', auraColor: 'rgba(234, 179, 8, 0.2)' },
  bamboo_resilience: { leafColor: '#10b981', trunkColor: '#065f46', auraColor: 'rgba(16, 185, 129, 0.2)' },
  sakura_mindfulness: { leafColor: '#f472b6', trunkColor: '#701a75', auraColor: 'rgba(244, 114, 182, 0.25)' },
  pine_fortitude: { leafColor: '#047857', trunkColor: '#581c87', auraColor: 'rgba(4, 120, 87, 0.2)' },
  celestial_sequoia: { leafColor: '#0284c7', trunkColor: '#991b1b', auraColor: 'rgba(2, 132, 199, 0.3)' },
};

export const ArboretumLivingForestHub: React.FC<Props> = ({
  onWaterTree,
  onAwardPrana,
  userPrana = 120,
  availableHabits = [
    { id: 'habit_deep_work', name: '🧠 Deep Work & Coding (45m)' },
    { id: 'habit_meditation', name: '🧘 Mindfulness & Breathwork (20m)' },
    { id: 'habit_reading', name: '📖 Reading Science & Philosophy (30m)' },
    { id: 'habit_cardio', name: '🏃 Cardio & Vitality Workout (30m)' },
  ],
}) => {
  // Groves & Trees state
  const [groves, setGroves] = useState<ArboretumGrove[]>(() => getPrebuiltGroves());
  const [selectedGroveId, setSelectedGroveId] = useState<string>('grove_zen_sanctuary');
  const activeGrove = useMemo(
    () => groves.find((g) => g.id === selectedGroveId) || groves[0],
    [groves, selectedGroveId]
  );

  const [selectedTreeId, setSelectedTreeId] = useState<string>(() => activeGrove.trees[0]?.id || '');
  const selectedTree = useMemo(
    () => activeGrove.trees.find((t) => t.id === selectedTreeId) || activeGrove.trees[0],
    [activeGrove, selectedTreeId]
  );

  // View mode: overhead garden vs macro tree
  const [viewMode, setViewMode] = useState<'overhead' | 'macro'>('macro');

  // Circadian simulation hour override (null = real local time)
  const [circadianOverrideHour, setCircadianOverrideHour] = useState<number | null>(null);
  const currentHour = useMemo(() => {
    if (circadianOverrideHour !== null) return circadianOverrideHour;
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  }, [circadianOverrideHour]);

  const weather = useMemo(() => calculateCircadianWeather(currentHour), [currentHour]);

  // Vouchers & Biochar
  const [biocharCharges, setBiocharCharges] = useState<number>(3);
  const [vouchers, setVouchers] = useState<CarbonOffsetVoucher[]>(() => [
    {
      voucherCode: 'ECO-CEL-A891-B720',
      treeId: 'tree_sequoia_01',
      speciesId: 'celestial_sequoia',
      speciesName: 'Celestial Sequoia of Eternity',
      kgCo2Offset: 50.0,
      partnerName: 'Trees for the Future & Global Canopy Alliance',
      verifiedStatus: 'issued',
      issuedAt: '2026-11-27T18:00:00Z',
      verificationHash: 'carb_a891f043b7201944',
    },
  ]);

  // Modals
  const [isNurseryOpen, setIsNurseryOpen] = useState<boolean>(false);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState<boolean>(false);
  const [plantSpeciesId, setPlantSpeciesId] = useState<string>('sakura_mindfulness');
  const [plantHabitId, setPlantHabitId] = useState<string>(availableHabits[0]?.id || 'habit_focus');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Metrics
  const canopyHealth = useMemo(
    () => computeCanopyHealthScore(activeGrove.trees),
    [activeGrove.trees]
  );
  const biodiversity = useMemo(
    () => computeBiodiversityIndex(activeGrove.trees),
    [activeGrove.trees]
  );
  const carbonMetrics = useMemo(
    () => computeArboretumCarbonOffset(activeGrove.trees, 5200, 2500),
    [activeGrove.trees]
  );

  // Growth Stage calculation of selected tree
  const progressRatio = selectedTree
    ? Math.min(1.0, selectedTree.elapsedMinutes / Math.max(1, selectedTree.targetMinutes))
    : 1.0;
  const currentCanopyStage = calculateLivingCanopyStage(progressRatio);

  // Water Tree Action
  const handleWaterTree = (treeId: string) => {
    if (userPrana < 10) {
      showToast('⚠️ พลัง Prana ไม่เพียงพอ (ต้องการอย่างน้อย 10 Prana)');
      return;
    }

    setGroves((prevGroves) =>
      prevGroves.map((g) => {
        if (g.id !== selectedGroveId) return g;
        return {
          ...g,
          trees: g.trees.map((t) => {
            if (t.id !== treeId) return t;
            const newElapsed = Math.min(t.targetMinutes, t.elapsedMinutes + 5);
            const isNowMature = newElapsed >= t.targetMinutes;
            return {
              ...t,
              elapsedMinutes: newElapsed,
              isMature: isNowMature,
              stage: isNowMature ? 'mature' : t.stage,
              seedsEarned: t.seedsEarned + 4,
            };
          }),
        };
      })
    );

    if (onWaterTree) onWaterTree(treeId);
    if (onAwardPrana) onAwardPrana(-10);
    showToast(`💧 รดน้ำต้นไม้ด้วย Focus Prana! ความคืบหน้า +5 นาที (+${Math.round(weather.growthModifier * 100 - 100)}% สภาพอากาศช่วยเร่ง)`);
  };

  // Restorative Biochar Transmute Action (Zero-Shame)
  const handleCompostTree = (treeId: string) => {
    const targetTree = activeGrove.trees.find((t) => t.id === treeId);
    if (!targetTree) return;

    try {
      const biochar = transmuteWitheredTreeToBiochar(targetTree);
      setBiocharCharges((prev) => prev + biochar.chargesAwarded);
      setGroves((prevGroves) =>
        prevGroves.map((g) => {
          if (g.id !== selectedGroveId) return g;
          return {
            ...g,
            trees: g.trees.map((t) =>
              t.id === treeId ? { ...t, isComposted: true, stage: 'composted' as const } : t
            ),
          };
        })
      );
      showToast(`🌿 ${biochar.message} ขจัดความอับอาย 100%! รับ ${biochar.chargesAwarded} Biochar Charge`);
    } catch (err: any) {
      showToast(`⚠️ ${err.message || 'ไม่สามารถย่อยสลายได้'}`);
    }
  };

  // Issue Carbon Voucher
  const handleClaimVoucher = (tree: PlantedTreeRecord) => {
    const existing = vouchers.find((v) => v.treeId === tree.id);
    if (existing) {
      showToast('📜 ต้นไม้นี้มีใบรับรอง Carbon Offset Voucher อยู่แล้ว');
      setIsVoucherModalOpen(true);
      return;
    }

    const newVoucher = issueCarbonOffsetVoucher(tree);
    setVouchers((prev) => [newVoucher, ...prev]);
    setIsVoucherModalOpen(true);
    showToast(`🌍 ยินดีด้วย! ออกใบรับรองคาร์บอน ${newVoucher.voucherCode} (${newVoucher.kgCo2Offset} kg CO2) สำเร็จ`);
  };

  // Plant Seed
  const handlePlantNewSeed = () => {
    const species = ARBOREAL_CATALOG[plantSpeciesId] || ARBOREAL_CATALOG.oak_wisdom;
    const newTree: PlantedTreeRecord = {
      id: `tree_${Date.now()}`,
      userId: 'default_user',
      habitId: plantHabitId,
      speciesId: species.id,
      tier: species.tier,
      targetMinutes: species.minMinutes || 25,
      elapsedMinutes: 0,
      stage: 'sprout',
      isMature: false,
      isWithered: false,
      isComposted: false,
      seedsEarned: 5,
      plantedAt: new Date().toISOString(),
    };

    setGroves((prevGroves) =>
      prevGroves.map((g) => {
        if (g.id !== selectedGroveId) return g;
        return {
          ...g,
          trees: [newTree, ...g.trees],
        };
      })
    );

    setSelectedTreeId(newTree.id);
    setIsNurseryOpen(false);
    showToast(`🌱 เพาะเมล็ดพันธุ์ ${species.name} ใน ${activeGrove.thaiName} สำเร็จ!`);
  };

  const speciesInfo = selectedTree ? ARBOREAL_CATALOG[selectedTree.speciesId] || ARBOREAL_CATALOG.oak_wisdom : ARBOREAL_CATALOG.oak_wisdom;
  const theme = SPECIES_THEMES[speciesInfo.id] || SPECIES_THEMES.oak_wisdom;

  return (
    <section
      className="card arboretum-living-forest-hub"
      aria-label="Biophilic Habit Arboretum"
      style={{
        borderRadius: '24px',
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        overflow: 'hidden',
        boxShadow: '0 8px 30px rgba(0,0,0,0.06)',
        marginBottom: '2rem',
      }}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: '#064e3b',
            color: '#ecfdf5',
            padding: '12px 20px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            zIndex: 9999,
            fontWeight: 600,
            animation: 'fadeIn 0.25s ease-out',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Header & Biophilic Circadian Atmosphere Banner */}
      <div
        style={{
          background: weather.skyGradient,
          padding: '1.75rem',
          color: weather.weather === 'deep_canopy_night' || weather.weather === 'twilight_aurora' ? '#f8fafc' : '#0f172a',
          transition: 'background 0.8s ease-in-out',
          borderBottom: '1px solid rgba(0,0,0,0.08)',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '1.75rem' }}>🌲</span>
              <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Biophilic Habit Arboretum & Living Canopy
              </h2>
              <span
                style={{
                  background: 'rgba(255,255,255,0.25)',
                  backdropFilter: 'blur(8px)',
                  padding: '3px 10px',
                  borderRadius: '20px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  border: '1px solid rgba(255,255,255,0.4)',
                }}
              >
                Sprint 53 Engine
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.92rem', opacity: 0.9, maxWidth: '640px' }}>
              เปลี่ยนความต่อเนื่องของนิสัยเป็นป่าพฤกษศาสตร์มีชีวิต สภาพอากาศ Circadian Sync และสิทธิประโยชน์ชดเชยคาร์บอนจริงในโลก (Zero-Guilt Restorative Care)
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.25)',
                backdropFilter: 'blur(10px)',
                padding: '8px 14px',
                borderRadius: '16px',
                textAlign: 'center',
                border: '1px solid rgba(255,255,255,0.3)',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>Focus Prana</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>✨ {userPrana}</div>
            </div>
            <div
              style={{
                background: 'rgba(255,255,255,0.25)',
                backdropFilter: 'blur(10px)',
                padding: '8px 14px',
                borderRadius: '16px',
                textAlign: 'center',
                border: '1px solid rgba(255,255,255,0.3)',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>Biochar Charges</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>🌿 {biocharCharges}</div>
            </div>
            <button
              type="button"
              onClick={() => setIsNurseryOpen(true)}
              style={{
                background: '#059669',
                color: '#ffffff',
                border: 'none',
                borderRadius: '16px',
                padding: '10px 18px',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.35)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              🌱 เพาะเมล็ดพันธุ์ใหม่
            </button>
          </div>
        </div>

        {/* Circadian Weather & Solar Dial Ribbon */}
        <div
          style={{
            marginTop: '1.25rem',
            background: 'rgba(0,0,0,0.12)',
            backdropFilter: 'blur(12px)',
            borderRadius: '16px',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.8rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.3rem' }}>
              {weather.weather === 'dawn_mist'
                ? '🌫️'
                : weather.weather === 'zenith_sun'
                ? '☀️'
                : weather.weather === 'golden_hour'
                ? '🌅'
                : weather.weather === 'twilight_aurora'
                ? '🌌'
                : '🌙'}
            </span>
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 800 }}>
                {weather.thaiLabel} ({weather.label}) • แดด {Math.round(weather.solarAngleDeg)}°
              </div>
              <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>{weather.description}</div>
            </div>
          </div>

          {/* Time Dial Slider / Simulation */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>
              {circadianOverrideHour === null
                ? `🕒 เวลาจริง (${Math.floor(currentHour)}:${Math.floor((currentHour % 1) * 60).toString().padStart(2, '0')})`
                : `🕹️ จำลอง (${Math.floor(currentHour)}:00 น.)`}
            </span>
            <input
              type="range"
              min="0"
              max="23"
              step="1"
              value={circadianOverrideHour ?? Math.floor(currentHour)}
              onChange={(e) => setCircadianOverrideHour(Number(e.target.value))}
              style={{ width: '110px', cursor: 'pointer', accentColor: '#10b981' }}
              title="เลื่อนปรับเวลาจำลองเพื่อชมบรรยากาศ Circadian Weather"
            />
            {circadianOverrideHour !== null && (
              <button
                type="button"
                onClick={() => setCircadianOverrideHour(null)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.4)',
                  color: 'inherit',
                  borderRadius: '10px',
                  padding: '2px 8px',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                }}
              >
                รีเซ็ต
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grove Selection & View Toggles */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0.85rem 1.5rem',
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
          flexWrap: 'wrap',
          gap: '0.8rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflowX: 'auto' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>เลือกป่าอาร์บอเรตัม:</span>
          {groves.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelectedGroveId(g.id);
                setSelectedTreeId(g.trees[0]?.id || '');
              }}
              style={{
                background: selectedGroveId === g.id ? '#10b981' : '#ffffff',
                color: selectedGroveId === g.id ? '#ffffff' : '#334155',
                border: '1px solid #cbd5e1',
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {g.thaiName}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => setViewMode('macro')}
            style={{
              background: viewMode === 'macro' ? '#0f172a' : '#e2e8f0',
              color: viewMode === 'macro' ? '#ffffff' : '#475569',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '12px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            🔬 Macro Tree Focus
          </button>
          <button
            type="button"
            onClick={() => setViewMode('overhead')}
            style={{
              background: viewMode === 'overhead' ? '#0f172a' : '#e2e8f0',
              color: viewMode === 'overhead' ? '#ffffff' : '#475569',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '12px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            🗺️ Grove Overhead
          </button>
          <button
            type="button"
            onClick={() => setIsVoucherModalOpen(true)}
            style={{
              background: '#3b82f6',
              color: '#ffffff',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '12px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            📜 ใบรับรอง ({vouchers.length})
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ padding: '1.5rem' }}>
        {viewMode === 'macro' && selectedTree ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '1.5rem', alignItems: 'center' }}>
            {/* Left: Interactive SVG Animated Tree Canvas */}
            <div
              style={{
                background: 'radial-gradient(circle, #f0fdf4 0%, #dcfce7 60%, #bbf7d0 100%)',
                borderRadius: '20px',
                padding: '2rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                border: '1px solid #86efac',
                minHeight: '380px',
              }}
            >
              {/* Stage Badge & Water Button Overlays */}
              <div
                style={{
                  position: 'absolute',
                  top: '14px',
                  left: '16px',
                  background: 'rgba(255,255,255,0.85)',
                  padding: '4px 12px',
                  borderRadius: '16px',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  color: '#166534',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                }}
              >
                {STAGE_LABELS[currentCanopyStage].icon} {STAGE_LABELS[currentCanopyStage].label}
              </div>

              <div
                style={{
                  position: 'absolute',
                  top: '14px',
                  right: '16px',
                  background: 'rgba(255,255,255,0.85)',
                  padding: '4px 12px',
                  borderRadius: '16px',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  color: '#0369a1',
                }}
              >
                ความสมบูรณ์ {Math.round(progressRatio * 100)}%
              </div>

              {/* Dynamic Animated Living Tree SVG */}
              <svg width="280" height="260" viewBox="0 0 280 260" style={{ overflow: 'visible' }}>
                <defs>
                  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="8" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <linearGradient id="trunkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#451a03" />
                    <stop offset="50%" stopColor={theme.trunkColor} />
                    <stop offset="100%" stopColor="#290e03" />
                  </linearGradient>
                  <radialGradient id="foliageGrad" cx="50%" cy="40%" r="55%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3" />
                    <stop offset="40%" stopColor={theme.leafColor} />
                    <stop offset="100%" stopColor="#064e3b" />
                  </radialGradient>
                </defs>

                {/* Ground Mound / Fertile Biochar Soil */}
                <ellipse cx="140" cy="235" rx="100" ry="20" fill="#78350f" opacity="0.4" />
                <ellipse cx="140" cy="232" rx="75" ry="14" fill="#3f1d0b" />
                {biocharCharges > 0 && (
                  <ellipse cx="140" cy="232" rx="60" ry="10" fill="#047857" opacity="0.3" filter="url(#glow)" />
                )}

                {/* Tree Trunk & Roots */}
                {currentCanopyStage === 'seed' ? (
                  <g>
                    <ellipse cx="140" cy="225" rx="12" ry="8" fill="#92400e" />
                    <circle cx="140" cy="223" r="5" fill="#fde047" opacity="0.8" />
                  </g>
                ) : (
                  <g>
                    {/* Roots */}
                    <path
                      d="M 125 230 Q 110 240 90 245 M 155 230 Q 170 240 190 245"
                      stroke="#451a03"
                      strokeWidth="6"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Trunk */}
                    <path
                      d="M 128 232 L 134 140 Q 140 135 146 140 L 152 232 Z"
                      fill="url(#trunkGrad)"
                    />
                    {/* Secondary Branches */}
                    <path
                      d="M 136 160 Q 115 140 100 130 M 144 150 Q 165 130 180 120"
                      stroke={theme.trunkColor}
                      strokeWidth="5"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </g>
                )}

                {/* Animated Foliage Canopy (Scales with stage) */}
                {currentCanopyStage !== 'seed' && (
                  <g style={{ transformOrigin: '140px 140px', animation: 'windSway 4s ease-in-out infinite' }}>
                    {/* Primary Canopy Spheres */}
                    <circle
                      cx="140"
                      cy={currentCanopyStage === 'sprout' ? 190 : 110}
                      r={currentCanopyStage === 'sprout' ? 24 : currentCanopyStage === 'sapling' ? 45 : 65}
                      fill="url(#foliageGrad)"
                      filter="url(#glow)"
                    />
                    {currentCanopyStage !== 'sprout' && (
                      <>
                        <circle cx="105" cy="115" r="42" fill="url(#foliageGrad)" opacity="0.9" />
                        <circle cx="175" cy="115" r="42" fill="url(#foliageGrad)" opacity="0.9" />
                        <circle cx="140" cy="80" r="40" fill="url(#foliageGrad)" opacity="0.95" />
                      </>
                    )}

                    {/* Sacred Blossom Sparkles & Petals */}
                    {(currentCanopyStage === 'sacred_blossom' || currentCanopyStage === 'ancient_tree') && (
                      <g>
                        <circle cx="120" cy="90" r="5" fill="#fdf4ff" filter="url(#glow)" />
                        <circle cx="160" cy="85" r="6" fill="#fef08a" filter="url(#glow)" />
                        <circle cx="140" cy="65" r="7" fill="#ffffff" filter="url(#glow)" />
                        <circle cx="95" cy="110" r="4" fill="#f472b6" />
                        <circle cx="185" cy="105" r="5" fill="#f472b6" />
                      </g>
                    )}
                  </g>
                )}
              </svg>

              <style>{`
                @keyframes windSway {
                  0%, 100% { transform: rotate(0deg); }
                  50% { transform: rotate(2deg) skewX(1deg); }
                }
              `}</style>

              {/* Action Buttons Row */}
              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem', width: '100%', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => handleWaterTree(selectedTree.id)}
                  style={{
                    background: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '14px',
                    padding: '8px 18px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)',
                  }}
                >
                  💧 รดน้ำด้วย Prana (-10 Prana)
                </button>

                {selectedTree.isWithered && !selectedTree.isComposted && (
                  <button
                    type="button"
                    onClick={() => handleCompostTree(selectedTree.id)}
                    style={{
                      background: '#15803d',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '14px',
                      padding: '8px 18px',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      boxShadow: '0 4px 12px rgba(21, 128, 61, 0.3)',
                    }}
                  >
                    🌿 ย่อยสลายเป็นปุ๋ย (Compost)
                  </button>
                )}

                {selectedTree.isMature && (
                  <button
                    type="button"
                    onClick={() => handleClaimVoucher(selectedTree)}
                    style={{
                      background: '#7c3aed',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '14px',
                      padding: '8px 18px',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)',
                    }}
                  >
                    📜 รับ Carbon Voucher
                  </button>
                )}
              </div>
            </div>

            {/* Right: Species Profile, Lore & Psychometrics */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div
                style={{
                  padding: '1.25rem',
                  background: '#f8fafc',
                  borderRadius: '18px',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                    {speciesInfo.name}
                  </h3>
                  <span
                    style={{
                      background: '#e0f2fe',
                      color: '#0369a1',
                      padding: '2px 10px',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {speciesInfo.tier} tier
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', fontStyle: 'italic', color: '#64748b', marginTop: '2px' }}>
                  {speciesInfo.latinName}
                </div>
                <p style={{ margin: '0.6rem 0', fontSize: '0.85rem', color: '#475569', lineHeight: 1.5 }}>
                  {speciesInfo.aestheticDescription}
                </p>

                {/* Progress Meter Bar */}
                <div style={{ marginTop: '0.8rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>
                    <span>เวลาโฟกัสสะสม: {selectedTree.elapsedMinutes} / {selectedTree.targetMinutes} นาที</span>
                    <span>{Math.round(progressRatio * 100)}%</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.round(progressRatio * 100)}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #10b981 0%, #059669 100%)',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Eco & Biodiversity Benefit Card */}
              <div
                style={{
                  padding: '1.25rem',
                  background: '#ecfdf5',
                  borderRadius: '18px',
                  border: '1px solid #a7f3d0',
                }}
              >
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#065f46', textTransform: 'uppercase' }}>
                  🌍 ผลกระทบเชิงบวกต่อสิ่งแวดล้อม (Tangible Ecological Impact)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.6rem' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#047857' }}>ดูดซับคาร์บอนต่อปี</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#064e3b' }}>
                      🌱 {speciesInfo.carbonSequestrationKgPerYear} kg CO₂/ปี
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#047857' }}>เมล็ดสะสมในคลัง</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#064e3b' }}>
                      🌰 {selectedTree.seedsEarned} เมล็ด
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: '0.76rem', color: '#047857', marginTop: '0.5rem', lineHeight: 1.4 }}>
                  เมื่อต้นไม้เจริญสู่ระดับ Sacred Blossom ระบบจะเปิดให้รับ Carbon Voucher เพื่อมอบทุนสนับสนุนมูลนิธิปลูกป่าจริง
                </div>
              </div>

              {/* Tree Selector Pills */}
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>
                  ต้นไม้ในแปลง {activeGrove.thaiName}:
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {activeGrove.trees.map((t) => {
                    const sp = ARBOREAL_CATALOG[t.speciesId] || ARBOREAL_CATALOG.oak_wisdom;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTreeId(t.id)}
                        style={{
                          background: selectedTreeId === t.id ? '#0f172a' : '#f1f5f9',
                          color: selectedTreeId === t.id ? '#ffffff' : '#334155',
                          border: '1px solid #cbd5e1',
                          padding: '5px 12px',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {sp.name.split(' ')[0]} ({t.elapsedMinutes}m)
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Overhead Grove Spatial View */
          <div>
            {/* Top Grove Summary Dashboard */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>CANOPY HEALTH SCORE</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>
                  {canopyHealth} / 100
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>สุขภาพร่มไม้และรากไมโครไรซา</div>
              </div>
              <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>SHANNON BIODIVERSITY (H')</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>
                  {biodiversity.shannonIndex.toFixed(2)} ({biodiversity.diversityRating})
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>ความหลากหลายทางชีวภาพ {biodiversity.speciesCount} สายพันธุ์</div>
              </div>
              <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>TOTAL CO₂ SEQUESTERED</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#7c3aed', marginTop: '4px' }}>
                  {carbonMetrics.annualCo2Kg.toFixed(1)} kg / ปี
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>เทียบเท่าขับรถยนต์ {Math.round(carbonMetrics.equivalentKmCarOffset)} กม.</div>
              </div>
            </div>

            {/* Spatial Matrix Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: '1rem',
              }}
            >
              {activeGrove.trees.map((tree) => {
                const sp = ARBOREAL_CATALOG[tree.speciesId] || ARBOREAL_CATALOG.oak_wisdom;
                const progress = Math.min(1.0, tree.elapsedMinutes / Math.max(1, tree.targetMinutes));
                const stage = calculateLivingCanopyStage(progress);
                return (
                  <div
                    key={tree.id}
                    onClick={() => {
                      setSelectedTreeId(tree.id);
                      setViewMode('macro');
                    }}
                    style={{
                      background: '#ffffff',
                      border: '2px solid #e2e8f0',
                      borderRadius: '16px',
                      padding: '1.2rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      position: 'relative',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#10b981')}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
                  >
                    <div style={{ fontSize: '2rem', textAlign: 'center', marginBottom: '0.5rem' }}>
                      {STAGE_LABELS[stage].icon}
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, textAlign: 'center', color: '#0f172a' }}>
                      {sp.name}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', textAlign: 'center', marginBottom: '0.6rem' }}>
                      {sp.latinName}
                    </div>
                    <div style={{ width: '100%', height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.round(progress * 100)}%`,
                          height: '100%',
                          background: '#10b981',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b', marginTop: '6px' }}>
                      <span>{tree.elapsedMinutes}m / {tree.targetMinutes}m</span>
                      <span>{Math.round(progress * 100)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Seed Nursery Modal */}
      {isNurseryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '24px',
              padding: '1.75rem',
              maxWidth: '520px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                🌱 โรงเพาะชำเมล็ดพันธุ์พฤกษา (Arboreal Nursery)
              </h3>
              <button
                type="button"
                onClick={() => setIsNurseryOpen(false)}
                style={{ background: 'transparent', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.2rem' }}>
              เลือกสายพันธุ์ไม้ธรรมชาติและผูกเข้ากับเป้าหมายนิสัยเพื่อเริ่มปลูกในสวนอาร์บอเรตัมของคุณ
            </p>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                1. เลือกสายพันธุ์พฤกษา (Species Taxonomy):
              </label>
              <select
                value={plantSpeciesId}
                onChange={(e) => setPlantSpeciesId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                }}
              >
                {Object.values(ARBOREAL_CATALOG).map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} ({sp.tier.toUpperCase()}) — {sp.carbonSequestrationKgPerYear} kg CO₂/ปี
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                2. ผูกเข้ากับนิสัยเป้าหมาย (Habit Commitment):
              </label>
              <select
                value={plantHabitId}
                onChange={(e) => setPlantHabitId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                }}
              >
                {availableHabits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setIsNurseryOpen(false)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handlePlantNewSeed}
                style={{
                  padding: '10px 20px',
                  borderRadius: '12px',
                  border: 'none',
                  background: '#059669',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)',
                }}
              >
                🌱 ปลูกลงดินทันที
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Carbon Offset Certificate Vouchers Modal */}
      {isVoucherModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '24px',
              padding: '1.75rem',
              maxWidth: '560px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                📜 ใบรับรอง Carbon Offset Vouchers ({vouchers.length})
              </h3>
              <button
                type="button"
                onClick={() => setIsVoucherModalOpen(false)}
                style={{ background: 'transparent', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ maxHeight: '360px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {vouchers.map((v) => (
                <div
                  key={v.voucherCode}
                  style={{
                    border: '2px dashed #93c5fd',
                    background: '#eff6ff',
                    borderRadius: '16px',
                    padding: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1e40af' }}>
                      {v.voucherCode}
                    </span>
                    <span
                      style={{
                        background: '#dbeafe',
                        color: '#1d4ed8',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                      }}
                    >
                      {v.verifiedStatus}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', marginTop: '4px' }}>
                    {v.speciesName}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>
                    พันธมิตร: {v.partnerName}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '0.75rem', color: '#1e3a8a' }}>
                    <span>🌍 ชดเชย CO₂: <strong>{v.kgCo2Offset} kg</strong></span>
                    <span>🔒 Proof: <code>{v.verificationHash.substring(0, 16)}...</code></span>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '1.2rem', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setIsVoucherModalOpen(false)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
