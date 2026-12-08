import { THAI_HABIT_PRESETS, type HabitPreset } from './presets-th.ts';
import type { StarterPack } from '@habit/core/localization';
export type { StarterPack } from '@habit/core/localization';

export const STARTER_PACKS: StarterPack[] = [
  { id: 'pack-morning-routine', title: { th: 'เช้าที่มีพลัง', en: 'Energizing Morning' }, description: { th: 'เริ่มวันด้วยนิสัยพื้นฐานที่ช่วยให้วันสดใส', en: 'A few gentle habits to start the day well' }, icon: '🌅', presetIds: ['th-drink-water', 'th-make-bed', 'th-sleep-on-time', 'th-stretch-body'] },
  { id: 'pack-office-syndrome', title: { th: 'ป้องกันออฟฟิศซินโดรม', en: 'Office Comfort' }, description: { th: 'ขยับร่างกายและพักสายตาระหว่างวัน', en: 'Move and rest your eyes during the workday' }, icon: '💺', presetIds: ['th-stretch-body', 'th-take-stairs', 'th-deep-breathing', 'th-no-screen-bed'] },
  { id: 'pack-weight-loss', title: { th: 'ดูแลน้ำหนักอย่างยั่งยืน', en: 'Sustainable Weight Care' }, description: { th: 'เดินเพิ่ม ลดเครื่องดื่มหวาน และพักผ่อนให้พอ', en: 'Walk more, reduce sugary drinks, and get enough rest' }, icon: '⚖️', presetIds: ['th-walk-steps', 'th-no-sugar-drink', 'th-sleep-7h', 'th-expense-tracking'] },
];

export function presetsForPack(pack: StarterPack): HabitPreset[] {
  const byId = new Map(THAI_HABIT_PRESETS.map((preset) => [preset.id, preset]));
  return pack.presetIds.map((id) => byId.get(id)).filter((preset): preset is HabitPreset => Boolean(preset));
}
