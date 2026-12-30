import { scheduleTimeSchema } from '../../schemas/instructorScheduleSchema';
import { scheduleMinutes } from '../../utils/instructorSchedule';

export function classGapLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours}시간`, rest && `${rest}분`].filter(Boolean).join(' ');
}

export function endAfter(startTime: string, minutes: number) {
  if (!scheduleTimeSchema.safeParse(startTime).success) return null;
  const end = scheduleMinutes(startTime) + minutes;
  if (!Number.isInteger(end) || minutes <= 0 || end < 0 || end >= 24 * 60) return null;
  return [Math.floor(end / 60), end % 60].map((value) => String(value).padStart(2, '0')).join(':');
}

export function durationLabel(seconds: number) {
  const rounded = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return (
    [minutes ? `${minutes}분` : '', remainder ? `${remainder}초` : ''].filter(Boolean).join(' ') ||
    '0분'
  );
}
