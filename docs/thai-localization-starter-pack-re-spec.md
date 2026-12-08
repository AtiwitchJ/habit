# 🌐 Thai/English Bilingual UI & Goal-Based Starter Packs — Reverse Engineering Spec

> **หัวข้อประจำรอบ:** ภาษา UI สลับไทย/อังกฤษ + เส้นทางเริ่มต้นเลือกนิสัยตามเป้าหมาย (Goal-Based Starter Packs)
> **Reverse Engineered from:** Fabulous (Journeys, หลายภาษา, onboarding ค่อยเป็นค่อยไป) และ TickTick (เทมเพลตนิสัย/เทมเพลตงาน import ได้)
> **คู่แข่งอ้างอิงเพิ่ม:** Streaks, Loop Habit Tracker, Habitica (ยังเป็นภาษาอังกฤษ/จีนเพียงอย่างเดียว → ไทยคือมุมต่างที่จับต้องได้)
> **Target Module:** `apps/web/src/settings.ts`, `apps/web/src/presets-th.ts`, `apps/web/src/screens/AddHabit.tsx`, `packages/core` (translation helper)
> **ผู้รับผิดชอบ:** Habit Manager 👔 · Habit Frontend / UXUI 🎨 · Habit Backend ⚙️
> **Status:** พร้อมนำไปพัฒนาใน Sprint ถัดไป (ยังไม่มีสเปกใน docs/ มาก่อน)

---

## 1. สรุปการถอดรหัสคู่แข่ง (Benchmark)

| มิติ | Fabulous (Journeys) | TickTick (Templates) | Streaks / Loop / Habitica | Habit Tracker ของเรา (ปัจจุบัน) |
|:---|:---|:---|:---|:---|
| **ภาษา UI** | อังกฤษเป็นหลัก, รองรับหลายภาษาในบางเวอร์ชัน | อังกฤษ/จีน | **อังกฤษ / จีนเท่านั้น** | **อังกฤษปนไทย (hard-coded), ไม่มีสวิตช์ภาษา** |
| **Onboarding เลือกเป้าหมาย** | เลือกเป้าหมาย (เช่น เช้าที่มีพลัง, นอนหลับดี) → 得ชุดนิสัยที่คัดมาแล้วเป็น Journey | ไม่มี onboarding เลือกเป้าหมาย | ไม่มี | ไม่มี (เพิ่มนิสัยทีละอันใน AddHabit) |
| **Starter Pack / เทมเพลต** | Journey คือชุดนิสัยเรียงลำดับ เปิดทีละด่าน | เทมเพลต list import ได้ทีละชุด | เพิ่มนิสัยเองทั้งหมด | `THAI_HABIT_PRESETS` 36 รายการ แยกหมวดหมู่ เลือกได้ทีละรายการใน AddHabit |
| **หน้า Settings** | ภาษา, การแจ้งเตือน, ธีม | ภาษา, การแจ้งเตือน, ธีม | การแจ้งเตือน, ธีม | settings.ts รองรับแค่ rollover-minutes / timezone / reminders; **ไม่มี Settings หน้า UI, ไม่มีภาษา, ไม่มีธีม** |
| **ข้อได้เปรียบของเรา** | — | — | — | preset มี `name` + `nameEn` bilingual อยู่แล้ว, reminderTime ต่อ preset, หมวดหมู่ภาษาไทยชัดเจน |

**ข้อสังเกตสำคัญ:** คู่แข่งหลัก (Streaks, Loop, Habitica) ยังไม่มีภาษาไทย → การสลับ UI ไทย/อังกฤษพร้อม starter pack ภาษาไทยคือจุดเด่นที่คู่แข่งลอกเลียนยากในตลาดไทย

---

## 2. กลไกของคู่แข่ง (Mechanism)

### 2.1 Fabulous — "Journey" Onboarding
1. ผู้ใช้เปิดแอปครั้งแรก → ตอบคำถามสั้น ๆ เกี่ยวกับเป้าหมาย (เช่น อยากมีเช้าที่ดีขึ้น / อยากนอนหลับเร็วขึ้น)
2. Fabulous คัด "Journey" ที่ตรงกับเป้าหมาย → เสนอชุดนิสัย 3-5 รายการที่เรียงลำดับให้ทำทีละอัน
3. ผู้ใช้กดเริ่ม Journey → ระบบเพิ่มนิสัยเหล่านั้นให้อัตโนมัติ แนะนำให้ทำทีละนิสัยต่อวัน
4. แต่ละนิสัยมีคำอธิบายและเวลาทำที่แนะนำ (reminder-like)

