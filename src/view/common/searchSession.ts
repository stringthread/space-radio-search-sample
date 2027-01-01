import type { SearchState } from "../../domain/signal/search";
import { SOURCES } from "../../domain/source/sources";
import type { AudioSystem } from "../reception/audio/audio";

export interface SearchSession extends SearchState {
  audio: AudioSystem | null;
  soundEnabled: boolean;
  tuningMode: boolean;
  directionalStrengths: number[];
  discoveryRequested: boolean;
}

export function createSearchSession(): SearchSession {
  return {
    yaw: 0,
    pitch: 0,
    frequency: 500,
    foundIndices: [],
    phase: "idle",
    audio: null,
    soundEnabled: false,
    tuningMode: false,
    directionalStrengths: SOURCES.map(() => 0),
    discoveryRequested: false,
  };
}
