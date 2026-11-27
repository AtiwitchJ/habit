// apps/web/src/components/DuoAccountabilityHub.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  type DuoPact,
  type DuoPartnerProfile,
  type EmpathyVibe,
  type EmpathyVibeType,
  calculateResonanceMultiplier,
  createPendingDuoPact,
  acceptDuoPact,
  evaluatePactDailyStatus,
  executeMutualRescue,
  evaluateGhostingState,
  transitionToHeroicSolo,
  createEmpathyVibe,
  getPresetEmpathyVibes,
  generatePactInviteCode,
} from '@habit/core/duoAccountability';

const STORAGE_KEY_DUO_PACT = 'habit_duo_pact_v1';
const STORAGE_KEY_DUO_VIBES = 'habit_duo_vibes_v1';

interface Props {
  currentUserId?: string;
  currentUserName?: string;
  onAwardPrana?: (amount: number) => void;
}

export const DuoAccountabilityHub: React.FC<Props> = ({
  currentUserId = 'user_me_01',
  currentUserName = 'You',
  onAwardPrana,
}) => {
  const [pact, setPact] = useState<DuoPact>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DUO_PACT);
      if (raw) return JSON.parse(raw);
    } catch {}

    // Default demo pact paired with a supportive friend
    const me: DuoPartnerProfile = {
      id: currentUserId,
      name: currentUserName,
      avatarIcon: '🦊',
      animaName: 'Ignis (Level 4)',
      habitTitle: 'Deep Work 45m',
      currentSoloStreak: 14,
      lastActiveDate: new Date().toISOString().split('T')[0],
    };

    const buddy: DuoPartnerProfile = {
      id: 'partner_sam_02',
      name: 'Sammy',
      avatarIcon: '🐼',
      animaName: 'Bramble (Level 3)',
      habitTitle: 'Morning Yoga 15m',
      currentSoloStreak: 9,
      lastActiveDate: new Date().toISOString().split('T')[0],
    };

    const initial = createPendingDuoPact(me, 'complementary_anchor', new Date().toISOString().split('T')[0]);
    const active = acceptDuoPact(initial, buddy);
    active.jointStreak = 8;
    active.bestJointStreak = 12;
    active.resonanceMultiplier = calculateResonanceMultiplier(8);
    active.rescueTokensBank = 2;
    return active;
  });

  const [vibes, setVibes] = useState<EmpathyVibe[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DUO_VIBES);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [
      {
        id: 'vibe_init_1',
        pactId: 'demo_pact',
        senderId: 'partner_sam_02',
        vibeType: 'warm_hug',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        pranaBonus: 5,
        messageTag: 'Keep breathing, you got this!',
      },
    ];
  });

  const [activeTab, setActiveTab] = useState<'hub' | 'invite' | 'history'>('hub');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_DUO_PACT, JSON.stringify(pact));
  }, [pact]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_DUO_VIBES, JSON.stringify(vibes));
  }, [vibes]);

  const presetVibes = useMemo(() => getPresetEmpathyVibes(), []);

  const handleSendVibe = (type: EmpathyVibeType) => {
    try {
      const newVibe = createEmpathyVibe(pact.id, currentUserId, type, vibes);
      setVibes((prev) => [newVibe, ...prev]);

      if (newVibe.pranaBonus > 0 && onAwardPrana) {
        onAwardPrana(newVibe.pranaBonus);
      }

      setFeedbackNotice(`✨ Sent ${type.replace('_', ' ')}! +${newVibe.pranaBonus} Prana generated for your sanctuary.`);
      setTimeout(() => setFeedbackNotice(null), 3500);
    } catch (err: any) {
      setFeedbackNotice(`⚠️ ${err.message}`);
      setTimeout(() => setFeedbackNotice(null), 4000);
    }
  };

  const handleGuardianRescue = () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { updatedPact, rescueRecord } = executeMutualRescue(pact, currentUserId, today);
      setPact(updatedPact);

      // Create an automatic gratitude vibe
      const rescueVibe: EmpathyVibe = {
        id: `vibe_rescue_${Date.now()}`,
        pactId: pact.id,
        senderId: currentUserId,
        vibeType: 'shield_gift',
        timestamp: new Date().toISOString(),
        pranaBonus: 15,
        messageTag: `Guardian Angel Rescue deployed for ${today}! Joint streak protected.`,
      };
      setVibes((prev) => [rescueVibe, ...prev]);

      if (onAwardPrana) onAwardPrana(15);
      setFeedbackNotice('🛡️ Guardian Angel Rescue executed! Partner streak safely preserved.');
      setTimeout(() => setFeedbackNotice(null), 4000);
    } catch (err: any) {
      setFeedbackNotice(`⚠️ ${err.message}`);
      setTimeout(() => setFeedbackNotice(null), 3500);
    }
  };

  const handleHeroicSolo = () => {
    const today = new Date().toISOString().split('T')[0];
    const soloPact = transitionToHeroicSolo(pact, currentUserId, today);
    setPact(soloPact);
    setFeedbackNotice('🏆 Transitioned to Heroic Solo! Historical streak preserved in your hall of fame.');
    setTimeout(() => setFeedbackNotice(null), 4000);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(pact.pactCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6 font-['Nunito',sans-serif]">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-15 text-9xl select-none">
          🤝
        </div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase">
              <span>🌟 Sprint 49 Symbiotic Engine</span>
              <span>•</span>
              <span>ASTD 95% Social Ratio</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-['Fredoka',sans-serif] mt-2">
              Duo Accountability & Symbiotic Pacts
            </h1>
            <p className="text-white/90 text-sm mt-1 max-w-lg">
              Partner with a trusted friend. Share resonance XP multipliers, send non-toxic empathy vibes, and rescue each other's streaks with zero shame.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3">
            <div className="text-center">
              <div className="text-2xl font-black">{pact.jointStreak}🔥</div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-amber-200">Joint Streak</div>
            </div>
            <div className="h-8 w-px bg-white/30" />
            <div className="text-center">
              <div className="text-2xl font-black">{pact.resonanceMultiplier.toFixed(2)}x</div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-rose-200">Resonance Boost</div>
            </div>
            <div className="h-8 w-px bg-white/30" />
            <div className="text-center">
              <div className="text-2xl font-black">{pact.rescueTokensBank}🛡️</div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-emerald-200">Rescue Bank</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-2">
        <button
          onClick={() => setActiveTab('hub')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'hub'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          🤝 Symbiosis Hub
        </button>
        <button
          onClick={() => setActiveTab('invite')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'invite'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          💌 Invite Partner
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'history'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          📜 Empathy Feed ({vibes.length})
        </button>
      </div>

      {feedbackNotice && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/50 rounded-2xl text-amber-900 dark:text-amber-200 text-sm flex items-center justify-between animate-fade-in">
          <span>{feedbackNotice}</span>
          <button onClick={() => setFeedbackNotice(null)} className="text-xs opacity-60 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Main Tab: Hub */}
      {activeTab === 'hub' && (
        <div className="space-y-6">
          {/* Dual Bond Card */}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-sm">
            <div className="text-xs font-bold tracking-wider text-stone-500 uppercase mb-4">
              Active Symbiosis Bond • Topology: {pact.topology.replace('_', ' ')}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative">
              {/* User A (You) */}
              <div className="p-4 rounded-2xl bg-orange-50/60 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/40 flex items-center gap-4">
                <div className="text-4xl">{pact.partnerA.avatarIcon}</div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-stone-900 dark:text-stone-100">{pact.partnerA.name}</span>
                    <span className="text-[10px] font-bold bg-orange-200 dark:bg-orange-900/50 text-orange-800 dark:text-orange-300 px-2 py-0.5 rounded-full">
                      You
                    </span>
                  </div>
                  <div className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    Habit: <span className="font-bold text-stone-800 dark:text-stone-200">{pact.partnerA.habitTitle}</span>
                  </div>
                  <div className="text-[11px] text-stone-500 mt-1">
                    Solo: {pact.partnerA.currentSoloStreak} days • Pet: {pact.partnerA.animaName}
                  </div>
                </div>
              </div>

              {/* User B (Partner) */}
              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 flex items-center gap-4">
                <div className="text-4xl">{pact.partnerB?.avatarIcon || '❓'}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-stone-900 dark:text-stone-100">{pact.partnerB?.name || 'Awaiting Partner'}</span>
                      <span className="text-[10px] font-bold bg-amber-200 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full">
                        Partner
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    Habit: <span className="font-bold text-stone-800 dark:text-stone-200">{pact.partnerB?.habitTitle || 'Not selected'}</span>
                  </div>
                  <div className="text-[11px] text-stone-500 mt-1">
                    Solo: {pact.partnerB?.currentSoloStreak || 0} days • Pet: {pact.partnerB?.animaName || 'Familiar'}
                  </div>
                </div>
              </div>
            </div>

            {/* Rescue / Ghosting Action Bar */}
            <div className="mt-6 pt-4 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Pact Status: <strong className="text-stone-900 dark:text-stone-100 uppercase">{pact.status}</strong></span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleGuardianRescue}
                  disabled={pact.rescueTokensBank <= 0}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    pact.rescueTokensBank > 0
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
                      : 'bg-stone-200 dark:bg-stone-800 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <span>🛡️ Guardian Angel Rescue</span>
                  <span className="bg-white/20 px-1.5 py-0.5 rounded-md text-[10px]">{pact.rescueTokensBank} Left</span>
                </button>

                <button
                  onClick={handleHeroicSolo}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition-all"
                  title="If partner abandoned, safely convert into solo legacy with streak intact"
                >
                  🏆 Heroic Solo
                </button>
              </div>
            </div>
          </div>

          {/* Non-Toxic Haptic Empathy Dock ("Good Vibes") */}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black font-['Fredoka',sans-serif] text-stone-900 dark:text-stone-100">
                  Send Asynchronous Good Vibes 💖
                </h3>
                <p className="text-xs text-stone-500">
                  Zero text spam. Frictionless micro-signals to lift morale without obligation or anxiety (Finch benchmark).
                </p>
              </div>
              <span className="text-xs font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30 px-3 py-1 rounded-full border border-orange-200 dark:border-orange-800">
                Non-Toxic Empathy Protocol
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {presetVibes.map((item) => (
                <button
                  key={item.type}
                  onClick={() => handleSendVibe(item.type)}
                  className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-orange-400 dark:hover:border-orange-500 hover:bg-orange-50/50 dark:hover:bg-orange-950/20 text-left transition-all group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl group-hover:scale-125 transition-transform">{item.icon}</span>
                    <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-100/70 dark:bg-amber-900/40 px-1.5 py-0.5 rounded-md">
                      +{item.pranaBonus} Prana
                    </span>
                  </div>
                  <div className="mt-2">
                    <div className="text-sm font-bold text-stone-900 dark:text-stone-100">{item.label}</div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400 line-clamp-2 mt-0.5">
                      {item.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Invite */}
      {activeTab === 'invite' && (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-sm space-y-6">
          <div>
            <h3 className="text-xl font-black font-['Fredoka',sans-serif] text-stone-900 dark:text-stone-100">
              Invite an Accountability Partner
            </h3>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              Share your safe pact code. Once your partner inputs it, your mutual streak and empathy dock will sync seamlessly.
            </p>
          </div>

          <div className="p-4 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/50 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wider font-bold text-orange-800 dark:text-orange-300">
                Your Secure Pact Code
              </div>
              <div className="text-2xl font-black font-mono tracking-widest text-stone-900 dark:text-stone-100 mt-1">
                {pact.pactCode}
              </div>
            </div>

            <button
              onClick={handleCopyCode}
              className="px-5 py-2.5 rounded-xl font-bold text-sm bg-orange-500 hover:bg-orange-600 text-white shadow-md transition-all flex items-center gap-2"
            >
              <span>{isCopied ? '✓ Copied!' : '📋 Copy Code'}</span>
            </button>
          </div>

          <div className="border-t border-stone-200 dark:border-stone-800 pt-6">
            <h4 className="text-sm font-bold text-stone-800 dark:text-stone-200 mb-2">
              Or Join a Friend’s Pact:
            </h4>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. PACT-7842-WK91"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                className="flex-1 px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                onClick={() => {
                  if (joinCodeInput.length >= 8) {
                    setFeedbackNotice(`🤝 Pact request sent for code ${joinCodeInput}!`);
                    setJoinCodeInput('');
                  }
                }}
                className="px-5 py-2.5 rounded-xl font-bold text-sm bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-stone-900 transition-all"
              >
                Connect
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: History / Feed */}
      {activeTab === 'history' && (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-black font-['Fredoka',sans-serif] text-stone-900 dark:text-stone-100">
            Recent Empathy Vibrations Feed
          </h3>

          <div className="space-y-3">
            {vibes.length === 0 ? (
              <div className="p-8 text-center text-stone-400 text-sm">
                No good vibes sent yet. Send a fist bump or warm hug above!
              </div>
            ) : (
              vibes.map((v) => (
                <div
                  key={v.id}
                  className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">
                      {presetVibes.find((p) => p.type === v.vibeType)?.icon || '💖'}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        {v.senderId === currentUserId ? 'You' : pact.partnerB?.name || 'Partner'}{' '}
                        sent <span className="text-orange-600 dark:text-orange-400">{v.vibeType.replace('_', ' ')}</span>
                      </div>
                      {v.messageTag && (
                        <div className="text-xs text-stone-600 dark:text-stone-400 italic mt-0.5">
                          "{v.messageTag}"
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                      +{v.pranaBonus} Prana
                    </span>
                    <div className="text-[10px] text-stone-400 mt-0.5">
                      {new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
