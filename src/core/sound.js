// Sons gerados pela Web Audio API: não precisa de arquivos nem de internet.
let ctx = null

/** Navegadores só liberam áudio depois de um clique na janela. */
export function unlockAudio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx.state === 'running'
}

export function audioReady() {
  return !!ctx && ctx.state === 'running'
}

function beep(freq, duration, { type = 'sine', gain = 0.08, delay = 0 } = {}) {
  if (!audioReady()) return
  const t0 = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  amp.gain.setValueAtTime(0.0001, t0)
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.01)
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(amp).connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.05)
}

export function tick() {
  beep(520 + Math.random() * 260, 0.05, { type: 'triangle', gain: 0.05 })
}

export function fanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((f, i) => beep(f, 0.55, { type: 'triangle', gain: 0.09, delay: i * 0.13 }))
  beep(1318.5, 1.2, { type: 'sine', gain: 0.07, delay: notes.length * 0.13 })
}

export function alarm() {
  for (let i = 0; i < 3; i++) beep(880, 0.28, { type: 'square', gain: 0.05, delay: i * 0.42 })
}

/** Bolinhas batendo no globo: estalos curtos e irregulares durante `seconds`. */
export function rumble(seconds) {
  if (!audioReady()) return
  let t = 0
  while (t < seconds) {
    beep(140 + Math.random() * 260, 0.045, { type: 'square', gain: 0.03, delay: t })
    t += 0.045 + Math.random() * 0.07
  }
}

/** Sininho quando a bola aparece. */
export function bell() {
  beep(880, 1.4, { type: 'sine', gain: 0.09 })
  beep(1320, 1.0, { type: 'sine', gain: 0.05, delay: 0.02 })
  beep(1760, 0.7, { type: 'sine', gain: 0.03, delay: 0.04 })
}

export function secondTick() {
  beep(1000, 0.06, { type: 'sine', gain: 0.05 })
}
