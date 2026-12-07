export function createAudio() {
  let context = null, enabled = false;
  function unlock() {
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume();
  }
  function tone(frequency, duration, volume, type = 'sine', delay = 0) {
    if (!enabled || !context) return;
    const time = context.currentTime + delay;
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = type; osc.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0, time); gain.gain.linearRampToValueAtTime(volume, time + .01);
    gain.gain.exponentialRampToValueAtTime(.001, time + duration);
    osc.connect(gain).connect(context.destination); osc.start(time); osc.stop(time + duration + .02);
  }
  function cheer() {
    if (!enabled || !context) return;
    const buffer = context.createBuffer(1, context.sampleRate * 1.5, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.sin(i / samples.length * Math.PI);
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
    source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = 700; filter.Q.value = .5; gain.gain.value = .12;
    source.connect(filter).connect(gain).connect(context.destination); source.start();
    [261.63, 329.63, 392, 523.25].forEach((f, i) => tone(f, .55, .06, 'triangle', i * .12));
  }
  return {
    toggle() { unlock(); enabled = !enabled; return enabled; },
    play(event) {
      if (event === 'goal') cheer();
      else if (event === 'whistle') { tone(1860, .22, .04); tone(2100, .25, .03, 'sine', .26); }
      else if (event === 'shot') { tone(85, .17, .15, 'triangle'); tone(170, .1, .07); }
      else if (event === 'pass') tone(150, .08, .09, 'triangle');
      else if (event === 'save' || event === 'tackle') tone(65, .14, .1, 'triangle');
    }
  };
}
