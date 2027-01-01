export type SearchPhase = "idle" | "searching" | "found" | "clear";

export interface SearchState {
  yaw: number;
  pitch: number;
  frequency: number;
  foundIndices: number[];
  phase: SearchPhase;
}
