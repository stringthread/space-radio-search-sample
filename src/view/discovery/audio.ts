export function playFoundSound() {
  const freq1 = 2489;
  const freq2 = 220;
  const duration1 = 0.3;
  const duration2 = 0.8;

  const audioCtx = new AudioContext();
  const oscillator = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  const now = audioCtx.currentTime;
  const totalDuration = duration1 + duration2;
  const fadeDuration = Math.min(0.1, totalDuration / 2);

  oscillator.type = "sine";

  oscillator.frequency.setValueAtTime(freq1, now);
  oscillator.frequency.exponentialRampToValueAtTime(freq2, now + duration1);
  oscillator.frequency.exponentialRampToValueAtTime(freq1, now + totalDuration);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.5, now + fadeDuration);
  gain.gain.setValueAtTime(0.5, now + totalDuration - fadeDuration);
  gain.gain.exponentialRampToValueAtTime(0.001, now + totalDuration);

  oscillator.connect(gain);
  gain.connect(audioCtx.destination);

  oscillator.start(now);
  oscillator.stop(now + totalDuration);

  oscillator.onended = () => audioCtx.close();
}
