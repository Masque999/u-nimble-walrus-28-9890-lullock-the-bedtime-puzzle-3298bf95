// The sound of Lullock: nothing recorded, nothing fetched. A low hum made of two
// detuned sine waves through a low-pass filter, and a soft three-note chime when
// a ring settles. The hum starts only after the player's first gesture (browsers
// will not play sound before one) and grows quieter as the scene dims, so the
// room hushes with the light. M silences it entirely.

export function createLullaby() {
  let context = null;
  let humGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      humGain = context.createGain();
      humGain.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      for (const frequency of [110, 164.81, 220.5]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.value = frequency === 110 ? 0.5 : 0.22;
        voice.connect(voiceGain);
        voiceGain.connect(filter);
        voice.start();
      }
      filter.connect(humGain);
      humGain.connect(context.destination);
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  /** The hum's loudness follows the dim: bright room, soft hum; dark room, a whisper. */
  function setDim(dim) {
    if (!started || !context || !humGain) return;
    const target = muted ? 0 : 0.055 * (1 - dim * 0.72);
    humGain.gain.setTargetAtTime(target, context.currentTime, 1.2);
  }

  /** One gentle chime, three notes a breath apart, fading on their own. */
  function chime() {
    if (!started || !context || muted) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((frequency, i) => {
      const when = context.currentTime + i * 0.22;
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(0.09, when + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 2.4);
      voice.connect(gain);
      gain.connect(context.destination);
      voice.start(when);
      voice.stop(when + 2.5);
    });
  }

  function toggleMute() {
    muted = !muted;
    if (started && humGain && context) {
      humGain.gain.setTargetAtTime(muted ? 0 : 0.055, context.currentTime, 0.4);
    }
    return muted;
  }

  return { ensure, setDim, chime, toggleMute };
}
