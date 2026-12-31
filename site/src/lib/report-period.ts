import { z } from 'zod';
import {calendarWindow, type DateWindow} from './news-window';
export {classify} from './news-window';

export const periods = z.enum(['day', 'week', 'month', 'year', 'blit']);
export type Period = z.infer<typeof periods>;
export function bounds(period: Period, day: string): DateWindow {
  const until = z.iso.date().parse(day);
  if(period==='year')return {since:until.slice(0,4)+'-01-01',until};
  const {since}=calendarWindow(period==='blit'?'month':period,until);
  return {since,until};
}
