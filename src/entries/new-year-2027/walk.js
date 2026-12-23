// The walk: where each stop is, where the camera stands, and what time of day it is.
// Everything here is a pure function of one number, t ("walk time"), so the camera,
// the sky, the night flowers and the fireflies all stay in step.
import * as THREE from 'three'
import { PATH, heightAt } from './garden/world/terrain'
import { SUN, FOG } from './garden/world/Landscape'
import { tod, todAt, sm, MOON } from './garden/night/tod'

// ✏️ Must equal the number of entries in STOPS (NewYear.jsx): 3 intro lines + February … December = 14
export const STOP_COUNT = 16
const STEP = 11.5 / (STOP_COUNT - 1)               // spacing, so the last stop always lands at nightfall
export const stopTime = (k) => 1 + k * STEP        // walk time of each stop (golden hour → night)
export const T_LAST = stopTime(STOP_COUNT - 1)     // December
export const T_END = 20                            // midnight: fireflies have finished writing

// where along the garden path (0..1) the walk starts and ends
const P_FIRST = 0.18, P_LAST = 0.37, P_CLEARING = 0.388

/** shared, mutable state between the page (React) and the 3D scene (read every frame) */
export const walk = {
  t: stopTime(0),
  tween: null,              // { from, to, start, dur, done }
  intro: 0,                 // 0 = aerial view over the garden, 1 = standing on the path
  introTween: null,
  bloomAt: new Array(STOP_COUNT).fill(Infinity),   // clock time each lily starts to open
  clock: 0,
  reduceMotion: false,
}

const smooth = (x) => x * x * (3 - 2 * x)
/** glide the walk time to `to` over `dur` seconds; calls done() on arrival */
export function glideTo(to, dur, done) {
  walk.tween = { from: walk.t, to, start: walk.clock, dur: walk.reduceMotion ? 0.35 : dur, done }
}
export function tickWalk(clock) {
  walk.clock = clock
  const tw = walk.tween
  if (tw) {
    const u = Math.min(1, (clock - tw.start) / tw.dur)
    walk.t = tw.from + (tw.to - tw.from) * (tw.to - tw.from > 3 ? u : smooth(u))   // the long midnight glide runs at an even pace
    if (u >= 1) { walk.tween = null; tw.done?.() }
  }
  const it = walk.introTween
  if (it) {
    const u = Math.min(1, (clock - it.start) / it.dur)
    walk.intro = smooth(u)
    if (u >= 1) { walk.introTween = null; it.done?.() }
  }
}
export function startIntro(dur, done) {
  walk.introTween = { start: walk.clock, dur: walk.reduceMotion ? 0.4 : dur, done }
}

/** path position for walk time t */
function pathParam(t) {
  if (t <= T_LAST) return P_FIRST + (P_LAST - P_FIRST) * THREE.MathUtils.clamp((t - stopTime(0)) / (T_LAST - stopTime(0)), 0, 1)
  return P_LAST + (P_CLEARING - P_LAST) * sm(T_LAST, T_LAST + 3, t)
}

/** where lily k stands: a little ahead of its stop, on alternating sides of the path */
const _a = new THREE.Vector3(), _b = new THREE.Vector3()
export function lilySpot(k, out = new THREE.Vector3()) {
  const p = pathParam(stopTime(k)) + Math.min(0.019, ((P_LAST - P_FIRST) / (STOP_COUNT - 1)) * 0.8)
  PATH.getPointAt(p, _a); PATH.getTangentAt(p, _b)
  const side = (k % 2 ? 1 : -1) * 0.5
  const x = _a.x - _b.z * side, z = _a.z + _b.x * side
  return out.set(x, heightAt(x, z), z)
}
export const LILY_SCALE = 0.34
export const LILY_HEAD = 0.8            // height of the lily's head above the ground (m)
const LILIES = Array.from({ length: STOP_COUNT }, (_, k) => lilySpot(k))

/** camera pose for walk time t and intro amount; fills pos/look, returns the flat forward direction */
const _c = new THREE.Vector3(), _d = new THREE.Vector3(), _l = new THREE.Vector3()
export function walkCam(t, intro, pos, look, fwd = new THREE.Vector3()) {
  const p = Math.min(pathParam(t), 0.995)
  const a = PATH.getPointAt(p, _c)
  const dir = PATH.getPointAt(Math.min(p + 0.03, 1), _d).sub(a).setY(0).normalize()
  fwd.copy(dir)
  const eye = heightAt(a.x, a.z) + 0.88 + Math.sin(walk.clock * 0.6) * 0.02
  const tilt = -0.3 + 0.78 * sm(T_LAST + 2.2, T_LAST + 5.6, t)        // at midnight the view lifts to the sky
  pos.set(a.x, eye, a.z)
  look.set(a.x + dir.x * 6, eye + tilt, a.z + dir.z * 6)

  // at a stop, turn gently toward that stop's lily
  if (t < T_LAST + 1) {
    const k = THREE.MathUtils.clamp(Math.round((t - stopTime(0)) / STEP), 0, STOP_COUNT - 1)
    const w = 1 - sm(0, Math.min(0.75, STEP * 0.65), Math.abs(t - stopTime(k)))
    if (w > 0) look.lerp(_l.copy(LILIES[k]).setY(LILIES[k].y + LILY_HEAD * 0.95 + 0.42), 0.85 * w)   // aim a little above the lily so it sits below the message
  }

  // intro: start high over the garden and glide down onto the path
  if (intro < 1) {
    const k = 1 - intro
    pos.set(a.x - dir.x * 16 * k + 3 * k, eye + 5.5 * k * (1 + k), a.z - dir.z * 16 * k)
    look.lerp(_l.set(a.x + dir.x * 20, eye - 1.4, a.z + dir.z * 20), k)
  }
  return fwd
}

// ---------- time of day ----------
const SUN_DAY = SUN.clone(), SUN_SET = new THREE.Vector3(-0.56, -0.05, -0.83).normalize()
const FOG_DAY = FOG.color.clone(), FOG_DUSK = new THREE.Color('#e0957f'), FOG_NIGHT = new THREE.Color('#7a7f96')
const FINAL = (() => {
  const f = walkCam(T_END, 1, new THREE.Vector3(), new THREE.Vector3())
  const yaw = 0.2
  return { x: f.x * Math.cos(yaw) - f.z * Math.sin(yaw), z: f.x * Math.sin(yaw) + f.z * Math.cos(yaw) }
})()
/** sun, moon, fog and the time-of-day uniforms for walk time t */
export function applyTime(t, scene) {
  const el = 0.05 + 0.44 * sm(10, 17, t)
  MOON.set(FINAL.x * Math.cos(el), Math.sin(el), FINAL.z * Math.cos(el)).normalize()
  const { dusk, night, bloom } = todAt(t)
  tod.uDusk.value = dusk; tod.uNight.value = night; tod.uBloomT.value = bloom
  SUN.copy(SUN_DAY).lerp(SUN_SET, sm(4, 11, t)).lerp(MOON, night).normalize()
  FOG.color.copy(FOG_DAY).lerp(FOG_DUSK, dusk).lerp(FOG_NIGHT, night)
  if (scene?.fog) scene.fog.color.copy(FOG.color)
}