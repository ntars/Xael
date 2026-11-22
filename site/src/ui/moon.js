/* 朔望之用：真朔之后第几日。内核有 newMoonJDE（真朔）而无太阴黄经，
 * 故此处分身只到月龄为止；月轮离某宿须待太阴行度入核，界面不自造其数。 */
import { solarToJdn, fromDayNo } from '../../core/calendar/julian.js';
import { newMoonJDE, jdeToBeijing } from '../../core/calendar/astronomy.js';

export const SYNODIC = 29.530588853;

/** 历元所在之朔：回退到不晚于该日者。返回 {sj 朔之日数, k 朔后几日, date 朔之日期}。 */
export function moonAge(y, m, d) {
  const jdn = solarToJdn(y, m, d);
  let k = Math.round((jdn - 2451550.1) / SYNODIC);
  for (let i = 0; i < 3; i++) {
    const nb = jdeToBeijing(newMoonJDE(k), y);
    const nd = fromDayNo(nb.dayNo);
    const sj = solarToJdn(+nd.y, +nd.m, +nd.d);
    if (sj <= jdn) return { sj, k: jdn - sj, date: nd };
    k--;
  }
  return null;
}
