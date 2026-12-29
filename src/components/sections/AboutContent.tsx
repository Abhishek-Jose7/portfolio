"use client"

import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"
import NumberFlow from "@number-flow/react"
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Compass,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import { createSeededRandom } from "@/lib/mountain-world"
import { useLocalTexture } from "@/lib/three-textures"
import { synthAudio } from "@/lib/synth-audio"
import portfolioData from "@/lib/portfolio-data.json"

type LandmarkId = "cabin" | "forge" | "easel" | "shrine" | "campfire"

interface LandmarkDef {
  id: LandmarkId
  name: string
  questLabel: string
  color: string
  x: number
  z: number
  stopRadius: number
}

const LANDMARKS: LandmarkDef[] = [
  { id: "cabin", name: "Home Cabin", questLabel: "Meet Abhishek", color: "#ef4444", x: 0, z: -1.8, stopRadius: 2.5 },
  { id: "forge", name: "Build Forge", questLabel: "Inspect 4 Builds", color: "#6366f1", x: 6.4, z: -1.4, stopRadius: 2.6 },
  { id: "easel", name: "Sketch Grove", questLabel: "Visit Art Easel", color: "#f472b6", x: -6.2, z: -2.0, stopRadius: 2.6 },
  { id: "shrine", name: "Scholar Arch", questLabel: "Read Lore & Edu", color: "#0ea5e9", x: -3.2, z: 5.4, stopRadius: 2.6 },
  { id: "campfire", name: "Coffee Camp", questLabel: "Grab Caffeine Buff", color: "#f59e0b", x: 3.8, z: 5.2, stopRadius: 2.6 },
]

const SKETCH_FILES = Array.from({ length: 13 }, (_, i) => `/sketches/${i + 1}.jpg`)

interface PlayerPhysicsRef {
  x: number
  y: number
  z: number
  vy: number
  rotY: number
  moving: boolean
  target: { x: number; z: number } | null
  keys: Record<string, boolean>
  ringTimer: number
  ringPos: { x: number; z: number }
  walkPhase: number
  jumpRequested: boolean
}

/* -------------------------------------------------------------------------- */
/* Animated Stylized Ocean + Floating Sunlit Diorama Island Terrain           */
/* -------------------------------------------------------------------------- */

