import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Lily, setGlow } from './lily'
import { walk, lilySpot, walkCam, stopTime, STOP_COUNT, LILY_SCALE, LILY_HEAD } from './walk'
import { tod } from './garden/night/tod'

const BLOOM_SECONDS = 4.8
const STEM = LILY_HEAD / LILY_SCALE

/** one lily beside the path at every stop; each opens when the walk reaches it */
export default function Lilies() {
  const { group, lilies } = useMemo(() => {
    const g = new THREE.Group()
    const list = []
    for (let k = 0; k < STOP_COUNT; k++) {
      const l = new Lily(LILY_SCALE, STEM, (k % 2 ? 0.25 : -0.25))
      const at = lilySpot(k)
      l.group.position.set(at.x, at.y + LILY_HEAD, at.z)
      // turn the flower's face toward where she'll be standing, like a lily leaning to the light
      const cam = new THREE.Vector3(); walkCam(stopTime(k), 1, cam, new THREE.Vector3())
      const toCam = cam.sub(l.group.position).normalize()
      const up = new THREE.Vector3(0, 1, 0)
      const face = up.clone().lerp(toCam, 0.7).normalize()
      l.head.quaternion.setFromUnitVectors(up, face).multiply(new THREE.Quaternion().setFromAxisAngle(up, k * 1.7))
      l.set(0)
      l.p = 0
      g.add(l.group)
      list.push(l)
    }
    return { group: g, lilies: list }
  }, [])

  useFrame(() => {
    const now = walk.clock
    lilies.forEach((l, k) => {
      const p = Math.min(1, Math.max(0, (now - walk.bloomAt[k]) / (walk.reduceMotion ? 0.01 : BLOOM_SECONDS)))
      if (Math.abs(p - l.p) > 0.0005) { l.set(p); l.p = p }
    })
    setGlow(tod.uNight.value, now)
  })
  return <primitive object={group} />
}
