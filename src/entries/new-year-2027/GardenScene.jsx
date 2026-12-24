// The lily garden: the valley from the garden reel, with the walk's camera, a lily at every stop,
// and fireflies that write in the sky at midnight.
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { Terrain, Grass, SpriteFlowers, LeafSprites, SpriteScale, Sky, Clouds, SUN, FOG } from './garden/world/Landscape'
import { Pollen, DriftingPetals, LightRays } from './garden/world/Atmosphere'
import PhotoFlowers from './garden/garden/PhotoFlowers'
import Butterflies from './garden/creatures/Butterflies'
import { windUniforms } from './garden/shaders/wind'
import { live } from './garden/store'
import { tod } from './garden/night/tod'
import { NightGrade } from './garden/night/NightGrade'
import Fireflies from './garden/night/Fireflies'
import NightFlowers from './garden/night/NightFlowers'
import DayNightFlowers from './garden/night/DayNightFlowers'
import RealGrass from './garden/night/RealGrass'
import Lilies from './Lilies'
import FireflyWords from './FireflyWords'
import { walk, tickWalk, walkCam, applyTime } from './walk'

export const QUALITY = {
  low: { grass: 50000, sprites: 120000, leaves: 70000, dayNight: 900, butterflies: 8, shadows: 512, realGrass: false, msaa: 0 },
  medium: { grass: 90000, sprites: 240000, leaves: 140000, dayNight: 1400, butterflies: 14, shadows: 1024, realGrass: false, msaa: 2 },
  high: { grass: 130000, sprites: 360000, leaves: 220000, dayNight: 1700, butterflies: 20, shadows: 2048, realGrass: true, msaa: 4 },
}

/** advances the walk, the wind and the time of day every frame */
function Driver() {
  const { scene } = useThree()
  useFrame((state, dt) => {
    live.time += Math.min(dt, 0.05)
    windUniforms.uTime.value = live.time
    tickWalk(state.clock.elapsedTime)
    applyTime(walk.t, scene)
  }, -10)
  return null
}

function WalkCamera() {
  const { camera } = useThree()
  const v = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3() }), [])
  useFrame(() => {
    walkCam(walk.t, walk.intro, v.p, v.l)
    camera.position.copy(v.p)
    camera.lookAt(v.l)
  })
  return null
}

const SUNSET_C = new THREE.Color('#ff7a4a'), MOON_C = new THREE.Color('#bcd0ff')
function Sun({ mapSize }) {
  const light = useRef()
  useFrame(({ camera }) => {
    const l = light.current
    if (!l) return
    l.target.position.set(camera.position.x, camera.position.y - 1, camera.position.z - 6)
    l.position.copy(l.target.position).addScaledVector(SUN, 40)
    l.target.updateMatrixWorld()
    const n = tod.uNight.value, d = tod.uDusk.value
    l.intensity = 2.3 * (1 - 0.35 * d) * (1 - 0.25 * n)
    l.color.set('#ffb877').lerp(SUNSET_C, d).lerp(MOON_C, n)
  })
  return (
    <directionalLight
      ref={light} intensity={2.3} color="#ffb877" castShadow
      shadow-mapSize={[mapSize, mapSize]} shadow-bias={-0.0004} shadow-normalBias={0.02}
      shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={90}
    />
  )
}

export default function GardenScene({ quality = 'medium', words = 'for you' }) {
  const q = QUALITY[quality] || QUALITY.medium
  return (
    <>
      <Driver />
      <SpriteScale />
      <fog attach="fog" args={[FOG.color, FOG.near, FOG.far]} />
      <hemisphereLight args={['#ffd9b4', '#4f6a2a', 1.05]} />
      <Sun mapSize={q.shadows} />
      <Sky />
      <Clouds />
      <Terrain />
      <Grass count={q.grass} />
      {q.realGrass && <RealGrass from={0.15} to={0.41} />}
      <LeafSprites count={q.leaves} />
      <SpriteFlowers count={q.sprites} />
      <PhotoFlowers quality={quality} />
      <DayNightFlowers count={q.dayNight} from={0.16} to={0.42} />
      <Lilies />
      <Butterflies count={q.butterflies} />
      <Pollen />
      <DriftingPetals />
      <LightRays />
      <NightFlowers />
      <Fireflies />
      <FireflyWords text={words} />
      <WalkCamera />
      <EffectComposer multisampling={q.msaa}>
        <NightGrade />
        <Bloom mipmapBlur luminanceThreshold={0.82} luminanceSmoothing={0.25} intensity={0.45} radius={0.65} />
        <Vignette eskil={false} offset={0.35} darkness={0.42} />
      </EffectComposer>
    </>
  )
}
