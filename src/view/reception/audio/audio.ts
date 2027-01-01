import { SOURCES } from "../../../domain/source/sources";
import type { useAudioOutput } from "./useAudioOutput";

export interface AudioSystem {
  context: AudioContext;
  tuned: OscillatorNode;
  tunedGain: GainNode;
  sources: { signal: OscillatorNode; gain: GainNode; level: number }[];
}

export function createAudioSystem(): AudioSystem {
  const context = new AudioContext();
  const tuned = context.createOscillator();
  const tunedGain = context.createGain();
  tuned.type = "sine";
  tunedGain.gain.value = 0;
  tuned.connect(tunedGain).connect(context.destination);
  tuned.start();
  const sources = SOURCES.map((source) => {
    const signal = context.createOscillator();
    const gain = context.createGain();
    signal.type = "sine";
    signal.frequency.value = source.frequency;
    gain.gain.value = 0;
    signal.connect(gain).connect(context.destination);
    signal.start();
    return { signal, gain, level: 0 };
  });
  return { context, tuned, tunedGain, sources };
}

export function resumeAudioSystem(audio: AudioSystem) {
  return audio.context.resume();
}

export function closeAudioSystem(audio: AudioSystem) {
  void audio.context
    .close()
    .catch((error: unknown) =>
      console.error("音声を終了できませんでした:", error),
    );
}

export function setTunedFrequency(audio: AudioSystem, frequency: number) {
  audio.tuned.frequency.setTargetAtTime(
    frequency,
    audio.context.currentTime,
    0.02,
  );
}

export function setTunedGain(audio: AudioSystem, value: number) {
  const now = audio.context.currentTime;
  audio.tunedGain.gain.cancelScheduledValues(now);
  audio.tunedGain.gain.setTargetAtTime(value, now, 0.03);
}

export function playVibrationSound(audio: AudioSystem) {
  const oscillator = audio.context.createOscillator();
  const gain = audio.context.createGain();
  const startTime = audio.context.currentTime;
  oscillator.type = "square";
  oscillator.frequency.value = 100;
  gain.gain.value = 0.05;
  oscillator.connect(gain).connect(audio.context.destination);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
  oscillator.start(startTime);
  oscillator.stop(startTime + 0.2);
}

export function updateSourceGains(
  audio: AudioSystem,
  strengths: readonly number[],
  frequency: number,
  tuning: boolean,
  enabled: boolean,
  sourceGain: ReturnType<typeof useAudioOutput>["sourceGain"],
) {
  audio.sources.forEach((source, index) => {
    const level = sourceGain(
      strengths[index] ?? 0,
      frequency,
      SOURCES[index].frequency,
      tuning,
      enabled,
    );
    if (source.level === level) return;
    source.level = level;
    source.gain.gain.setTargetAtTime(level, audio.context.currentTime, 0.03);
  });
}

export function pulseTunedGain(
  audio: AudioSystem,
  pulseGain: number,
  tunedGain: number,
) {
  const now = audio.context.currentTime;
  audio.tunedGain.gain.cancelScheduledValues(now);
  audio.tunedGain.gain.setValueAtTime(pulseGain, now);
  audio.tunedGain.gain.linearRampToValueAtTime(tunedGain, now + 0.8);
}
