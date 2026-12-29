export interface SignalSource {
  id: string;
  name: string;
  type: string;
  description: string;
  azimuth: number;
  elevation: number;
  frequency: number;
}

export const SOURCES: readonly SignalSource[] = [
  { id: "SR-01", name: "こだまの灯", type: "深宇宙ビーコン", description: "遠い星域から繰り返し届く、規則正しい信号。", azimuth: 62, elevation: 18, frequency: 635 },
  { id: "SR-02", name: "青い航跡", type: "探査機の通信", description: "静かな宇宙を航行する探査機の微かな通信。", azimuth: 155, elevation: -24, frequency: 780 },
  { id: "SR-03", name: "星間のささやき", type: "星間パルス", description: "星と星のあいだから届いた、ゆっくりとした脈動。", azimuth: 265, elevation: 35, frequency: 420 },
  { id: "SR-04", name: "夜明けの標", type: "航行用ビーコン", description: "暗い宙域で道しるべとなる古い発信機。", azimuth: 310, elevation: -12, frequency: 855 },
  { id: "SR-05", name: "ひかりの便り", type: "未知の送信源", description: "長い旅を経て届いた、まだ解読されていない信号。", azimuth: 18, elevation: 56, frequency: 560 },
];