### 2.2 TickTick — Template Import
1. หน้าสร้างงานใหม่ → เลือกจากเทมเพลตที่มีอยู่ (เช่ง "Morning Routine")
2. กดนำเข้า → งาน/นิสัยในเทมเพลตถูกสร้างครบชุดพร้อมกำหนดเวลาและการซ้ำ
3. ผู้ใช้แก้ไขรายบุคคลได้ทีหลัง

### 2.3 ข้อจำกัดของคู่แข่งที่เราแซงได้
- ไม่มีภาษาไทย → เราใส่ไทยเต็มรูปแบบ + สลับภาษาได้
- ไม่มี starter pack ที่ออกแบบมาเฉพาะบริบทไทย (เช่น "Office Syndrome Prevention", "ดื่มน้ำ/นอนหลับ" ที่ตรงกับไลฟ์สไตล์คนทำงานไทย)

---

## 3. User Journey เปรียบเทียบ

```
คู่แข่ง (Fabulous)                     Habit Tracker ของเรา (ปัจจุบัน)
---------------                        -------------------------------
เปิดแอปครั้งแรก                        เปิดแอปครั้งแรก
    │                                         │
    ▼                                         ▼
ตอบคำถามเป้าหมาย                      เพิ่มนิสัยทีละอันใน AddHabit
    │                                         │
    ▼                                         ▼
ได้ Journey = ชุดนิสัยที่คัดมาแล้ว      ผู้ใช้ต้องคิดเองว่าจะใช้นิสัยอะไรดี
    │                                         │
    ▼                                         ▼
กดเริ่ม → ระบบเพิ่มนิสัยให้อัตโนมัติ   ตั้ง reminder แยกทีละอัน
```

**Journey ที่เราควรมี (Starter Packs ตามบริบทไทย):**
1. **Morning Routine** (เช้าที่มีพลัง) — ดื่มน้ำ, ทำเตียง, เข้านอนตรงเวลา, ยืดเหยียด
2. **Office Syndrome Prevention** (ป้องกันออฟฟิศซินโดรน์) — ยืดเหยียดร่างกาย, เดินขึ้นบันได, มองไกลพักสายตา
3. **Weight Loss** (ลดน้ำหนัก) — เดิน 6,000 ก้าว, งดเครื่องดื่มหวาน, นอนหลับ 7+ ชั่วโมง, จดบันทึกอาหาร

---

## 4. Gap Analysis (ช่องว่างที่ต้องปิด)

| รายการ | สถานะปัจจุบัน | ช่องว่าง | ความสำคัญ |
|:---|:---|:---|:---|
| Preset นิสัยภาษาไทย | มี 36 รายการ ใน `THAI_HABIT_PRESET` (มี name+nameEn แล้ว) | ยังไม่ครบ 123 ตามเป้า; ยังไม่มี starter pack รวมชุด | ปานกลาง |
| สวิตช์ภาษา UI | **ไม่มี** (hard-coded ไทยปนอังกฤษ) | **ขาดสวิตช์ Thai/English ใน Settings** | สูง |
| Onboarding เลือกเป้าหมาย | **ไม่มี** | **ขาดเส้นทางเลือกเป้าหมาย → import preset ครบชุด** | สูง |
| หน้า Settings รวม | **ไม่มีหน้า UI** (มีแค่ settings.ts logic) | ต้องมีหน้า Settings ตั้งค่าภาษา / การแจ้งเตือน / โซนเวลา | สูง |
| Dark Mode theme | CSS custom property มีเตรียมไว้บางส่วน | ยังไม่มีสวิตช์ธีม | ต่ำ (รอบถัดไป) |

---

## 5. Actionable Blueprint

### 5.1 โดเมนโลจิกและสคีมาข้อมูล (Data Schema)

เพิ่มใน `apps/web/src/settings.ts` (pure, ไม่พึ่ง UI):

