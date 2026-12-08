import { useCallback, useState } from 'react';

const SOUND_KEY = 'habit-feedback-sound-v1';

export function playShortChime(enabled: boolean, frequency = 740): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.22, context.currentTime + 0.045);
    gain.gain.setValueAtTime(0.04, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.09);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.095);
    oscillator.onended = () => void context.close();
  } catch { /* audio is optional and may be blocked by browser policy */ }
}

function readSoundPreference(): boolean {
  try { return localStorage.getItem(SOUND_KEY) === 'true'; } catch { return false; }
}

export function useHaptic() {
  const [soundEnabled, setSoundEnabledState] = useState(readSoundPreference);
  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabledState(enabled);
    try { localStorage.setItem(SOUND_KEY, String(enabled)); } catch { /* local preferences can be unavailable */ }
  }, []);
  const trigger = useCallback(() => {
    try { navigator.vibrate?.(20); } catch { /* vibration is optional */ }
    playShortChime(soundEnabled);
  }, [soundEnabled]);
  return { trigger, soundEnabled, setSoundEnabled };
}
