type Sound =
  | 'tap'
  | 'deny'
  | 'ready'
  | 'focus'
  | 'boom'
  | 'laser'
  | 'slash'
  | 'hit'
  | 'ice'
  | 'cash'
  | 'wood'
  | 'bridge'
  | 'danger'
  | 'step'
  | 'win'
  | 'lose'
  | 'level'
  | 'wave'
  | 'skill'
const effects: Record<Sound, [OscillatorType | 'noise', number, number, number, number]> = {
  tap: ['sine', 600, 340, 0.078, 0.1],
  deny: ['triangle', 155, 60, 0.22, 0.14],
  ready: ['sine', 420, 890, 0.25, 0.14],
  focus: ['triangle', 370, 700, 0.095, 0.075],
  boom: ['noise', 550, 42, 0.56, 0.26],
  laser: ['sawtooth', 880, 92, 0.16, 0.024],
  slash: ['noise', 2900, 470, 0.16, 0.13],
  hit: ['noise', 1100, 240, 0.15, 0.078],
  ice: ['sine', 1500, 490, 0.24, 0.059],
  cash: ['sine', 1400, 1920, 0.19, 0.11],
  wood: ['triangle', 192, 86, 0.13, 0.2],
  bridge: ['noise', 890, 132, 0.33, 0.12],
  danger: ['square', 290, 151, 0.36, 0.052],
  step: ['noise', 450, 110, 0.15, 0.077],
  win: ['triangle', 410, 820, 0.52, 0.13],
  lose: ['triangle', 218, 38, 0.91, 0.16],
  level: ['sine', 600, 1200, 0.32, 0.1],
  wave: ['noise', 150, 780, 0.65, 0.12],
  skill: ['sawtooth', 65, 970, 0.31, 0.046],
}
let ac: AudioContext | undefined,
  noise: AudioBuffer,
  musicOn = true,
  sfxOn = true,
  visible = true,
  unlocked = false
const last = new Map<string, number>()
const song = new Audio()
song.preload = 'none'
song.volume = 0.42
song.loop = true
let track = 'theme.mp3',
  transition = 0
export function soundtrack(second: boolean) {
  const next = second ? 'second.mp3' : 'theme.mp3'
  if (next === track) return
  track = next
  cancelAnimationFrame(transition)
  if (!visible || !unlocked || !musicOn || song.paused) {
    sync()
    return
  }
  const then = performance.now(),
    level = song.volume
  const fade = (now: number) => {
    const v = Math.min(1, (now - then) / 450)
    song.volume = level * (1 - v)
    if (v < 1) transition = requestAnimationFrame(fade)
    else {
      song.pause()
      song.volume = 0.42
      sync()
    }
  }
  transition = requestAnimationFrame(fade)
}
let blocked = false
const key = 'san-jing.sound'
export function loadPreferences() {
  try {
    const prefs = localStorage.getItem(key)
    musicOn = prefs?.[0] !== '0'
    sfxOn = prefs?.[1] !== '0'
  } catch (e) {
    if (!(e instanceof DOMException)) throw e
  }
}
function sync() {
  if (!musicOn || !visible || !unlocked) {
    cancelAnimationFrame(transition)
    song.pause()
    song.volume = 0.42
    return
  }
  if (song.getAttribute('src') !== track) song.src = track
  song
    .play()
    .then(() => {
      blocked = false
    })
    .catch((e) => {
      if (e.name === 'AbortError') return
      if (e.name === 'NotAllowedError') {
        unlocked = false
        return
      }
      blocked = true
      document.dispatchEvent(new Event('soundblocked'))
    })
}
export function unlock() {
  if (!ac && window.AudioContext) {
    ac = new AudioContext()
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const data = noise.getChannelData(0)
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1
  }
  if (ac?.state === 'suspended') void ac.resume()
  if (!unlocked) {
    unlocked = true
    sync()
  }
}
export function audible() {
  return { music: musicOn && !blocked, sfx: sfxOn }
}
export function changeSound(kind: string) {
  if (kind === 'music') {
    musicOn = blocked || !musicOn
    if (blocked) {
      blocked = false
      song.load()
    }
  } else sfxOn = !sfxOn
  try {
    localStorage.setItem(key, Number(musicOn) + '' + Number(sfxOn))
  } catch (e) {
    if (!(e instanceof DOMException)) throw e
  }
  sync()
}
export function quiet(hidden: boolean) {
  visible = !hidden
  sync()
}
export function fx(sound: Sound) {
  if (!ac || !sfxOn || !visible) return
  const t = ac.currentTime
  if (t - (last.get(sound) ?? -1) < (sound === 'laser' ? 0.096 : 0.047)) return
  last.set(sound, t)
  const [shape, from, to, duration, volume] = effects[sound]
  const gain = ac.createGain()
  gain.connect(ac.destination)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.009)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  if (shape === 'noise') {
    const sample = ac.createBufferSource(),
      filter = ac.createBiquadFilter()
    sample.buffer = noise
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + duration * 0.94)
    sample.connect(filter).connect(gain)
    sample.start(t)
    sample.stop(t + duration)
  } else {
    const osc = ac.createOscillator()
    osc.type = shape
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + duration * 0.85)
    osc.connect(gain)
    osc.start(t)
    osc.stop(t + duration)
  }
}