```typescript
export const LANGUAGE_KEY = 'habit:language';
export type AppLanguage = 'th' | 'en';
export const DEFAULT_LANGUAGE: AppLanguage = 'th';

export function loadLanguage(storage: StorageLike | null): AppLanguage {
  try {
    const raw = storage?.getItem(LANGUAGE_KEY);
    if (raw === 'th' || raw === 'en') return raw;
  } catch {}
  return DEFAULT_LANGUAGE;
}

export function saveLanguage(storage: StorageLike | null, lang: AppLanguage): void {
  try { storage?.setItem(LANGUAGE_KEY, lang); } catch {}
}
```

Translation helper (ใส่ใน `packages/core` หรือแยกไว้ใน web ตามความเหมาะสม; ข้อความสั้น ๆ เท่านั้น ไม่พึ่ง browser):

```typescript
export type LangDict = Record<string, { th: string; en: string }>;

export function t(dict: LangDict, key: string, lang: AppLanguage): string {
  return dict[key]?.[lang] ?? dict[key]?.th ?? key;
}
```

Starter Pack definition (ข้อมูลอ้างอิงจาก presets-th.ts):

```typescript
export interface StarterPack {
  id: string;
  title: { th: string; en: string };
  description: { th: string; en: string };
  icon: string;
  presetIds: string[]; // อ้างอิง THAI_HABIT_PRESETS
}

export const STARTER_PACKS: StarterPack[] = [
  {
    id: 'pack-morning-routine',
    title: { th: 'เช้าที่มีพลัง (Morning Routine)', en: 'Energizing Morning' },
    description: { th: 'เริ่มวันด้วยนิสัยพื้นฐานที่ทำให้วันดีขึ้น', en: 'Start the day with foundational habits' },
    icon: '🌅',
    presetIds: ['th-drink-water', 'th-make-bed', 'th-sleep-on-time', 'th-stretch-body'],
  },
  {
    id: 'pack-office-syndrome',
    title: { th: 'ป้องกันออฟฟิศซินโดรน์', en: 'Office Syndrome Prevention' },
    description: { th: 'สำหรับคนทำงานหน้าจอ ลดปวดเมื่อยร่างกาย', en: 'For desk workers, reduce body strain' },
    icon: '💺',
    presetIds: ['th-stretch-body', 'th-take-stairs', 'th-deep-breathing', 'th-no-screen-bed'],
  },
  {
    id: 'pack-weight-loss',
    title: { th: 'ลดน้ำหนักอย่างยั่งยืน', en: 'Sustainable Weight Loss' },
    description: { th: 'ขยับร่างกาย งดหวาน นอนพอ ทำซ้ำทุกวัน', en: 'Move more, less sugar, enough sleep, daily consistency' },
    icon: '⚖️',
    presetIds: ['th-walk-steps', 'th-no-sugar-drink', 'th-sleep-7h', 'th-expense-tracking'],
  },
];
```

Domain logic สำหรับนำเข้า starter pack: คืนค่า array ของ `{ presetId, name, icon, color, kind, target, unit, step, schedule, reminderTime }` ดึงจาก `THAI_HABIT_PRESETS` ตาม `presetIds` → ให้หน้า UI สร้างนิสัยครบชุดได้ทีเดียว (ซ้ำกับที่มีอยู่แล้วให้ข้ามหรือถามผู้ใช้)

### 5.2 คอมโพเนนต์ UI ใหม่ (ใน `apps/web/src/components/`)

| คอมโพเนนต์ | หน้าที่ | ข้อมูลนำเข้า | ส่งออก |
|:---|:---|:---|:---|
| `LanguageToggle.tsx` | สลับภาษา UI th/en, เก็บลง localStorage | `language`, `onChange` | ปุ่มสลับ + เหตุการณ์เปลี่ยนภาษา |
| `StarterPackPicker.tsx` | เลือกเป้าหมาย → แสดงชุดนิสัยใน pack → กดเพิ่มครบชุด | `starterPacks`, `onImport` | การ์ด 3 แพ็ก + ปุ่มนำเข้า |
| `SettingsScreen.tsx` (ใหม่) | รวมตั้งค่า: ภาษา, โซนเวลา, การแจ้งเตือน, rollover | โฟลว์การตั้งค่าทั้งหมด | หน้าตั้งค่าหลัก |

