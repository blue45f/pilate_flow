export const TIME_WINDOWS = [
  { value: 'all', label: '전체 시간', from: '00:00', to: '24:00' },
  { value: 'morning', label: '오전', from: '00:00', to: '12:00' },
  { value: 'afternoon', label: '오후', from: '12:00', to: '18:00' },
  { value: 'evening', label: '저녁', from: '18:00', to: '24:00' },
] as const;

export type BookingWindow = (typeof TIME_WINDOWS)[number];

export function inBookingWindow(start: string, window: BookingWindow) {
  return start >= window.from && start < window.to;
}
