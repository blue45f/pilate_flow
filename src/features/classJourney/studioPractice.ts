import { useState } from 'react';
import { z } from 'zod';
import {
  DEFAULT_FLOOR_CLASS_SLOTS,
  DEFAULT_STUDIO_INSTRUCTORS,
  type StudioFloorClassSlot,
  type StudioInstructorSettlement,
} from '../../data/studioFieldPlaybooksAndPresets';

export const practiceKey = 'pf_atelier_os_floor_v1';
export type Practice = {
  cutoffRuleKo: string;
  selectedSlotId: string;
  selectedSpotNo: number;
  slots: readonly StudioFloorClassSlot[];
  instructors: readonly StudioInstructorSettlement[];
  signedSpots: Readonly<Record<string, boolean>>;
  activityLog: readonly string[];
};

const guest = z.object({ memberAliasKo: z.string(), passRemaining: z.number().nonnegative() });
const practiceShape = z.object({
  slots: z
    .array(
      z.object({
        id: z.string(),
        timeKo: z.string(),
        titleKo: z.string(),
        instructorId: z.string(),
        instructorNameKo: z.string(),
        presetId: z.string(),
        capacity: z.number().int().positive(),
        deductCredits: z.number().int().positive(),
        ratioBadgeKo: z.string(),
        activeSpots: z.array(z.number().int().positive()).nonempty(),
        waitlist: z.array(guest),
        bookings: z.record(guest.extend({ checkedIn: z.boolean() })),
      }),
    )
    .nonempty(),
  instructors: z.array(
    z.object({
      id: z.string(),
      nameKo: z.string(),
      specialtyKo: z.string(),
      monthlyClasses: z.number(),
      basePayManwon: z.number(),
      perAttendeeWon: z.number(),
      todayCheckedInCount: z.number(),
      renewalRatePct: z.number(),
    }),
  ),
  activityLog: z.array(z.string()),
  signedSpots: z.record(z.boolean()),
  cutoffRuleKo: z.string(),
  selectedSlotId: z.string(),
  selectedSpotNo: z.number().int().positive(),
});

const defaults: Practice = {
  cutoffRuleKo: '전일 22:00 자동 마감',
  selectedSlotId: 'slot-1900-circuit',
  selectedSpotNo: 2,
  slots: DEFAULT_FLOOR_CLASS_SLOTS,
  instructors: DEFAULT_STUDIO_INSTRUCTORS,
  signedSpots: {},
  activityLog: [],
};

function readPractice() {
  try {
    const raw = window.localStorage.getItem(practiceKey);
    if (raw === null) return { state: defaults, raw };
    const value = JSON.parse(raw);
    if (!Array.isArray(value?.slots)) return null;
    const state: Practice = { ...defaults, ...value };
    return practiceShape.safeParse(state).success ? { state, raw } : null;
  } catch {
    return null;
  }
}

/** Practice only. Do not write on mount, overwrite unreadable data, or alter member booking credits. */
export function useStudioPractice() {
  const [entry, setEntry] = useState(readPractice);
  const [warning, warn] = useState('');
  const [undo, setUndo] = useState<Practice>();
  function save(next: Practice, keepUndo = true) {
    if (!entry) return false;
    try {
      if (window.localStorage.getItem(practiceKey) !== entry.raw) {
        warn('다른 화면에서 연습 기록을 바꿨어요. 이 도구를 다시 여세요.');
        return false;
      }
      const raw = JSON.stringify(next);
      window.localStorage.setItem(practiceKey, raw);
      setEntry({ state: next, raw });
      setUndo(keepUndo ? entry.state : undefined);
      warn('');
      return true;
    } catch {
      warn('이 기기에 연습 기록을 저장하지 못했어요.');
      return false;
    }
  }
  return { state: entry?.state, warning, save, undo };
}