การเชื่อมต่อ:
- `App.tsx` อ่าน `language` จาก storage ตอนโหลด → ส่งเป็น context/prop ให้คอมโพเนนต์แสดงข้อความตามภาษา
- `AddHabit.tsx` เพิ่มแท็บ/ปุ่ม "นำเข้าจากชุดเริ่มต้น (Starter Packs)" เชื่อม `StarterPackPicker`
- หน้าแรกครั้งแรก (ไม่มี habit เลย) → แสดง `StarterPackPicker` ก่อนเข้าหน้าหลัก

### 5.3 อินเทอร์เฟ็กต์และปฏิสัมพันธ์ (Mermaid)

```mermaid
journey
    title ผู้ใช้เปิดแอปครั้งแรก (ไม่มีนิสัยเลย)
    section เลือกภาษา
      เห็นหน้า Settings ครั้งแรก : ภาษาเริ่มต้น = ไทย
      สลับเป็นอังกฤษ : ข้อความทั้งหมดเปลี่ยนเป็นอังกฤษทันที
    section เลือกชุดเริ่มต้น
      เห็นการ์ด 3 แพ็ก (เช้า/ออฟฟิศซินโดรน์/ลดน้ำหนัก) : อ่านคำอธิบายเป็นภาษาไทย
      กดเลือก 1 แพ็ก : ระบบเพิ่มนิสัยทั้งชุดให้อัตโนมัติ
      กดข้าม : เข้าหน้าหลักโดยไม่มีนิสัยเริ่มต้น
    section เข้าหน้าหลัก
      เห็นนิสัยในชุดที่เลือกบน Today : เริ่มเช็คอินได้ทันที
```

---

## 6. ส่งมอบงาน (Handoff Checklist)

| ผู้รับ | งานที่ต้องทำ |
|:---|:---|
| **Habit Manager 👔** | อนุมัติขอบเขต: ภาษาเริ่มต้นไทย, starter pack 3 ชุดแรก, วางใน sprint backlog ตัวถัดไป |
| **Habit Frontend / UXUI 🎨** | สร้าง `LanguageToggle.tsx`, `StarterPackPicker.tsx`, `SettingsScreen.tsx`; ปรับ `App.tsx` อ่านภาษาตอนโหลด; ปรับ `AddHabit.tsx` เพิ่มทางเข้า starter pack; แปลข้อความ UI หลักเป็น th/en |
| **Habit Backend ⚙️** | ยืนยันว่า settings language game-agnostic (เก็บใน localStorage, ไม่ต้องเปลี่ยน PocketBase schema); หาก sync device ต้องส่งค่า `habit:language` ติดไปด้วยหรือไม่ (ให้ชัดเจน) |

---

## 7. เกณฑ์การยอมรับ (Acceptance Criteria)

- [ ] มีสวิตช์ภาษาไทย/อังกฤษใน Settings, เปลี่ยนแล้วข้อความ UI เปลี่ยนตามทันทีโดยไม่รีโหลด
- [ ] เลือก starter pack แล้วระบบเพิ่มนิสัยในชุดนั้นครบทุกอัน พร้อม reminderTime ของแต่ละ preset
- [ ] หากนิสัยนั้นมีอยู่แล้วในรายการ ไม่สร้างซ้ำ (ดึงจาก templateId / ชื่อ)
- [ ] การตั้งค่าภาษาคงอยู่หลังปิดแอปแล้วเปิดใหม่ (localStorage)
- [ ] ทดสอบแล้ว: `node --test --experimental-strip-types packages/core/test/*.test.ts` ผ่าน 100%, `bun run --cwd apps/web typecheck` ผ่าน, `bun run --cwd apps/web build` ผ่าน

---

อ้างอิง: `apps/web/src/settings.ts`, `apps/web/src/presets-th.ts`, `apps/web/src/screens/AddHabit.tsx`, `docs/gamification-re-spec.md`, `docs/habit-lifecycle-management-blueprint.md`, `docs/superpowers/plans/2026-11-01-web-ui-stage1.md` ("No i18n in this stage")