function DioramaOceanAndIsland({
  onGroundClick,
}: {
  onGroundClick: (x: number, z: number) => void
}) {
  const waterRef = useRef<THREE.Mesh>(null)
  const cloudGroupRef = useRef<THREE.Group>(null)

  const waterBasePos = useMemo(() => {
    const geo = new THREE.PlaneGeometry(92, 92, 42, 42)
    geo.rotateX(-Math.PI / 2)
    return { geo, initialY: new Float32Array(geo.attributes.position.array) }
  }, [])

  useEffect(() => () => waterBasePos.geo.dispose(), [waterBasePos])

  const trees = useMemo(() => {
    const rng = createSeededRandom(7890)
    const items: Array<{ x: number; z: number; s: number; style: "pine" | "sakura" | "oak" }> = [
      { x: -8.6, z: -4.6, s: 1.05, style: "sakura" },
      { x: -7.8, z: 0.9, s: 0.92, style: "sakura" },
      { x: -5.4, z: -5.6, s: 1.0, style: "oak" },
      { x: 8.4, z: -4.2, s: 1.05, style: "pine" },
      { x: 7.4, z: 2.2, s: 0.88, style: "pine" },
      { x: 3.4, z: -6.2, s: 1.12, style: "pine" },
      { x: -1.6, z: -6.8, s: 0.96, style: "oak" },
      { x: 0.4, z: 7.8, s: 0.86, style: "pine" },
      { x: -6.8, z: 5.8, s: 0.92, style: "oak" },
      { x: 6.8, z: 6.0, s: 0.95, style: "oak" },
    ]
    // Scatter colorful meadow blossoms around clear spots
    const flowers: Array<{ x: number; z: number; col: string; s: number }> = []
    const fColors = ["#fef08a", "#f472b6", "#ffffff", "#fb923c", "#a78bfa"]
    for (let i = 0; i < 64; i++) {
      const a = rng() * Math.PI * 2
      const r = 1.6 + rng() * 8.2
      const fx = Math.cos(a) * r
      const fz = Math.sin(a) * r
      if (LANDMARKS.some((l) => Math.hypot(fx - l.x, fz - l.z) < 2.2)) continue
      flowers.push({ x: fx, z: fz, col: fColors[Math.floor(rng() * fColors.length)], s: 0.14 + rng() * 0.08 })
    }
    const rocks: Array<{ x: number; z: number; s: number; ry: number }> = [
      { x: -9.4, z: 2.8, s: 0.72, ry: 0.4 },
      { x: 9.2, z: -0.6, s: 0.68, ry: 1.2 },
      { x: -1.6, z: 8.6, s: 0.55, ry: 0.9 },
      { x: 5.2, z: -6.8, s: 0.8, ry: 2.1 },
      { x: -4.2, z: -6.6, s: 0.58, ry: 0.2 },
    ]
    return { items, flowers, rocks }
  }, [])

  // Stone cobble path segments connecting Home Cabin to all 4 outer zones
  const cobbleStones = useMemo(() => {
    const stones: Array<{ x: number; z: number; r: number }> = []
    const targets = LANDMARKS.slice(1)
    targets.forEach((lm) => {
      const steps = 8
      for (let i = 1; i < steps; i++) {
        const k = i / steps
        stones.push({
          x: THREE.MathUtils.lerp(0, lm.x, k) + Math.sin(k * Math.PI * 2) * 0.3,
          z: THREE.MathUtils.lerp(0.8, lm.z, k),
          r: 0.32 + (i % 2) * 0.09,
        })
      }
    })
    return stones
  }, [])

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime()
    // Rippling water waves via ref geometry to satisfy React Compiler immutability rules
    const waterMesh = waterRef.current
    if (waterMesh) {
      const geo = waterMesh.geometry as THREE.PlaneGeometry
      const attr = geo.attributes.position as THREE.BufferAttribute
      const init = waterBasePos.initialY
      for (let i = 0; i < attr.count; i++) {
        const ix = init[i * 3]
        const iz = init[i * 3 + 2]
        const wave = Math.sin(ix * 0.26 + t * 1.4) * 0.14 + Math.cos(iz * 0.24 - t * 1.1) * 0.14
        attr.setY(i, wave - 0.62)
      }
      attr.needsUpdate = true
      geo.computeVertexNormals()
    }

    // Soft floating low-poly clouds drifting above the island
    if (cloudGroupRef.current) {
      cloudGroupRef.current.children.forEach((child, idx) => {
        child.position.x += delta * (0.28 + (idx % 3) * 0.12)
        if (child.position.x > 26) child.position.x = -26
      })
    }
  })

  return (
    <group>
      {/* Rippling Turquoise Coastal Ocean */}
      <mesh ref={waterRef} geometry={waterBasePos.geo} receiveShadow>
        <meshStandardMaterial color="#1ea7c9" roughness={0.22} metalness={0.18} flatShading />
      </mesh>

      {/* White Foam Shoreline Collar */}
      <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[11.1, 12.1, 48]} />
        <meshBasicMaterial color="#e0f7ff" transparent opacity={0.62} />
      </mesh>

      {/* Warm Sandy Beach Rim & Deep Terracotta Cliff Base */}
      <mesh position={[0, -0.55, 0]} receiveShadow>
        <cylinderGeometry args={[11.3, 9.6, 1.35, 32]} />
        <meshStandardMaterial color="#e7c68c" roughness={0.92} />
      </mesh>
      <mesh position={[0, -2.0, 0]} receiveShadow>
        <cylinderGeometry args={[9.8, 6.2, 2.2, 24]} />
        <meshStandardMaterial color="#9e6d50" roughness={0.96} flatShading />
      </mesh>

      {/* Clickable Main Lush Emerald Grass Plateau */}
      <mesh
        position={[0, -0.05, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation()
          onGroundClick(e.point.x, e.point.z)
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer"
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto"
        }}
      >
        <cylinderGeometry args={[10.8, 11.1, 0.36, 36]} />
        <meshStandardMaterial color="#4ca64c" roughness={0.88} />
      </mesh>

      {/* Slightly Raised Scenic Grass Knoll Behind Cabin */}
      <mesh position={[0, 0.14, -4.6]} receiveShadow>
        <cylinderGeometry args={[6.2, 7.6, 0.34, 24]} />
        <meshStandardMaterial color="#58b354" roughness={0.88} />
      </mesh>

      {/* Central Sunlit Cobblestone Spawn Plaza */}
      <mesh position={[0, 0.145, 0.8]} receiveShadow>
        <cylinderGeometry args={[2.0, 2.15, 0.04, 20]} />
        <meshStandardMaterial color="#dcd5c6" roughness={0.9} />
      </mesh>

      {/* Stepping Stone Paths Radiating to Every Landmark */}
      {cobbleStones.map((st, idx) => (
        <mesh key={idx} position={[st.x, 0.145, st.z]} receiveShadow>
          <cylinderGeometry args={[st.r, st.r * 1.08, 0.04, 8]} />
          <meshStandardMaterial color={idx % 2 === 0 ? "#d6cfc0" : "#c7bfae"} roughness={0.92} />
        </mesh>
      ))}

      {/* Stylized Lush Trees (Pine, Sakura Blossom, Golden Oak) */}
      {trees.items.map((tr, idx) => (
        <group key={idx} position={[tr.x, 0.12, tr.z]} scale={tr.s}>
          <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.16, 0.25, 1.8, 7]} />
            <meshStandardMaterial color="#6b442a" roughness={0.94} />
          </mesh>
          {tr.style === "pine" ? (
            <>
              <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
                <coneGeometry args={[1.15, 1.6, 7]} />
                <meshStandardMaterial color="#1f6b41" roughness={0.85} flatShading />
              </mesh>
              <mesh position={[0, 2.65, 0]} castShadow receiveShadow>
                <coneGeometry args={[0.88, 1.45, 7]} />
                <meshStandardMaterial color="#2a824e" roughness={0.85} flatShading />
              </mesh>
              <mesh position={[0, 3.4, 0]} castShadow receiveShadow>
                <coneGeometry args={[0.56, 1.2, 7]} />
                <meshStandardMaterial color="#389c5f" roughness={0.85} flatShading />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, 2.15, 0]} castShadow receiveShadow>
                <dodecahedronGeometry args={[1.05, 1]} />
                <meshStandardMaterial
                  color={tr.style === "sakura" ? "#f9a8d4" : "#f59e0b"}
                  roughness={0.82}
                  flatShading
                />
              </mesh>
              <mesh position={[0.62, 1.85, 0.3]} castShadow receiveShadow>
                <dodecahedronGeometry args={[0.68, 1]} />
                <meshStandardMaterial
                  color={tr.style === "sakura" ? "#fbcfe8" : "#fbbf24"}
                  roughness={0.82}
                  flatShading
                />
              </mesh>
              <mesh position={[-0.58, 1.9, -0.35]} castShadow receiveShadow>
                <dodecahedronGeometry args={[0.65, 1]} />
                <meshStandardMaterial
                  color={tr.style === "sakura" ? "#f472b6" : "#d97706"}
                  roughness={0.82}
                  flatShading
                />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* Grounded Mossy Limestone Boulders */}
      {trees.rocks.map((rk, i) => (
        <mesh key={i} position={[rk.x, 0.32, rk.z]} rotation={[0.2, rk.ry, 0.1]} castShadow receiveShadow>
          <dodecahedronGeometry args={[rk.s, 0]} />
          <meshStandardMaterial color="#8e949f" roughness={0.92} flatShading />
        </mesh>
      ))}

      {/* Colorful Island Wildflowers */}
      {trees.flowers.map((fl, i) => (
        <mesh key={i} position={[fl.x, 0.22, fl.z]}>
          <dodecahedronGeometry args={[fl.s, 0]} />
          <meshStandardMaterial color={fl.col} roughness={0.7} />
        </mesh>
      ))}

      {/* Fluffy Drifting Daytime Clouds */}
      <group ref={cloudGroupRef}>
        {[
          [-16, 7.6, -12, 1.1],
          [8, 8.8, -14, 1.3],
          [-4, 9.4, -18, 1.0],
          [18, 7.2, -9, 0.9],
        ].map(([cx, cy, cz, sc], idx) => (
          <group key={idx} position={[cx, cy, cz]} scale={sc}>
            <mesh>
              <dodecahedronGeometry args={[1.3, 1]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} flatShading />
            </mesh>
            <mesh position={[1.1, -0.25, 0.1]}>
              <dodecahedronGeometry args={[0.95, 1]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.95} flatShading />
            </mesh>
            <mesh position={[-1.05, -0.3, -0.1]}>
              <dodecahedronGeometry args={[0.9, 1]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.95} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/* The 5 Animated Interactive 3D RPG Landmarks                                */
/* -------------------------------------------------------------------------- */

function IslandLandmarks({
  activeId,
  visited,
  sketchIndex,
  coffeeTrigger,
  onSelectLandmark,
}: {
  activeId: LandmarkId | null
  visited: Set<LandmarkId>
  sketchIndex: number
  coffeeTrigger: number
  onSelectLandmark: (id: LandmarkId) => void
}) {
  const avatarTex = useLocalTexture(portfolioData.personal.avatar)
  const sketchTex = useLocalTexture(SKETCH_FILES[sketchIndex % SKETCH_FILES.length])

  const gearRef = useRef<THREE.Mesh>(null)
  const holoRef = useRef<THREE.Mesh>(null)
  const crystalRef = useRef<THREE.Mesh>(null)
  const flameRef = useRef<THREE.Mesh>(null)
  const smokeRefs = useRef<Array<THREE.Mesh | null>>([])
  const steamRefs = useRef<Array<THREE.Mesh | null>>([])
  const buffBurstRef = useRef<THREE.Mesh>(null)
  const buffLifeRef = useRef(0)

  useEffect(() => {
    if (coffeeTrigger > 0) buffLifeRef.current = 1
  }, [coffeeTrigger])

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime()

    if (gearRef.current) gearRef.current.rotation.z += delta * 1.1
    if (holoRef.current) {
      holoRef.current.rotation.y += delta * 1.4
      holoRef.current.position.y = 3.55 + Math.sin(t * 2.5) * 0.16
    }
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 1.2
      crystalRef.current.position.y = 2.65 + Math.sin(t * 2.2) * 0.18
    }
    if (flameRef.current) {
      flameRef.current.scale.set(1 + Math.sin(t * 10) * 0.15, 1 + Math.cos(t * 13) * 0.25, 1)
    }

    // Rising cozy chimney smoke puffs from Home Cabin
    smokeRefs.current.forEach((m, i) => {
      if (!m) return
      const phase = ((t * 0.55 + i * 0.34) % 1)
      m.position.y = 3.4 + phase * 2.1
      m.position.x = 0.85 + Math.sin(phase * 4 + i) * 0.25
      m.scale.setScalar(0.18 + phase * 0.34)
      const mat = m.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - phase) * 0.65
    })

    // Rising hot espresso steam puffs
    steamRefs.current.forEach((m, i) => {
      if (!m) return
      const phase = ((t * 0.85 + i * 0.5) % 1)
      m.position.y = 1.65 + phase * 1.0
      m.scale.setScalar(0.1 + phase * 0.18)
      const mat = m.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - phase) * 0.72
    })

    // Coffee buff radial ring burst
    if (buffBurstRef.current) {
      if (buffLifeRef.current > 0) {
        buffLifeRef.current = Math.max(0, buffLifeRef.current - delta * 1.4)
        buffBurstRef.current.visible = true
        const p = 1 - buffLifeRef.current
        buffBurstRef.current.scale.setScalar(1 + p * 2.6)
        const mat = buffBurstRef.current.material as THREE.MeshBasicMaterial
        mat.opacity = buffLifeRef.current * 0.9
      } else {
        buffBurstRef.current.visible = false
      }
    }
  })

  const clickProps = (id: LandmarkId) => ({
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      onSelectLandmark(id)
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      document.body.style.cursor = "pointer"
    },
    onPointerOut: () => {
      document.body.style.cursor = "auto"
    },
  })

  return (
    <group>
      {/* Beacon Hover Ring on Ground under Each Landmark */}
      {LANDMARKS.map((lm) => {
        const isCurrent = activeId === lm.id
        const isDone = visited.has(lm.id)
        return (
          <mesh key={lm.id} position={[lm.x, 0.17, lm.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.45, 1.72, 32]} />
            <meshBasicMaterial
              color={isCurrent ? "#ffffff" : isDone ? "#22c55e" : lm.color}
              transparent
              opacity={isCurrent ? 0.95 : 0.62}
            />
          </mesh>
        )
      })}

      {/* 1. HOME CABIN (Identity & Bio) */}
      <group position={[0, 0.13, -1.8]} {...clickProps("cabin")}>
        {/* Timber Walls */}
        <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 1.85, 2.1]} />
          <meshStandardMaterial color="#f5e6cf" roughness={0.85} />
        </mesh>
        {/* Terracotta Pitched Roof */}
        <mesh position={[0, 2.38, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
          <coneGeometry args={[2.25, 1.35, 4]} />
          <meshStandardMaterial color="#e04f3e" roughness={0.75} flatShading />
        </mesh>
        {/* Chimney + Rising Smoke */}
        <mesh position={[0.85, 2.8, -0.35]} castShadow>
          <boxGeometry args={[0.42, 0.95, 0.42]} />
          <meshStandardMaterial color="#78716c" roughness={0.95} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              smokeRefs.current[i] = el
            }}
            position={[0.85, 3.4, -0.35]}
          >
            <dodecahedronGeometry args={[0.35, 0]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
          </mesh>
        ))}
        {/* Door & Glowing Windows */}
        <mesh position={[0, 0.62, 1.06]} castShadow>
          <boxGeometry args={[0.68, 1.15, 0.08]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.88} />
        </mesh>
        <mesh position={[-0.78, 1.12, 1.06]}>
          <boxGeometry args={[0.48, 0.48, 0.06]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0.78, 1.12, 1.06]}>
          <boxGeometry args={[0.48, 0.48, 0.06]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.1} />
        </mesh>
        {/* Framed Portrait Outside Front Porch */}
        <group position={[1.75, 0.85, 0.9]} rotation={[0, -0.35, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.92, 1.1, 0.08]} />
            <meshStandardMaterial color="#18181b" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[0.78, 0.94]} />
            <meshStandardMaterial map={avatarTex} color={avatarTex ? "#ffffff" : "#e5e7eb"} />
          </mesh>
        </group>
      </group>

      {/* 2. BUILD FORGE TOWER (Shipped Projects) */}
      <group position={[6.4, 0.13, -1.4]} {...clickProps("forge")}>
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.7, 2.5]} />
          <meshStandardMaterial color="#312e81" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.85, 1.8, 1.85]} />
          <meshStandardMaterial color="#4338ca" roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.7, 0]} castShadow>
          <boxGeometry args={[2.15, 0.32, 2.15]} />
          <meshStandardMaterial color="#1e1b4b" roughness={0.5} />
        </mesh>
        {/* Spinning Brass Gear Emblem */}
        <mesh ref={gearRef} position={[0, 1.65, 1.0]} castShadow>
          <torusGeometry args={[0.48, 0.12, 8, 8]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Floating Holographic Build Cube */}
        <mesh ref={holoRef} position={[0, 3.55, 0]} castShadow>
          <octahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.4} metalness={0.3} roughness={0.2} />
        </mesh>
      </group>

      {/* 3. SKETCH GROVE EASEL (Live Art Gallery) */}
      <group position={[-6.2, 0.13, -2.0]} rotation={[0, 0.45, 0]} {...clickProps("easel")}>
        {/* Tripod Easel Frame */}
        <mesh position={[-0.65, 1.0, 0]} rotation={[0, 0, -0.18]} castShadow>
          <boxGeometry args={[0.12, 2.2, 0.12]} />
          <meshStandardMaterial color="#6b442a" roughness={0.9} />
        </mesh>
        <mesh position={[0.65, 1.0, 0]} rotation={[0, 0, 0.18]} castShadow>
          <boxGeometry args={[0.12, 2.2, 0.12]} />
          <meshStandardMaterial color="#6b442a" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.0, -0.55]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.12, 2.2, 0.12]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.9} />
        </mesh>
        {/* Framed Real Sketch Canvas */}
        <mesh position={[0, 1.55, 0.16]} rotation={[-0.14, 0, 0]} castShadow>
          <boxGeometry args={[1.65, 2.1, 0.08]} />
          <meshStandardMaterial color="#18181b" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.55, 0.21]} rotation={[-0.14, 0, 0]}>
          <planeGeometry args={[1.48, 1.92]} />
          <meshStandardMaterial map={sketchTex} color={sketchTex ? "#ffffff" : "#f5f5f4"} />
        </mesh>
      </group>

      {/* 4. SCHOLAR ARCH SHRINE (Education & ML Credentials) */}
      <group position={[-3.2, 0.13, 5.4]} rotation={[0, 0.25, 0]} {...clickProps("shrine")}>
        <mesh position={[0, 0.18, 0]} receiveShadow castShadow>
          <boxGeometry args={[2.9, 0.3, 1.9]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
        </mesh>
        <mesh position={[-1.0, 1.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.28, 2.35, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.68} />
        </mesh>
        <mesh position={[1.0, 1.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.28, 2.35, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.68} />
        </mesh>
        <mesh position={[0, 2.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.85, 0.38, 0.85]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
        </mesh>
        {/* Levitating Scholar Crystal */}
        <mesh ref={crystalRef} position={[0, 2.65, 0.9]}>
          <octahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* 5. COFFEE CAMPFIRE (Philosophy, Stats & Caffeine Buff!) */}
      <group position={[3.8, 0.13, 5.2]} {...clickProps("campfire")}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(a) * 0.65, 0.14, Math.sin(a) * 0.65]} castShadow>
              <dodecahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial color="#64748b" roughness={0.95} />
            </mesh>
          )
        })}
        <mesh ref={flameRef} position={[0, 0.48, 0]}>
          <coneGeometry args={[0.3, 0.88, 6]} />
          <meshBasicMaterial color="#f97316" />
        </mesh>
        <pointLight position={[0, 1.2, 0]} color="#fb923c" intensity={10} distance={8} />

        {/* Giant Cozy Espresso Mug Stump */}
        <group position={[1.25, 0, -0.4]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.48, 0.54, 0.84, 10]} />
            <meshStandardMaterial color="#784f32" roughness={0.92} />
          </mesh>
          <mesh position={[0, 1.15, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.34, 0.68, 16]} />
            <meshStandardMaterial color="#fafaf9" roughness={0.3} />
          </mesh>
          <mesh position={[0.38, 1.15, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.18, 0.05, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#fafaf9" roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.32, 16]} />
            <meshStandardMaterial color="#451a03" roughness={0.2} />
          </mesh>
          {[0, 1].map((i) => (
            <mesh
              key={i}
              ref={(el) => {
                steamRefs.current[i] = el
              }}
              position={[0, 1.65, 0]}
            >
              <sphereGeometry args={[0.2, 8, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.65} />
            </mesh>
          ))}
        </group>

        {/* Radial Golden Burst on Drinking Coffee */}
        <mesh ref={buffBurstRef} visible={false} position={[1.25, 1.2, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45, 0.65, 24]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0} />
        </mesh>
      </group>
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/* Playable Articulated 3D Character Avatar (Walk, Turn, Idle Breath, Jump)   */
/* -------------------------------------------------------------------------- */

function PlayableAvatar({
  physRef,
  onArriveLandmark,
}: {
  physRef: React.MutableRefObject<PlayerPhysicsRef>
  onArriveLandmark: (id: LandmarkId | null) => void
}) {
  const charRef = useRef<THREE.Group>(null)
  const bodyRef = useRef<THREE.Group>(null)
  const leftLegRef = useRef<THREE.Mesh>(null)
  const rightLegRef = useRef<THREE.Mesh>(null)
  const leftArmRef = useRef<THREE.Mesh>(null)
  const rightArmRef = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const lastLandmarkRef = useRef<LandmarkId | null>(null)

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta)
    const p = physRef.current
    const speed = 5.6

    let dx = 0
    let dz = 0
    if (p.keys.w || p.keys.arrowup) dz -= 1
    if (p.keys.s || p.keys.arrowdown) dz += 1
    if (p.keys.a || p.keys.arrowleft) dx -= 1
    if (p.keys.d || p.keys.arrowright) dx += 1

    if (dx !== 0 || dz !== 0) {
      // Manual keyboard takes priority over click-target
      p.target = null
      const len = Math.hypot(dx, dz)
      dx /= len
      dz /= len
      p.moving = true
    } else if (p.target) {
      const tx = p.target.x - p.x
      const tz = p.target.z - p.z
      const d = Math.hypot(tx, tz)
      if (d > 0.25) {
        dx = tx / d
        dz = tz / d
        p.moving = true
      } else {
        p.target = null
        p.moving = false
      }
    } else {
      p.moving = false
    }

    if (p.moving) {
      const nx = p.x + dx * speed * dt
      const nz = p.z + dz * speed * dt
      // Keep character safely on the circular emerald plateau
      const r = Math.hypot(nx, nz)
      if (r < 9.8) {
        p.x = nx
        p.z = nz
      } else {
        p.x = (nx / r) * 9.8
        p.z = (nz / r) * 9.8
        p.target = null
      }
      const targetAngle = Math.atan2(dx, dz)
      let diff = targetAngle - p.rotY
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      p.rotY += diff * Math.min(1, dt * 12)
      p.walkPhase += dt * 13
    } else {
      p.walkPhase += dt * 2.2
    }

    // Springy Jump Physics
    if (p.jumpRequested && p.y <= 0.001) {
      p.vy = 6.2
      p.jumpRequested = false
    }
    p.vy -= 18 * dt
    p.y += p.vy * dt
    if (p.y < 0) {
      p.y = 0
      p.vy = 0
    }

    // Animate Limbs
    if (charRef.current) {
      charRef.current.position.set(p.x, 0.14 + p.y, p.z)
      charRef.current.rotation.y = p.rotY
    }
    const swing = p.moving ? Math.sin(p.walkPhase) * 0.65 : 0
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing
    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.8
    if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.8
    if (bodyRef.current) {
      bodyRef.current.position.y = p.moving
        ? Math.abs(Math.sin(p.walkPhase)) * 0.1
        : Math.sin(p.walkPhase) * 0.03
    }

    // Smooth Isometric Follow Camera framing the lively island
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, p.x * 0.62 + 6.5, 0.06)
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, p.z * 0.62 + 12.8, 0.06)
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, 10.6, 0.06)
    state.camera.lookAt(p.x * 0.5, 0.8, p.z * 0.5 - 0.5)

    // Expanding ground click target ring
    if (ringRef.current) {
      if (p.ringTimer > 0) {
        p.ringTimer = Math.max(0, p.ringTimer - dt * 2.2)
        ringRef.current.visible = true
        ringRef.current.position.set(p.ringPos.x, 0.18, p.ringPos.z)
        const sc = 1 + (1 - p.ringTimer) * 1.8
        ringRef.current.scale.setScalar(sc)
        ;(ringRef.current.material as THREE.MeshBasicMaterial).opacity = p.ringTimer * 0.85
      } else {
        ringRef.current.visible = false
      }
    }

    // Landmark proximity discovery trigger
    let closest: LandmarkId | null = null
    let bestD = Infinity
    for (const lm of LANDMARKS) {
      const d = Math.hypot(p.x - lm.x, p.z - lm.z)
      if (d < lm.stopRadius && d < bestD) {
        bestD = d
        closest = lm.id
      }
    }
    if (closest !== lastLandmarkRef.current) {
      lastLandmarkRef.current = closest
      onArriveLandmark(closest)
    }
  })

  return (
    <>
      <group ref={charRef} position={[0, 0.14, 1.4]}>
        <group ref={bodyRef}>
          {/* Legs / Sneakers */}
          <mesh ref={leftLegRef} position={[-0.16, 0.38, 0]} castShadow>
            <boxGeometry args={[0.2, 0.54, 0.22]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          <mesh ref={rightLegRef} position={[0.16, 0.38, 0]} castShadow>
            <boxGeometry args={[0.2, 0.54, 0.22]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>

          {/* Coral/Vermilion Hoodie Torso */}
          <mesh position={[0, 0.94, 0]} castShadow>
            <boxGeometry args={[0.58, 0.68, 0.36]} />
            <meshStandardMaterial color="#ef4444" roughness={0.68} />
          </mesh>

          {/* Explorer Backpack */}
          <mesh position={[0, 0.95, -0.26]} castShadow>
            <boxGeometry args={[0.42, 0.5, 0.2]} />
            <meshStandardMaterial color="#b45309" roughness={0.85} />
          </mesh>

          {/* Arms */}
          <mesh ref={leftArmRef} position={[-0.38, 0.94, 0]} castShadow>
            <boxGeometry args={[0.16, 0.56, 0.18]} />
            <meshStandardMaterial color="#dc2626" roughness={0.72} />
          </mesh>
          <mesh ref={rightArmRef} position={[0.38, 0.94, 0]} castShadow>
            <boxGeometry args={[0.16, 0.56, 0.18]} />
            <meshStandardMaterial color="#dc2626" roughness={0.72} />
          </mesh>

          {/* Head & Hair */}
          <mesh position={[0, 1.56, 0]} castShadow>
            <boxGeometry args={[0.52, 0.5, 0.48]} />
            <meshStandardMaterial color="#fed7aa" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.84, -0.02]} castShadow>
            <boxGeometry args={[0.56, 0.2, 0.52]} />
            <meshStandardMaterial color="#18181b" roughness={0.88} />
          </mesh>
          {/* Eyes */}
          <mesh position={[-0.12, 1.56, 0.245]}>
            <boxGeometry args={[0.07, 0.08, 0.02]} />
            <meshBasicMaterial color="#09090b" />
          </mesh>
          <mesh position={[0.12, 1.56, 0.245]}>
            <boxGeometry args={[0.07, 0.08, 0.02]} />
            <meshBasicMaterial color="#09090b" />
          </mesh>
        </group>
      </group>

      {/* Expanding Ground Click-to-Walk Ripple */}
      <mesh ref={ringRef} visible={false} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.25, 0.36, 24]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </mesh>
    </>
  )
}

class IslandBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#38bdf8] text-slate-950 font-semibold">
          WebGL 3D RPG world unavailable on this device.
        </div>
      )
    }
    return this.props.children
  }
}

export function AboutContent() {
  const [activeLandmark, setActiveLandmark] = useState<LandmarkId | null>("cabin")
  const [panelDismissed, setPanelDismissed] = useState(false)
  const [visited, setVisited] = useState<Set<LandmarkId>>(() => new Set(["cabin"]))
  const [sketchIndex, setSketchIndex] = useState(0)
  const [coffeeCount, setCoffeeCount] = useState(portfolioData.stats.coffeeConsumed)
  const [coffeeTrigger, setCoffeeTrigger] = useState(0)
  const [soundOn, setSoundOn] = useState(true)

  const physRef = useRef<PlayerPhysicsRef>({
    x: 0,
    y: 0,
    z: 1.4,
    vy: 0,
    rotY: Math.PI,
    moving: false,
    target: null,
    keys: {},
    ringTimer: 0,
    ringPos: { x: 0, z: 0 },
    walkPhase: 0,
    jumpRequested: false,
  })

  // Keyboard WASD / Arrow Keys / Space Jump listeners
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea")) return
      const key = e.key.toLowerCase()
      physRef.current.keys[key] = true
      if (e.code === "Space") {
        e.preventDefault()
        physRef.current.jumpRequested = true
      }
    }
    const onUp = (e: KeyboardEvent) => {
      physRef.current.keys[e.key.toLowerCase()] = false
    }
    window.addEventListener("keydown", onDown)
    window.addEventListener("keyup", onUp)
    return () => {
      window.removeEventListener("keydown", onDown)
      window.removeEventListener("keyup", onUp)
    }
  }, [])

  const walkToPoint = useCallback((x: number, z: number) => {
    physRef.current.target = { x, z }
    physRef.current.ringPos = { x, z }
    physRef.current.ringTimer = 1
  }, [])

  const walkToLandmark = useCallback(
    (id: LandmarkId) => {
      const lm = LANDMARKS.find((l) => l.id === id)
      if (!lm) return
      // Walk to the accessible front side of each building
      const offsetZ = id === "shrine" || id === "campfire" ? -1.4 : 1.7
      walkToPoint(lm.x, lm.z + offsetZ)
      setActiveLandmark(id)
      setPanelDismissed(false)
    },
    [walkToPoint]
  )

  const handleArrive = useCallback(
    (id: LandmarkId | null) => {
      if (!id) return
      setActiveLandmark(id)
      setPanelDismissed(false)
      setVisited((prev) => {
        if (prev.has(id)) return prev
        const next = new Set(prev)
        next.add(id)
        if (soundOn) synthAudio.playChime([523.25, 659.25, 783.99])
        return next
      })
    },
    [soundOn]
  )

  const drinkCoffee = () => {
    setCoffeeCount((c) => c + 1)
    setCoffeeTrigger((n) => n + 1)
    if (soundOn) synthAudio.playChime([440, 554.37, 659.25, 880])
  }

  const questXP = visited.size * 20

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#4299e1] text-white select-none">
      {/* Vivid Sunlit 3D Isometric RPG Island */}
      <div className="absolute inset-0 z-0">
        <IslandBoundary>
          <Canvas shadows="soft" dpr={[1, 2]} camera={{ position: [6.5, 10.6, 12.8], fov: 44 }}>
            <color attach="background" args={["#5cb8ec"]} />
            <fog attach="fog" args={["#a6daf6", 28, 76]} />

            <hemisphereLight args={["#e0f2fe", "#4d7c0f", 0.95]} />
            <directionalLight
              castShadow
              position={[16, 24, 14]}
              intensity={2.4}
              color="#fffbeb"
              shadow-mapSize={[2048, 2048]}
              shadow-bias={-0.0004}
              shadow-camera-left={-18}
              shadow-camera-right={18}
              shadow-camera-top={18}
              shadow-camera-bottom={-18}
              shadow-camera-near={4}
              shadow-camera-far={62}
            />

            <DioramaOceanAndIsland onGroundClick={walkToPoint} />
            <IslandLandmarks
              activeId={activeLandmark}
              visited={visited}
              sketchIndex={sketchIndex}
              coffeeTrigger={coffeeTrigger}
              onSelectLandmark={walkToLandmark}
            />
            <PlayableAvatar physRef={physRef} onArriveLandmark={handleArrive} />
          </Canvas>
        </IslandBoundary>
      </div>

      {/* Top-Left Crisp Indie RPG Player Status HUD */}
      <header className="pointer-events-auto fixed top-4 left-4 sm:top-5 sm:left-6 z-30 flex items-center gap-3 bg-[#0f172a]/85 backdrop-blur-md border-2 border-white/85 px-4 py-2.5 shadow-[5px_5px_0px_rgba(15,23,42,0.55)]">
        <img
          src={portfolioData.personal.avatar}
          alt={portfolioData.personal.name}
          className="h-10 w-10 object-cover border border-white/70"
        />
        <div className="space-y-1 min-w-[140px]">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-extrabold uppercase tracking-[0.12em] text-white">
              Abhishek
            </span>
            <span className="text-[10px] font-mono font-bold text-[#fbbf24]">LVL 19</span>
          </div>
          <div className="flex items-center gap-2 text-[9px] font-mono uppercase text-sky-200">
            <span>XP</span>
            <div className="h-1.5 flex-1 bg-white/20">
              <div
                style={{ width: `${questXP}%` }}
                className="h-full bg-[#38bdf8] transition-all duration-500"
              />
            </div>
            <span>{questXP}%</span>
          </div>
          <div className="flex items-center gap-2 text-[9px] font-mono uppercase text-amber-200">
            <Coffee className="h-2.5 w-2.5 text-[#fbbf24]" />
            <span>Fuel</span>
            <span className="text-white font-bold tabular-nums">
              <NumberFlow value={coffeeCount} />
            </span>
          </div>
        </div>
      </header>

      {/* Top-Right Compact Interactive Quest Log */}
      <aside className="fixed top-16 right-4 sm:right-6 z-30 bg-[#0f172a]/85 backdrop-blur-md border-2 border-white/80 p-3 shadow-[5px_5px_0px_rgba(15,23,42,0.5)] w-48 space-y-2">
        <div className="flex items-center justify-between border-b border-white/20 pb-1.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#fbbf24] inline-flex items-center gap-1">
            <Compass className="h-3 w-3" />
            Quests ({visited.size}/{LANDMARKS.length})
          </span>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? "Mute sound" : "Enable sound"}
            className="text-zinc-300 hover:text-white cursor-pointer"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </div>
        <div className="space-y-1">
          {LANDMARKS.map((lm) => {
            const done = visited.has(lm.id)
            const current = activeLandmark === lm.id
            return (
              <button
                key={lm.id}
                type="button"
                onClick={() => walkToLandmark(lm.id)}
                className={`w-full flex items-center justify-between px-2 py-1 text-left text-[11px] transition-colors cursor-pointer ${
                  current ? "bg-white text-slate-950 font-bold" : "text-stone-100 hover:bg-white/15"
                }`}
              >
                <span className="truncate">{lm.questLabel}</span>
                <span
                  style={{ color: current ? "#0f172a" : done ? "#4ade80" : lm.color }}
                  className="font-mono font-bold ml-1"
                >
                  {done ? "✓" : "→"}
                </span>
              </button>
            )
          })}
        </div>
      </aside>

      {/* Bottom-Left Controls Glyph Hint */}
      <div className="hidden md:flex fixed bottom-4 left-6 z-20 items-center gap-2 bg-[#0f172a]/75 backdrop-blur-sm px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-sky-100 border border-white/25">
        <span>WASD / Arrows Move</span>
        <span className="text-white/40">·</span>
        <span>Click Island</span>
        <span className="text-white/40">·</span>
        <span>Space Jump</span>
      </div>

      {/* Contextual RPG Landmark Dialogue Card */}
      {activeLandmark && !panelDismissed && (
        <section className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-auto md:right-6 z-30 w-[min(92vw,440px)] bg-[#faf7f0] text-slate-950 border-[3px] border-[#0f172a] shadow-[8px_8px_0px_#0f172a] p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-3 border-b-2 border-[#0f172a]/15 pb-2">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#ef4444]">
                {LANDMARKS.find((l) => l.id === activeLandmark)?.name}
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-[#0f172a]">
                {activeLandmark === "cabin" && portfolioData.personal.name}
                {activeLandmark === "forge" && "Shipped Builds Forge"}
                {activeLandmark === "easel" && "Graphite Sketchbook"}
                {activeLandmark === "shrine" && "Education & ML Lore"}
                {activeLandmark === "campfire" && "Engineering Philosophy"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPanelDismissed(true)}
              aria-label="Close dialogue"
              className="p-1 text-slate-600 hover:text-slate-950 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeLandmark === "cabin" && (
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
              {portfolioData.personal.bio}
            </p>
          )}

          {activeLandmark === "forge" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {portfolioData.projects.map((p) => (
                <a
                  key={p.id}
                  href={p.demo || p.github || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group border border-[#0f172a]/20 p-2.5 hover:bg-[#0f172a] hover:text-white transition-colors flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold truncate">{p.title}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </div>
                  <span className="text-[10px] font-mono opacity-70 mt-1">{p.category}</span>
                </a>
              ))}
            </div>
          )}

          {activeLandmark === "easel" && (
            <div className="flex items-center gap-4">
              <img
                src={SKETCH_FILES[sketchIndex % SKETCH_FILES.length]}
                alt={`Sketch ${sketchIndex + 1}`}
                className="h-24 w-20 object-cover border-2 border-[#0f172a]"
              />
              <div className="flex-1 space-y-2">
                <p className="text-xs text-slate-700 leading-snug">
                  Drawing portraits trains light, rhythm, and composition across every interface I build.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSketchIndex((i) => (i - 1 + SKETCH_FILES.length) % SKETCH_FILES.length)}
                    className="p-1.5 border border-[#0f172a] hover:bg-[#0f172a] hover:text-white cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[11px] font-mono font-bold">
                    {sketchIndex + 1} / {SKETCH_FILES.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSketchIndex((i) => (i + 1) % SKETCH_FILES.length)}
                    className="p-1.5 border border-[#0f172a] hover:bg-[#0f172a] hover:text-white cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeLandmark === "shrine" && (
            <div className="space-y-2 text-xs text-slate-800">
              {portfolioData.education.map((edu) => (
                <div key={edu.id} className="border-l-2 border-[#0ea5e9] pl-2.5">
                  <div className="font-bold text-slate-950">{edu.degree} · {edu.field}</div>
                  <div className="text-slate-600">{edu.institution} ({edu.startDate}–{edu.endDate})</div>
                </div>
              ))}
            </div>
          )}

          {activeLandmark === "campfire" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-800 leading-relaxed">
                Keep complexity under the hood, ship real prototypes early, and sweat responsiveness until interfaces feel like extensions of thought.
              </p>
              <button
                type="button"
                onClick={drinkCoffee}
                className="inline-flex items-center gap-2 bg-[#f59e0b] text-slate-950 px-4 py-2 text-xs font-mono font-extrabold uppercase tracking-[0.14em] border-2 border-[#0f172a] hover:bg-[#0f172a] hover:text-[#fbbf24] transition-colors cursor-pointer"
              >
                <Coffee className="h-3.5 w-3.5" />
                <span>Drink Coffee (+1 Buff)</span>
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
