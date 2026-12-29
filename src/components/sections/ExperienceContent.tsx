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
import gsap from "gsap"
import { motion } from "framer-motion"
import NumberFlow from "@number-flow/react"
import { ArrowDown, ArrowUp, FastForward, MapPin, Mountain, RotateCcw, Sparkles, X } from "lucide-react"
import {
  createBarkTextures,
  createBoulderGeometry,
  createFernRosetteGeometry,
  createFernTexture,
  createGrassBladeTexture,
  createGrassClumpGeometry,
  createLeafTexture,
  createMountainMath,
  createPineTierGeometry,
  createRockTextures,
  createSeededRandom,
  createSoftCircleTexture,
  createSoftCloudTexture,
  createTerrainDetailBump,
  createTrailPlaqueTexture,
  type MountainMath,
} from "@/lib/mountain-world"
import { useLocalTexture } from "@/lib/three-textures"
import portfolioData from "@/lib/portfolio-data.json"

interface TrailChapter {
  id: string
  indexLabel: string
  altitude: number
  altitudeLabel: string
  timeLabel: string
  title: string
  organization: string
  period: string
  location: string
  accent: string
  description: string
  achievements: string[]
  photos: string[]
}

function formatSpan(start?: string | null, end?: string | null, current?: boolean): string {
  const s = start ?? ""
  if (current) return s ? `${s} — Present` : "Present"
  if (end) return s ? `${s} — ${end}` : end
  return s
}

const CHAPTERS: TrailChapter[] = [
  {
    id: "stanford-ml",
    indexLabel: "01",
    altitude: 1240,
    altitudeLabel: "1,240m Base",
    timeLabel: "Golden Afternoon",
    title: portfolioData.education[1]?.field ?? "Machine Learning Specialization",
    organization: portfolioData.education[1]?.institution ?? "Stanford Online",
    period: formatSpan(portfolioData.education[1]?.startDate, portfolioData.education[1]?.endDate),
    location: "Online",
    accent: "#fbbf24",
    description: portfolioData.education[1]?.description ?? "",
    achievements: portfolioData.education[1]?.achievements ?? [],
    photos: ["/time/20242.jpg", "/time/20253.jpg"],
  },
  {
    id: "origin-human",
    indexLabel: "02",
    altitude: 2150,
    altitudeLabel: "2,150m Pines",
    timeLabel: "Late Sun",
    title: portfolioData.experience[2]?.position ?? "Human",
    organization: portfolioData.experience[2]?.company ?? "Existence",
    period: formatSpan(
      portfolioData.experience[2]?.startDate,
      portfolioData.experience[2]?.endDate,
      portfolioData.experience[2]?.current
    ),
    location: portfolioData.experience[2]?.location ?? "Earth, Milky Way",
    accent: "#34d399",
    description: portfolioData.experience[2]?.description ?? "",
    achievements: portfolioData.experience[2]?.achievements ?? [],
    photos: ["/time/20241.jpg", "/time/20251.jpg"],
  },
  {
    id: "gdsc-workforce",
    indexLabel: "03",
    altitude: 3080,
    altitudeLabel: "3,080m Meadow",
    timeLabel: "Amber Sunset",
    title: portfolioData.experience[1]?.position ?? "Workforce Member",
    organization: portfolioData.experience[1]?.company ?? "GDSC CRCE",
    period: formatSpan(
      portfolioData.experience[1]?.startDate,
      portfolioData.experience[1]?.endDate,
      portfolioData.experience[1]?.current
    ),
    location: portfolioData.experience[1]?.location ?? "Bandra, Mumbai",
    accent: "#fb923c",
    description: portfolioData.experience[1]?.description ?? "",
    achievements: portfolioData.experience[1]?.achievements ?? [],
    photos: ["/time/20241.jpg", "/time/20242.jpg"],
  },
  {
    id: "crce-degree",
    indexLabel: "04",
    altitude: 3920,
    altitudeLabel: "3,920m Ridge",
    timeLabel: "Blue Twilight",
    title: portfolioData.education[0]?.degree ?? "Bachelor of Engineering",
    organization:
      portfolioData.education[0]?.institution ??
      "Fr. Conceicao Rodrigues College of Engineering, Bandra",
    period: formatSpan(portfolioData.education[0]?.startDate, portfolioData.education[0]?.endDate),
    location: "Bandra, Mumbai",
    accent: "#a78bfa",
    description: portfolioData.education[0]?.description ?? "",
    achievements: portfolioData.education[0]?.achievements ?? [],
    photos: ["/time/d3244fe9-4ffa-42b1-9475-7b3ae6f5ea98.jpg", "/time/20252.jpg"],
  },
  {
    id: "gdsc-lead",
    indexLabel: "05",
    altitude: 4620,
    altitudeLabel: "4,620m Camp",
    timeLabel: "Starlit Dusk",
    title: portfolioData.experience[0]?.position ?? "Technical associate",
    organization: portfolioData.experience[0]?.company ?? "GDSC CRCE",
    period: formatSpan(
      portfolioData.experience[0]?.startDate,
      portfolioData.experience[0]?.endDate,
      portfolioData.experience[0]?.current
    ),
    location: portfolioData.experience[0]?.location ?? "Bandra, Mumbai",
    accent: "#38bdf8",
    description: portfolioData.experience[0]?.description ?? "",
    achievements: portfolioData.experience[0]?.achievements ?? [],
    photos: ["/time/20251.jpg", "/time/20252.jpg", "/time/20253.jpg"],
  },
]

// Progress stops: 0..4 = exact camp stations, 5 = panoramic starry sky & full-sky constellation
const STOP_COUNT = CHAPTERS.length + 1
const STOP_PROGRESS = [0, 0.2, 0.4, 0.6, 0.8, 1.0]

// Clean non-overlapping 5-star ascending arc — EVERY label sits on the opposite side of connecting vectors!
const SKY_NODES: Array<{
  x: number
  y: number
  align: "left" | "center" | "right"
  labelSide: "below" | "above"
  shortYear: string
}> = [
    { x: 11, y: 45, align: "left", labelSide: "below", shortYear: "2021" },
    { x: 33, y: 31, align: "center", labelSide: "above", shortYear: "2023" },
    { x: 49, y: 58, align: "center", labelSide: "below", shortYear: "2024" },
    { x: 66, y: 30, align: "center", labelSide: "above", shortYear: "2024" },
    { x: 84, y: 48, align: "right", labelSide: "below", shortYear: "2025" },
  ]

// Classic real-sky background constellations rendered delicately in open velvet pockets
const BG_CONSTELLATIONS: Array<{
  name: string
  pts: Array<[number, number]>
  links: Array<[number, number]>
}> = [
    {
      name: "ORION",
      pts: [[14, 72], [19, 73], [15.5, 79], [16.8, 79.4], [18.1, 79.8], [13.5, 86], [20, 86.5]],
      links: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]],
    },
    {
      name: "BIG DIPPER",
      pts: [[70, 74], [74, 72], [77.5, 73.5], [80.5, 76], [85, 76.5], [86.5, 81.5], [81.5, 82]],
      links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    },
    {
      name: "CASSIOPEIA",
      pts: [[44, 15], [46.5, 19.5], [49.5, 16.5], [52.5, 20.5], [55.5, 16]],
      links: [[0, 1], [1, 2], [2, 3], [3, 4]],
    },
    {
      name: "CYGNUS",
      pts: [[27, 68], [30, 74], [33, 81], [26, 77], [34, 71]],
      links: [[0, 1], [1, 2], [3, 1], [1, 4]],
    },
  ]

const skyVertexShader = `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const skyFragmentShader = `
  uniform float uProgress;
  uniform float uTime;
  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = clamp(dir.y, 0.0, 1.0);

    vec3 dayZenith = vec3(0.08, 0.34, 0.68);
    vec3 dayHoriz  = vec3(0.96, 0.80, 0.58);
    vec3 sunZenith = vec3(0.14, 0.14, 0.38);
    vec3 sunHoriz  = vec3(0.98, 0.42, 0.22);
    vec3 twiZenith = vec3(0.04, 0.06, 0.20);
    vec3 twiHoriz  = vec3(0.30, 0.20, 0.48);
    vec3 ngtZenith = vec3(0.008, 0.011, 0.036);
    vec3 ngtHoriz  = vec3(0.022, 0.038, 0.115);

    vec3 zenith;
    vec3 horiz;
    if (uProgress < 0.32) {
      float k = smoothstep(0.0, 0.32, uProgress);
      zenith = mix(dayZenith, sunZenith, k);
      horiz  = mix(dayHoriz, sunHoriz, k);
    } else if (uProgress < 0.64) {
      float k = smoothstep(0.32, 0.64, uProgress);
      zenith = mix(sunZenith, twiZenith, k);
      horiz  = mix(sunHoriz, twiHoriz, k);
    } else {
      float k = smoothstep(0.64, 0.96, uProgress);
      zenith = mix(twiZenith, ngtZenith, k);
      horiz  = mix(twiHoriz, ngtHoriz, k);
    }

    vec3 col = mix(horiz, zenith, pow(elev, 0.52));

    // Descending golden sun on lower climb
    vec3 sunDir = normalize(vec3(-0.42, mix(0.34, -0.2, clamp(uProgress * 1.5, 0.0, 1.0)), -0.82));
    float sunDot = max(dot(dir, sunDir), 0.0);
    float sunFade = 1.0 - smoothstep(0.38, 0.68, uProgress);
    col += vec3(1.0, 0.85, 0.55) * pow(sunDot, 12.0) * 0.46 * sunFade;
    col += vec3(1.0, 0.96, 0.82) * smoothstep(0.9965, 0.9992, sunDot) * 1.7 * sunFade;

    // Rich Velvety Midnight Milky Way Dust Lane & Subtle Royal Violet/Emerald/Rose Aurora Curtains
    float nightMask = smoothstep(0.45, 0.92, uProgress) * smoothstep(-0.08, 0.22, dir.y);
    if (nightMask > 0.001) {
      // Sweeps gracefully diagonally without washing out star text contrast
      vec3 mwAxis = normalize(vec3(0.56, 0.22, -0.80));
      float band = exp(-pow(dot(dir, mwAxis) * 4.2, 2.0));
      float n1 = noise(dir.xz * 7.2 + dir.y * 4.8);
      float n2 = noise(dir.xy * 14.0 - dir.z * 9.0);
      float dustRift = smoothstep(0.30, 0.85, n1 * 0.6 + n2 * 0.4);
      vec3 mwCol = mix(vec3(0.10, 0.14, 0.36), vec3(0.38, 0.20, 0.56), n2);
      col += mwCol * band * dustRift * nightMask * 0.42;

      float auroraMask = smoothstep(0.66, 0.98, uProgress) * smoothstep(0.18, 0.45, dir.y);
      float waveX = dir.x * 3.8 + sin(dir.z * 2.6 + uTime * 0.2) * 1.1;
      float ribbonEmerald = exp(-pow((dir.y - 0.56 - sin(waveX * 1.2 + uTime * 0.18) * 0.09) * 11.0, 2.0));
      float ribbonRose    = exp(-pow((dir.y - 0.88 - cos(waveX * 1.1 - uTime * 0.15) * 0.08) * 11.0, 2.0));
      float rays = 0.55 + 0.45 * sin(waveX * 8.0 + uTime * 0.45);
      vec3 colEmerald = mix(vec3(0.05, 0.62, 0.48), vec3(0.16, 0.34, 0.72), smoothstep(0.46, 0.72, dir.y));
      vec3 colRose    = mix(vec3(0.46, 0.16, 0.68), vec3(0.68, 0.22, 0.46), smoothstep(0.76, 0.96, dir.y));
      col += (colEmerald * ribbonEmerald * 0.82 + colRose * ribbonRose * 0.68) * rays * auroraMask * 0.32;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`

function getHorizonColor(progress: number): THREE.Color {
  const day = new THREE.Color("#d8b992")
  const sun = new THREE.Color("#c86b52")
  const twi = new THREE.Color("#3b2d5e")
  const ngt = new THREE.Color("#0c1934")
  if (progress < 0.32) return day.lerp(sun, THREE.MathUtils.smoothstep(progress, 0, 0.32))
  if (progress < 0.64) return sun.lerp(twi, THREE.MathUtils.smoothstep(progress, 0.32, 0.64))
  return twi.lerp(ngt, THREE.MathUtils.smoothstep(progress, 0.64, 0.96))
}

function SummitSkyObjects({ progressRef }: { progressRef: React.MutableRefObject<{ t: number }> }) {
  const pointsRef = useRef<THREE.Points>(null)
  const heroStarsRef = useRef<THREE.Points>(null)
  const shootRef = useRef<THREE.Mesh>(null)
  const shootRefB = useRef<THREE.Mesh>(null)
  const moonRef = useRef<THREE.Group>(null)

  const shootA = useRef({ active: false, timer: 1.5, life: 0, start: new THREE.Vector3(), dir: new THREE.Vector3() })
  const shootB = useRef({ active: false, timer: 3.4, life: 0, start: new THREE.Vector3(), dir: new THREE.Vector3() })

  const { positions, colors, heroPositions, heroColors } = useMemo(() => {
    const rng = createSeededRandom(90910)
    const count = 3400
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const palette = [
      new THREE.Color("#f8fafc"),
      new THREE.Color("#bfdbfe"),
      new THREE.Color("#fde68a"),
      new THREE.Color("#fed7aa"),
      new THREE.Color("#ddd6fe"),
    ]
    for (let i = 0; i < count; i++) {
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(rng() * 0.96 + 0.02)
      const r = 165
      pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r
      pos[i * 3 + 1] = Math.cos(phi) * r
      pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r
      const c = palette[Math.floor(rng() * palette.length)]
      const b = 0.28 + Math.pow(rng(), 2.2) * 0.72
      col[i * 3] = c.r * b
      col[i * 3 + 1] = c.g * b
      col[i * 3 + 2] = c.b * b
    }

    const hCount = 150
    const hPos = new Float32Array(hCount * 3)
    const hCol = new Float32Array(hCount * 3)
    for (let i = 0; i < hCount; i++) {
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(rng() * 0.94 + 0.03)
      const r = 158
      hPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r
      hPos[i * 3 + 1] = Math.cos(phi) * r
      hPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r
      const c = palette[Math.floor(rng() * palette.length)]
      hCol[i * 3] = c.r
      hCol[i * 3 + 1] = c.g
      hCol[i * 3 + 2] = c.b
    }

    return { positions: pos, colors: col, heroPositions: hPos, heroColors: hCol }
  }, [])

  // Luminous glowing crescent moon CanvasTexture (zero flat grey sticker look!)
  const moonTex = useMemo(() => {
    const c = document.createElement("canvas")
    c.width = 256
    c.height = 256
    const ctx = c.getContext("2d")
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256)
      const glow = ctx.createRadialGradient(128, 128, 44, 128, 128, 124)
      glow.addColorStop(0, "rgba(226, 238, 255, 0.42)")
      glow.addColorStop(0.55, "rgba(147, 197, 253, 0.14)")
      glow.addColorStop(1, "rgba(0, 0, 0, 0)")
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, 256, 256)

      // Soft silver disc
      const disc = ctx.createRadialGradient(112, 118, 10, 128, 128, 56)
      disc.addColorStop(0, "#ffffff")
      disc.addColorStop(0.75, "#e2e8f0")
      disc.addColorStop(1, "#94a3b8")
      ctx.fillStyle = disc
      ctx.beginPath()
      ctx.arc(128, 128, 56, 0, Math.PI * 2)
      ctx.fill()

      // Smooth carved crescent shadow terminator
      ctx.globalCompositeOperation = "destination-out"
      ctx.beginPath()
      ctx.arc(150, 116, 48, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalCompositeOperation = "source-over"
    }
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])

  const starTex = useMemo(() => createSoftCircleTexture(), [])

  useEffect(
    () => () => {
      moonTex.dispose()
      starTex.dispose()
    },
    [moonTex, starTex]
  )

  useFrame((state, delta) => {
    const p = progressRef.current.t
    const vis = THREE.MathUtils.smoothstep(p, 0.34, 0.85)
    const t = state.clock.getElapsedTime()

    if (pointsRef.current) {
      pointsRef.current.position.copy(state.camera.position)
      pointsRef.current.rotation.y += delta * 0.006
      const mat = pointsRef.current.material as THREE.PointsMaterial
      mat.opacity = vis * 0.88
    }

    if (heroStarsRef.current) {
      heroStarsRef.current.position.copy(state.camera.position)
      heroStarsRef.current.rotation.y += delta * 0.006
      const mat = heroStarsRef.current.material as THREE.PointsMaterial
      mat.opacity = vis * (0.85 + Math.sin(t * 2.2) * 0.12)
    }

    if (moonRef.current) {
      const mVis = THREE.MathUtils.smoothstep(p, 0.58, 0.92)
      moonRef.current.visible = mVis > 0.01
      moonRef.current.position.set(
        state.camera.position.x + 48,
        state.camera.position.y + 84 + (1 - mVis) * 8,
        state.camera.position.z - 46
      )
      moonRef.current.lookAt(state.camera.position)
    }

    const updateMeteor = (
      mesh: THREE.Mesh | null,
      st: typeof shootA.current,
      seedOffset: number
    ) => {
      if (!mesh) return
      if (p < 0.62) {
        mesh.visible = false
        return
      }
      if (!st.active) {
        st.timer -= delta
        if (st.timer <= 0) {
          st.active = true
          st.life = 0
          const side = Math.sin(t * 5.7 + seedOffset) >= 0 ? 1 : -1
          st.start.set(
            state.camera.position.x + side * (42 + seedOffset * 8),
            state.camera.position.y + 96,
            state.camera.position.z - 34 + seedOffset * 6
          )
          st.dir.set(-side * 0.92, -0.22, -0.28).normalize()
        }
        mesh.visible = false
      } else {
        st.life += delta * 1.4
        if (st.life > 1) {
          st.active = false
          st.timer = 2.6 + Math.abs(Math.sin(t * 2.3 + seedOffset)) * 2.6
          mesh.visible = false
        } else {
          mesh.visible = true
          mesh.position.copy(st.start).addScaledVector(st.dir, st.life * 84)
          mesh.lookAt(mesh.position.clone().add(st.dir))
          const mat = mesh.material as THREE.MeshBasicMaterial
          mat.opacity = Math.sin(st.life * Math.PI) * vis
        }
      }
    }

    updateMeteor(shootRef.current, shootA.current, 0)
    updateMeteor(shootRefB.current, shootB.current, 2.2)
  })

  return (
    <>
      <points ref={pointsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTex}
          size={1.05}
          vertexColors
          transparent
          opacity={0}
          alphaTest={0.01}
          blending={THREE.AdditiveBlending}
          fog={false}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      <points ref={heroStarsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[heroPositions, 3]} />
          <bufferAttribute attach="attributes-color" args={[heroColors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTex}
          size={2.75}
          vertexColors
          transparent
          opacity={0}
          alphaTest={0.01}
          blending={THREE.AdditiveBlending}
          fog={false}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      <group ref={moonRef} visible={false}>
        <mesh>
          <planeGeometry args={[28, 28]} />
          <meshBasicMaterial
            map={moonTex}
            transparent
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      <mesh ref={shootRef} visible={false}>
        <boxGeometry args={[0.14, 0.14, 10.5]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={shootRefB} visible={false}>
        <boxGeometry args={[0.12, 0.12, 8.5]} />
        <meshBasicMaterial color="#fef08a" transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  )
}

function MountainTerrainMesh({ math }: { math: MountainMath }) {
  const bumpTex = useMemo(() => createTerrainDetailBump(), [])
  useEffect(() => () => bumpTex.dispose(), [bumpTex])

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(156, 200, 148, 176)
    geo.rotateX(-Math.PI / 2)
    geo.translate(0, 0, -48)

    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, math.getHeight(pos.getX(i), pos.getZ(i)))
    }
    geo.computeVertexNormals()

    const norm = geo.attributes.normal
    const colors = new Float32Array(pos.count * 3)
    const cTrail = new THREE.Color("#7a5c43")
    const cTrailStone = new THREE.Color("#686b73")
    const cGrass = new THREE.Color("#2f5c2d")
    const cOlive = new THREE.Color("#4d6e36")
    const cMoss = new THREE.Color("#224424")
    const cRock = new THREE.Color("#525866")
    const cSlate = new THREE.Color("#363c48")
    const cSnow = new THREE.Color("#edf2fa")
    const cTemp = new THREE.Color()
    const rng = createSeededRandom(314159)

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const ny = norm.getY(i)
      const tr = math.getTrailDistance(x, z)
      const alpineMix = THREE.MathUtils.smoothstep(y, 12, 26)

      cTemp.copy(cGrass).lerp(cOlive, THREE.MathUtils.clamp((Math.sin(x * 0.14) * Math.cos(z * 0.11) + 1) * 0.5, 0, 1))
      cTemp.lerp(cMoss, THREE.MathUtils.smoothstep(1.0 - ny, 0.05, 0.28) * 0.45)

      const rockBySlope = THREE.MathUtils.smoothstep(0.84 - ny, 0, 0.24)
      const rockMix = Math.max(rockBySlope, alpineMix * 0.72)
      cTemp.lerp(
        cRock.clone().lerp(cSlate, THREE.MathUtils.clamp((Math.sin(x * 0.24 + z * 0.2) + 1) * 0.5, 0, 1)),
        rockMix
      )

      const snowByHeight = THREE.MathUtils.smoothstep(y, 24, 34)
      const snowFlatBoost = THREE.MathUtils.smoothstep(ny, 0.62, 0.88)
      cTemp.lerp(cSnow, Math.min(1, snowByHeight * (0.48 + 0.62 * snowFlatBoost)))

      if (tr.dist < 3.4) {
        const pathMask = 1 - THREE.MathUtils.smoothstep(tr.dist, 1.35, 3.1)
        cTemp.lerp(cTrail.clone().lerp(cTrailStone, THREE.MathUtils.smoothstep(y, 18, 32)), pathMask * 0.9)
      }

      const j = (rng() - 0.5) * 0.055
      colors[i * 3] = THREE.MathUtils.clamp(cTemp.r + j, 0, 1)
      colors[i * 3 + 1] = THREE.MathUtils.clamp(cTemp.g + j, 0, 1)
      colors[i * 3 + 2] = THREE.MathUtils.clamp(cTemp.b + j, 0, 1)
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3))
    return geo
  }, [math])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors bumpMap={bumpTex} bumpScale={0.3} roughness={0.92} metalness={0.04} />
    </mesh>
  )
}

function DenseAlpineEcology({
  math,
  sightlineClearPts,
}: {
  math: MountainMath
  sightlineClearPts: Array<{ x: number; z: number }>
}) {
  const bark = useMemo(() => createBarkTextures(), [])
  const rockTex = useMemo(() => createRockTextures(), [])
  const grassTex = useMemo(() => createGrassBladeTexture(), [])
  const fernTex = useMemo(() => createFernTexture(), [])
  const pineTier1Geo = useMemo(() => createPineTierGeometry(2.15, 3.0, 11), [])
  const pineTier2Geo = useMemo(() => createPineTierGeometry(1.75, 2.8, 22), [])
  const pineTier3Geo = useMemo(() => createPineTierGeometry(1.32, 2.5, 33), [])
  const pineTier4Geo = useMemo(() => createPineTierGeometry(0.92, 2.1, 44), [])
  const pineTopGeo = useMemo(() => createPineTierGeometry(0.55, 1.8, 55), [])
  const boulderGeoA = useMemo(() => createBoulderGeometry(701), [])
  const boulderGeoB = useMemo(() => createBoulderGeometry(909), [])
  const grassClumpGeo = useMemo(() => createGrassClumpGeometry(), [])
  const fernRosetteGeo = useMemo(() => createFernRosetteGeometry(), [])

  useEffect(() => {
    return () => {
      bark.map.dispose()
      bark.bumpMap.dispose()
      rockTex.map.dispose()
      rockTex.bumpMap.dispose()
      grassTex.dispose()
      fernTex.dispose()
      pineTier1Geo.dispose()
      pineTier2Geo.dispose()
      pineTier3Geo.dispose()
      pineTier4Geo.dispose()
      pineTopGeo.dispose()
      boulderGeoA.dispose()
      boulderGeoB.dispose()
      grassClumpGeo.dispose()
      fernRosetteGeo.dispose()
    }
  }, [
    bark,
    rockTex,
    grassTex,
    fernTex,
    pineTier1Geo,
    pineTier2Geo,
    pineTier3Geo,
    pineTier4Geo,
    pineTopGeo,
    boulderGeoA,
    boulderGeoB,
    grassClumpGeo,
    fernRosetteGeo,
  ])

  const placement = useMemo(() => {
    const rng = createSeededRandom(202625)
    const pines: Array<{ x: number; y: number; z: number; s: number; ry: number; tiltX: number; snow: number; shade: number }> = []
    const broadleaf: Array<{ x: number; y: number; z: number; s: number; ry: number; autumn: number }> = []
    const rocks: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rx: number; ry: number; rz: number; type: 0 | 1; snow: number }> = []
    const pebbles: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }> = []
    const flagstones: Array<{ x: number; y: number; z: number; sx: number; sz: number; ry: number; col: string }> = []
    const logs: Array<{ x: number; y: number; z: number; len: number; r: number; ry: number }> = []
    const grass: Array<{ x: number; y: number; z: number; s: number; ry: number; col: string }> = []
    const ferns: Array<{ x: number; y: number; z: number; s: number; ry: number; col: string }> = []
    const flowers: Array<{ x: number; y: number; z: number; s: number; col: string }> = []
    const posts: Array<{ x: number; y: number; z: number; ry: number }> = []

    const nearCamp = (x: number, z: number, pad: number) =>
      math.stationPoints.some((sp) => Math.hypot(x - sp.x, z - sp.z) < pad)

    // Hard exclusion cylinder around every camera station & sightline corridor so NO tree ever blocks the view!
    const nearSightline = (x: number, z: number, pad: number) =>
      sightlineClearPts.some((pt) => Math.hypot(x - pt.x, z - pt.z) < pad)

    // Dense frost-dusted alpine pines framing the trail cleanly without ever intruding on sightlines
    let attempts = 0
    while (pines.length < 300 && attempts < 5600) {
      attempts++
      const followTrail = pines.length < 185
      let x = 0
      let z = 0
      if (followTrail) {
        const t = rng() * 0.99
        const pt = math.trailCurve.getPointAt(t)
        const tang = math.trailCurve.getTangentAt(t)
        const side = rng() > 0.5 ? 1 : -1
        const offset = 5.6 + rng() * 20.0
        x = pt.x - tang.z * side * offset + (rng() - 0.5) * 4.0
        z = pt.z + tang.x * side * offset + (rng() - 0.5) * 4.0
      } else {
        x = (rng() - 0.5) * 106
        z = 34 - rng() * 134
      }
      const y = math.getHeight(x, z)
      if (y > 40.5) continue
      const tr = math.getTrailDistance(x, z)
      if (tr.dist < 5.0 || nearCamp(x, z, 6.8) || nearSightline(x, z, 6.2)) continue
      const norm = math.getNormal(x, z)
      if (norm.y < 0.64) continue
      const s = 0.72 + rng() * 0.85 - (y / 95) * 0.12
      pines.push({
        x,
        y,
        z,
        s: Math.max(0.6, s),
        ry: rng() * Math.PI * 2,
        tiltX: (rng() - 0.5) * 0.08,
        snow: THREE.MathUtils.smoothstep(y, 17, 30),
        shade: rng(),
      })
    }

    // Lush broadleaf deciduous valley canopy
    attempts = 0
    while (broadleaf.length < 58 && attempts < 1400) {
      attempts++
      const x = (rng() - 0.5) * 76
      const z = 34 - rng() * 72
      const y = math.getHeight(x, z)
      if (y > 17.5) continue
      const tr = math.getTrailDistance(x, z)
      if (tr.dist < 5.6 || nearCamp(x, z, 7.6) || nearSightline(x, z, 6.5)) continue
      const norm = math.getNormal(x, z)
      if (norm.y < 0.76) continue
      broadleaf.push({ x, y, z, s: 0.8 + rng() * 0.7, ry: rng() * Math.PI * 2, autumn: rng() })
    }

    // Displaced granite boulders & scree crags
    attempts = 0
    while (rocks.length < 440 && attempts < 4000) {
      attempts++
      const preferUpper = rocks.length > 220
      const x = (rng() - 0.5) * (preferUpper ? 78 : 104)
      const z = preferUpper ? -26 - rng() * 76 : 34 - rng() * 130
      const tr = math.getTrailDistance(x, z)
      if (tr.dist < 3.4 || nearCamp(x, z, 4.8) || nearSightline(x, z, 4.4)) continue
      const y = math.getHeight(x, z)
      const base = tr.dist < 6.4 ? 0.36 + rng() * 0.82 : 0.75 + rng() * 2.5
      rocks.push({
        x,
        y: y - base * 0.28,
        z,
        sx: base * (0.85 + rng() * 0.6),
        sy: base * (0.55 + rng() * 0.8),
        sz: base * (0.8 + rng() * 0.55),
        rx: rng() * 0.5,
        ry: rng() * Math.PI * 2,
        rz: rng() * 0.5,
        type: rng() > 0.5 ? 0 : 1,
        snow: THREE.MathUtils.smoothstep(y, 19, 31),
      })
    }

    // Tactile flat stepping flagstones winding straight down the carved dirt trail
    const stonePalette = ["#78716c", "#64748b", "#57534e", "#6b7280"]
    for (let i = 0; i < 320; i++) {
      const t = 0.01 + rng() * 0.96
      const p = math.trailCurve.getPointAt(t)
      const tang = math.trailCurve.getTangentAt(t)
      const lateral = (rng() - 0.5) * 2.4
      const x = p.x - tang.z * lateral
      const z = p.z + tang.x * lateral
      const y = math.getHeight(x, z)
      flagstones.push({
        x,
        y: y + 0.02,
        z,
        sx: 0.28 + rng() * 0.42,
        sz: 0.24 + rng() * 0.36,
        ry: rng() * Math.PI * 2,
        col: stonePalette[Math.floor(rng() * stonePalette.length)],
      })
    }

    // Small scree gravel pebbles scattered tightly along trail edges
    for (let i = 0; i < 460; i++) {
      const t = rng() * 0.98
      const p = math.trailCurve.getPointAt(t)
      const tang = math.trailCurve.getTangentAt(t)
      const side = rng() > 0.5 ? 1 : -1
      const spread = 1.45 + rng() * 3.8
      const x = p.x - tang.z * side * spread + (rng() - 0.5) * 1.2
      const z = p.z + tang.x * side * spread + (rng() - 0.5) * 1.2
      const y = math.getHeight(x, z)
      const base = 0.08 + rng() * 0.16
      pebbles.push({
        x,
        y: y + base * 0.2,
        z,
        sx: base * (1.0 + rng() * 0.6),
        sy: base * (0.45 + rng() * 0.35),
        sz: base * (0.9 + rng() * 0.5),
        ry: rng() * Math.PI * 2,
      })
    }

    // Fallen mossy timber logs lining the shaded forest trail shoulders
    for (let i = 0; i < 28; i++) {
      const t = 0.04 + rng() * 0.68
      const p = math.trailCurve.getPointAt(t)
      const tang = math.trailCurve.getTangentAt(t)
      const side = rng() > 0.5 ? 1 : -1
      const spread = 3.2 + rng() * 6.5
      const x = p.x - tang.z * side * spread
      const z = p.z + tang.x * side * spread
      if (nearCamp(x, z, 5.2) || nearSightline(x, z, 4.0)) continue
      logs.push({
        x,
        y: math.getHeight(x, z) + 0.14,
        z,
        len: 2.2 + rng() * 2.6,
        r: 0.16 + rng() * 0.12,
        ry: Math.atan2(tang.x, tang.z) + (rng() - 0.5) * 1.1,
      })
    }

    // 1,600 multi-blade alpha-cutout grass & alpine tussock clumps hugging 100% of the trail!
    const valleyGrass = ["#84a957", "#6f9947", "#9fb868", "#5b823c"]
    const alpineGrass = ["#90a186", "#a8b4a0", "#7c8d77", "#cbd5e1"]
    for (let i = 0; i < 1600; i++) {
      const t = rng() * 0.99
      const p = math.trailCurve.getPointAt(t)
      const side = rng() > 0.5 ? 1 : -1
      const spread = 1.65 + Math.pow(rng(), 0.72) * 16.0
      const tang = math.trailCurve.getTangentAt(t)
      const x = p.x - tang.z * side * spread + (rng() - 0.5) * 2.4
      const z = p.z + tang.x * side * spread + (rng() - 0.5) * 2.4
      const y = math.getHeight(x, z)
      if (nearCamp(x, z, 2.8)) continue
      const isHigh = y > 22
      const pal = isHigh ? alpineGrass : valleyGrass
      grass.push({
        x,
        y: y - 0.05,
        z,
        s: (isHigh ? 0.42 : 0.55) + rng() * 0.65,
        ry: rng() * Math.PI * 2,
        col: pal[Math.floor(rng() * pal.length)],
      })
    }

    // 380 arching 5-frond forest fern rosettes lining shaded path banks & pine roots
    const fernPalette = ["#4f8a42", "#65a14d", "#3d7036", "#7aad52"]
    for (let i = 0; i < 380; i++) {
      const t = rng() * 0.72
      const p = math.trailCurve.getPointAt(t)
      const side = rng() > 0.5 ? 1 : -1
      const spread = 2.0 + rng() * 9.5
      const tang = math.trailCurve.getTangentAt(t)
      const x = p.x - tang.z * side * spread + (rng() - 0.5) * 2.0
      const z = p.z + tang.x * side * spread + (rng() - 0.5) * 2.0
      const y = math.getHeight(x, z)
      if (y > 24 || nearCamp(x, z, 3.2)) continue
      ferns.push({
        x,
        y: y - 0.02,
        z,
        s: 0.65 + rng() * 0.75,
        ry: rng() * Math.PI * 2,
        col: fernPalette[Math.floor(rng() * fernPalette.length)],
      })
    }

    // 380 realistic wildflower stems + cupped petals (replacing chunky octahedrons!)
    const flowerPalette = ["#facc15", "#fef08a", "#f8fafc", "#c084fc", "#fb923c", "#f472b6"]
    for (let i = 0; i < 380; i++) {
      const t = rng() * 0.66
      const p = math.trailCurve.getPointAt(t)
      const side = rng() > 0.5 ? 1 : -1
      const spread = 1.9 + rng() * 7.8
      const tang = math.trailCurve.getTangentAt(t)
      const x = p.x - tang.z * side * spread + (rng() - 0.5) * 1.4
      const z = p.z + tang.x * side * spread + (rng() - 0.5) * 1.4
      const y = math.getHeight(x, z)
      if (y > 22 || nearCamp(x, z, 3.2)) continue
      flowers.push({
        x,
        y: y + 0.04,
        z,
        s: 0.7 + rng() * 0.65,
        col: flowerPalette[Math.floor(rng() * flowerPalette.length)],
      })
    }

    // Wooden trail edge posts all the way to summit overlook
    for (let i = 2; i <= 34; i++) {
      const t = (i / 36) * 0.98
      const pt = math.trailCurve.getPointAt(t)
      const tang = math.trailCurve.getTangentAt(t)
      const side = i % 2 === 0 ? 1 : -1
      const x = pt.x - tang.z * side * 2.35
      const z = pt.z + tang.x * side * 2.35
      if (nearCamp(x, z, 3.8) || nearSightline(x, z, 2.8)) continue
      posts.push({ x, y: math.getHeight(x, z), z, ry: Math.atan2(tang.x, tang.z) })
    }

    return { pines, broadleaf, rocks, pebbles, flagstones, logs, grass, ferns, flowers, posts }
  }, [math, sightlineClearPts])

  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const tier1Ref = useRef<THREE.InstancedMesh>(null)
  const tier2Ref = useRef<THREE.InstancedMesh>(null)
  const tier3Ref = useRef<THREE.InstancedMesh>(null)
  const tier4Ref = useRef<THREE.InstancedMesh>(null)
  const tier5Ref = useRef<THREE.InstancedMesh>(null)
  const bTrunkRef = useRef<THREE.InstancedMesh>(null)
  const bCrownARef = useRef<THREE.InstancedMesh>(null)
  const bCrownBRef = useRef<THREE.InstancedMesh>(null)
  const bCrownCRef = useRef<THREE.InstancedMesh>(null)
  const rockARef = useRef<THREE.InstancedMesh>(null)
  const rockBRef = useRef<THREE.InstancedMesh>(null)
  const pebbleRef = useRef<THREE.InstancedMesh>(null)
  const flagstoneRef = useRef<THREE.InstancedMesh>(null)
  const logRef = useRef<THREE.InstancedMesh>(null)
  const grassRef = useRef<THREE.InstancedMesh>(null)
  const fernRef = useRef<THREE.InstancedMesh>(null)
  const stemRef = useRef<THREE.InstancedMesh>(null)
  const petalRef = useRef<THREE.InstancedMesh>(null)
  const postRef = useRef<THREE.InstancedMesh>(null)

  const rocksA = useMemo(() => placement.rocks.filter((r) => r.type === 0), [placement.rocks])
  const rocksB = useMemo(() => placement.rocks.filter((r) => r.type === 1), [placement.rocks])

  useEffect(() => {
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    const cPineDark = new THREE.Color("#143524")
    const cPineMid = new THREE.Color("#1e4d32")
    const cPineBlue = new THREE.Color("#26564c")
    const cFrost = new THREE.Color("#e2ecfa")

    placement.pines.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 1.45 * p.s, p.z)
      dummy.rotation.set(p.tiltX, p.ry, 0)
      dummy.scale.set(p.s * 0.85, p.s * 1.15, p.s * 0.85)
      dummy.updateMatrix()
      trunkRef.current?.setMatrixAt(i, dummy.matrix)

      const baseCol = cPineDark.clone().lerp(p.shade > 0.5 ? cPineBlue : cPineMid, p.shade)
      const snowCol = (factor: number) => baseCol.clone().lerp(cFrost, p.snow * factor)
      const tiers = [
        { ref: tier1Ref.current, yOff: 2.35, snowK: 0.25 },
        { ref: tier2Ref.current, yOff: 3.7, snowK: 0.42 },
        { ref: tier3Ref.current, yOff: 4.95, snowK: 0.6 },
        { ref: tier4Ref.current, yOff: 6.0, snowK: 0.78 },
        { ref: tier5Ref.current, yOff: 6.95, snowK: 0.94 },
      ]
      tiers.forEach((tInfo, tIdx) => {
        if (!tInfo.ref) return
        dummy.position.set(p.x, p.y + tInfo.yOff * p.s, p.z)
        dummy.rotation.set(p.tiltX, p.ry + tIdx * 0.7, 0)
        dummy.scale.setScalar(p.s)
        dummy.updateMatrix()
        tInfo.ref.setMatrixAt(i, dummy.matrix)
        tInfo.ref.setColorAt(i, snowCol(tInfo.snowK))
      })
    })
      ;[trunkRef, tier1Ref, tier2Ref, tier3Ref, tier4Ref, tier5Ref].forEach((r) => {
        if (r.current) {
          r.current.instanceMatrix.needsUpdate = true
          if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true
        }
      })

    const cLeafA = new THREE.Color("#2f6f2e")
    const cLeafB = new THREE.Color("#4d8b31")
    const cGold = new THREE.Color("#c98a2e")
    const cAmber = new THREE.Color("#b85c2b")
    placement.broadleaf.forEach((b, i) => {
      dummy.position.set(b.x, b.y + 1.55 * b.s, b.z)
      dummy.rotation.set(0, b.ry, 0)
      dummy.scale.set(b.s, b.s * 1.1, b.s)
      dummy.updateMatrix()
      bTrunkRef.current?.setMatrixAt(i, dummy.matrix)

      const crown = b.autumn > 0.78 ? cGold : b.autumn > 0.62 ? cAmber : b.autumn > 0.3 ? cLeafB : cLeafA
        ;[
          { ref: bCrownARef.current, ox: 0, oy: 3.3, oz: 0, sc: 1.55 },
          { ref: bCrownBRef.current, ox: 0.9, oy: 2.8, oz: 0.45, sc: 1.1 },
          { ref: bCrownCRef.current, ox: -0.8, oy: 2.9, oz: -0.55, sc: 1.05 },
        ].forEach((pf) => {
          if (!pf.ref) return
          dummy.position.set(b.x + pf.ox * b.s, b.y + pf.oy * b.s, b.z + pf.oz * b.s)
          dummy.rotation.set(0.2, b.ry + pf.ox, 0.1)
          dummy.scale.set(b.s * pf.sc, b.s * pf.sc * 0.86, b.s * pf.sc)
          dummy.updateMatrix()
          pf.ref.setMatrixAt(i, dummy.matrix)
          pf.ref.setColorAt(i, crown)
        })
    })
      ;[bTrunkRef, bCrownARef, bCrownBRef, bCrownCRef].forEach((r) => {
        if (r.current) {
          r.current.instanceMatrix.needsUpdate = true
          if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true
        }
      })

    const cRockBase = new THREE.Color("#64748b")
    const cRockSnow = new THREE.Color("#dbeafe")
      ;[
        { ref: rockARef.current, list: rocksA },
        { ref: rockBRef.current, list: rocksB },
      ].forEach(({ ref, list }) => {
        if (!ref) return
        list.forEach((r, i) => {
          dummy.position.set(r.x, r.y, r.z)
          dummy.rotation.set(r.rx, r.ry, r.rz)
          dummy.scale.set(r.sx, r.sy, r.sz)
          dummy.updateMatrix()
          ref.setMatrixAt(i, dummy.matrix)
          col.copy(cRockBase).lerp(cRockSnow, r.snow * 0.72)
          ref.setColorAt(i, col)
        })
        ref.instanceMatrix.needsUpdate = true
        if (ref.instanceColor) ref.instanceColor.needsUpdate = true
      })

    placement.flagstones.forEach((st, i) => {
      dummy.position.set(st.x, st.y, st.z)
      dummy.rotation.set(0, st.ry, 0)
      dummy.scale.set(st.sx, 0.06, st.sz)
      dummy.updateMatrix()
      flagstoneRef.current?.setMatrixAt(i, dummy.matrix)
      flagstoneRef.current?.setColorAt(i, col.set(st.col))
    })
    if (flagstoneRef.current) {
      flagstoneRef.current.instanceMatrix.needsUpdate = true
      if (flagstoneRef.current.instanceColor) flagstoneRef.current.instanceColor.needsUpdate = true
    }

    placement.pebbles.forEach((pb, i) => {
      dummy.position.set(pb.x, pb.y, pb.z)
      dummy.rotation.set(0.2, pb.ry, 0.1)
      dummy.scale.set(pb.sx, pb.sy, pb.sz)
      dummy.updateMatrix()
      pebbleRef.current?.setMatrixAt(i, dummy.matrix)
    })
    if (pebbleRef.current) pebbleRef.current.instanceMatrix.needsUpdate = true

    placement.logs.forEach((lg, i) => {
      dummy.position.set(lg.x, lg.y, lg.z)
      dummy.rotation.set(0, lg.ry, Math.PI / 2)
      dummy.scale.set(lg.r, lg.len, lg.r)
      dummy.updateMatrix()
      logRef.current?.setMatrixAt(i, dummy.matrix)
    })
    if (logRef.current) logRef.current.instanceMatrix.needsUpdate = true

    placement.grass.forEach((gr, i) => {
      dummy.position.set(gr.x, gr.y, gr.z)
      dummy.rotation.set(0, gr.ry, 0)
      dummy.scale.set(gr.s, gr.s * 0.9, gr.s)
      dummy.updateMatrix()
      grassRef.current?.setMatrixAt(i, dummy.matrix)
      grassRef.current?.setColorAt(i, col.set(gr.col))
    })
    if (grassRef.current) {
      grassRef.current.instanceMatrix.needsUpdate = true
      if (grassRef.current.instanceColor) grassRef.current.instanceColor.needsUpdate = true
    }

    placement.ferns.forEach((fn, i) => {
      dummy.position.set(fn.x, fn.y, fn.z)
      dummy.rotation.set(0, fn.ry, 0)
      dummy.scale.setScalar(fn.s)
      dummy.updateMatrix()
      fernRef.current?.setMatrixAt(i, dummy.matrix)
      fernRef.current?.setColorAt(i, col.set(fn.col))
    })
    if (fernRef.current) {
      fernRef.current.instanceMatrix.needsUpdate = true
      if (fernRef.current.instanceColor) fernRef.current.instanceColor.needsUpdate = true
    }

    placement.flowers.forEach((fl, i) => {
      // Green stem
      dummy.position.set(fl.x, fl.y + 0.14 * fl.s, fl.z)
      dummy.rotation.set(0.08, i * 1.1, 0.05)
      dummy.scale.set(0.022 * fl.s, 0.3 * fl.s, 0.022 * fl.s)
      dummy.updateMatrix()
      stemRef.current?.setMatrixAt(i, dummy.matrix)

      // Delicate cupped blossom disk
      dummy.position.set(fl.x, fl.y + 0.29 * fl.s, fl.z)
      dummy.rotation.set(Math.PI / 2 + 0.2, i * 0.7, 0)
      dummy.scale.set(0.095 * fl.s, 0.095 * fl.s, 0.032 * fl.s)
      dummy.updateMatrix()
      petalRef.current?.setMatrixAt(i, dummy.matrix)
      petalRef.current?.setColorAt(i, col.set(fl.col))
    })
    if (stemRef.current) stemRef.current.instanceMatrix.needsUpdate = true
    if (petalRef.current) {
      petalRef.current.instanceMatrix.needsUpdate = true
      if (petalRef.current.instanceColor) petalRef.current.instanceColor.needsUpdate = true
    }

    placement.posts.forEach((pt, i) => {
      dummy.position.set(pt.x, pt.y + 0.48, pt.z)
      dummy.rotation.set(0, pt.ry, 0.04 * (i % 2 === 0 ? 1 : -1))
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      postRef.current?.setMatrixAt(i, dummy.matrix)
    })
    if (postRef.current) postRef.current.instanceMatrix.needsUpdate = true
  }, [placement, rocksA, rocksB])

  return (
    <group>
      {/* frustumCulled={false} prevents Three.js from hiding instanced foliage/rocks past base origin */}
      <instancedMesh ref={trunkRef} frustumCulled={false} args={[undefined, undefined, placement.pines.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.34, 3.1, 7]} />
        <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.14} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={tier1Ref} frustumCulled={false} args={[pineTier1Geo, undefined, placement.pines.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={tier2Ref} frustumCulled={false} args={[pineTier2Geo, undefined, placement.pines.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={tier3Ref} frustumCulled={false} args={[pineTier3Geo, undefined, placement.pines.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={tier4Ref} frustumCulled={false} args={[pineTier4Geo, undefined, placement.pines.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={tier5Ref} frustumCulled={false} args={[pineTopGeo, undefined, placement.pines.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>

      <instancedMesh ref={bTrunkRef} frustumCulled={false} args={[undefined, undefined, placement.broadleaf.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.38, 3.2, 7]} />
        <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.14} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={bCrownARef} frustumCulled={false} args={[undefined, undefined, placement.broadleaf.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.88} flatShading />
      </instancedMesh>
      <instancedMesh ref={bCrownBRef} frustumCulled={false} args={[undefined, undefined, placement.broadleaf.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.88} flatShading />
      </instancedMesh>
      <instancedMesh ref={bCrownCRef} frustumCulled={false} args={[undefined, undefined, placement.broadleaf.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.88} flatShading />
      </instancedMesh>

      <instancedMesh ref={rockARef} frustumCulled={false} args={[boulderGeoA, undefined, rocksA.length]} castShadow receiveShadow>
        <meshStandardMaterial map={rockTex.map} bumpMap={rockTex.bumpMap} bumpScale={0.22} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={rockBRef} frustumCulled={false} args={[boulderGeoB, undefined, rocksB.length]} castShadow receiveShadow>
        <meshStandardMaterial map={rockTex.map} bumpMap={rockTex.bumpMap} bumpScale={0.22} roughness={0.92} />
      </instancedMesh>

      {/* Trail Flagstones, Scree Pebbles & Mossy Fallen Logs */}
      <instancedMesh ref={flagstoneRef} frustumCulled={false} args={[undefined, undefined, placement.flagstones.length]} receiveShadow>
        <cylinderGeometry args={[0.8, 0.95, 1, 7]} />
        <meshStandardMaterial map={rockTex.map} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={pebbleRef} frustumCulled={false} args={[undefined, undefined, placement.pebbles.length]} receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#6b7280" map={rockTex.map} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={logRef} frustumCulled={false} args={[undefined, undefined, placement.logs.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 1.0, 1, 8]} />
        <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.18} roughness={0.96} />
      </instancedMesh>

      {/* Hyperdetailed Grass Clumps, Arching Ferns & Stemmed Wildflowers */}
      <instancedMesh ref={grassRef} frustumCulled={false} args={[grassClumpGeo, undefined, placement.grass.length]} receiveShadow>
        <meshStandardMaterial map={grassTex} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={fernRef} frustumCulled={false} args={[fernRosetteGeo, undefined, placement.ferns.length]} receiveShadow>
        <meshStandardMaterial map={fernTex} alphaTest={0.3} side={THREE.DoubleSide} roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={stemRef} frustumCulled={false} args={[undefined, undefined, placement.flowers.length]}>
        <cylinderGeometry args={[1, 1, 1, 5]} />
        <meshStandardMaterial color="#3f6212" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={petalRef} frustumCulled={false} args={[undefined, undefined, placement.flowers.length]}>
        <cylinderGeometry args={[1, 0.35, 1, 6]} />
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>

      <instancedMesh ref={postRef} frustumCulled={false} args={[undefined, undefined, placement.posts.length]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 1.0, 0.16]} />
        <meshStandardMaterial color="#5c4033" map={bark.map} roughness={0.9} />
      </instancedMesh>
    </group>
  )
}

function SummitBasecampAndFlags({ summitPt }: { summitPt: THREE.Vector3 }) {
  const lightRef = useRef<THREE.PointLight>(null)
  const flameARef = useRef<THREE.Mesh>(null)
  const flameBRef = useRef<THREE.Mesh>(null)
  const emberRef = useRef<THREE.Points>(null)
  const flagGroupRef = useRef<THREE.Group>(null)

  const emberPos = useMemo(() => {
    const rng = createSeededRandom(5150)
    const arr = new Float32Array(42 * 3)
    for (let i = 0; i < 42; i++) {
      arr[i * 3] = (rng() - 0.5) * 0.7
      arr[i * 3 + 1] = rng() * 3.0
      arr[i * 3 + 2] = (rng() - 0.5) * 0.7
    }
    return arr
  }, [])

  const ringRocks = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return [Math.cos(a) * 0.65, 0.12, Math.sin(a) * 0.65] as [number, number, number]
      }),
    []
  )

  const flags = ["#38bdf8", "#f8fafc", "#ef4444", "#22c55e", "#facc15", "#38bdf8", "#f8fafc", "#ef4444"]

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime()
    if (lightRef.current) {
      lightRef.current.intensity = 26 + Math.sin(t * 11) * 4 + Math.cos(t * 17) * 2.5
    }
    if (flameARef.current) {
      flameARef.current.scale.set(1 + Math.sin(t * 9) * 0.14, 1 + Math.sin(t * 12) * 0.25, 1)
    }
    if (flameBRef.current) {
      flameBRef.current.scale.set(1 + Math.cos(t * 13) * 0.18, 1 + Math.cos(t * 15) * 0.22, 1)
      flameBRef.current.rotation.y += delta * 2.2
    }
    if (emberRef.current) {
      const attr = emberRef.current.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < attr.count; i++) {
        let ey = attr.getY(i) + delta * (0.95 + (i % 4) * 0.28)
        if (ey > 3.6) ey = 0.2
        attr.setY(i, ey)
      }
      attr.needsUpdate = true
    }
    if (flagGroupRef.current) {
      flagGroupRef.current.children.forEach((child, idx) => {
        child.rotation.x = Math.sin(t * 4.5 + idx * 0.65) * 0.28
      })
    }
  })

  return (
    <group position={[summitPt.x, summitPt.y, summitPt.z]}>
      {/* Raised Timber Summit Observation Deck */}
      <mesh position={[0, 0.08, -2.5]} receiveShadow castShadow>
        <boxGeometry args={[7.4, 0.18, 5.2]} />
        <meshStandardMaterial color="#422c1e" roughness={0.92} />
      </mesh>

      {/* Iron Overlook Railings Along Northern Cliff Edge */}
      <mesh position={[-3.4, 0.65, -4.9]} castShadow>
        <boxGeometry args={[0.1, 1.05, 0.1]} />
        <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[3.4, 0.65, -4.9]} castShadow>
        <boxGeometry args={[0.1, 1.05, 0.1]} />
        <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.12, -4.9]} castShadow>
        <boxGeometry args={[6.9, 0.08, 0.08]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Brass Summit Stargazing Telescope */}
      <group position={[2.45, 0.16, -4.0]} rotation={[0.42, -0.35, 0]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.07, 1.44, 8]} />
          <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.48, -0.18]} rotation={[Math.PI / 2 - 0.3, 0, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.07, 1.15, 14]} />
          <meshStandardMaterial color="#d4af37" metalness={0.92} roughness={0.22} />
        </mesh>
      </group>

      {/* Glowing Amber Expedition Dome Tent Pitched on Summit Snow */}
      <group position={[-4.2, 0.0, -2.0]} rotation={[0, 0.55, 0]}>
        <mesh position={[0, 0.62, 0]} scale={[1.25, 0.85, 1.55]} castShadow receiveShadow>
          <sphereGeometry args={[1.0, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f97316" emissive="#c2410c" emissiveIntensity={0.78} roughness={0.72} />
        </mesh>
        <pointLight position={[0, 0.8, 0.4]} color="#fdba74" intensity={12} distance={10} decay={1.6} />
      </group>

      {/* Fluttering Summit Prayer Flag String */}
      <mesh position={[-3.3, 1.8, -1.8]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 3.6, 6]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>
      <mesh position={[3.3, 1.8, -1.8]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 3.6, 6]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>
      <group ref={flagGroupRef} position={[0, 3.32, -1.8]}>
        {flags.map((c, i) => (
          <mesh key={i} position={[(i - 3.5) * 0.78, -0.22 - Math.abs(i - 3.5) * 0.04, 0]}>
            <planeGeometry args={[0.56, 0.42]} />
            <meshBasicMaterial color={c} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>

      {/* Crackling Stone-Ring Campfire */}
      <group position={[-0.3, 0.16, -2.6]}>
        {ringRocks.map((pos, idx) => (
          <mesh key={idx} position={pos} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.21, 0]} />
            <meshStandardMaterial color="#4b5563" roughness={0.95} />
          </mesh>
        ))}
        <mesh position={[0, 0.12, 0]} rotation={[0.18, 0.4, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.92, 6]} />
          <meshStandardMaterial color="#3b271b" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.14, 0]} rotation={[-0.2, -0.5, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.92, 6]} />
          <meshStandardMaterial color="#2e1d14" roughness={0.95} />
        </mesh>
        <mesh ref={flameARef} position={[0, 0.54, 0]}>
          <coneGeometry args={[0.3, 0.94, 7]} />
          <meshBasicMaterial color="#f97316" transparent opacity={0.92} />
        </mesh>
        <mesh ref={flameBRef} position={[0, 0.46, 0]}>
          <coneGeometry args={[0.19, 0.68, 6]} />
          <meshBasicMaterial color="#fef08a" transparent opacity={0.95} />
        </mesh>
        <points ref={emberRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[emberPos, 3]} />
          </bufferGeometry>
          <pointsMaterial size={0.1} color="#fdba74" transparent opacity={0.95} />
        </points>
        <pointLight ref={lightRef} position={[0, 1.4, 0]} color="#fb923c" distance={18} decay={1.5} />
      </group>
    </group>
  )
}

function MountainParticlesAndClouds({
  progressRef,
}: {
  progressRef: React.MutableRefObject<{ t: number }>
}) {
  const leafTex = useMemo(() => createLeafTexture(), [])
  const cloudTex = useMemo(() => createSoftCloudTexture(), [])
  const snowTex = useMemo(() => createSoftCircleTexture(), [])
  const leavesRef = useRef<THREE.InstancedMesh>(null)
  const snowRef = useRef<THREE.Points>(null)
  const snowMatRef = useRef<THREE.PointsMaterial>(null)
  const cloudGroupRef = useRef<THREE.Group>(null)

  const leavesData = useMemo(() => {
    const rng = createSeededRandom(4040)
    const palette = ["#84cc16", "#f59e0b", "#22c55e", "#eab308", "#ea580c"]
    return Array.from({ length: 160 }, () => ({
      x: (rng() - 0.5) * 48,
      y: rng() * 18 + 2,
      z: 24 - rng() * 58,
      speed: 0.6 + rng() * 0.8,
      sway: rng() * Math.PI * 2,
      scale: 0.16 + rng() * 0.14,
      col: palette[Math.floor(rng() * palette.length)],
    }))
  }, [])

  const snowPos = useMemo(() => {
    const rng = createSeededRandom(8080)
    const count = 480
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rng() - 0.5) * 68
      arr[i * 3 + 1] = 19 + rng() * 32
      arr[i * 3 + 2] = -28 - rng() * 76
    }
    return arr
  }, [])

  const clouds = useMemo(() => {
    const rng = createSeededRandom(6060)
    return Array.from({ length: 28 }, (_, i) => ({
      x: (rng() - 0.5) * 130,
      y: 20.5 + rng() * 7.5,
      z: -14 - rng() * 102,
      w: 22 + rng() * 26,
      h: 9 + rng() * 9,
      speed: 0.4 + rng() * 0.7,
      key: i,
    }))
  }, [])

  useEffect(() => {
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    leavesData.forEach((l, i) => {
      dummy.position.set(l.x, l.y, l.z)
      dummy.scale.setScalar(l.scale)
      dummy.updateMatrix()
      leavesRef.current?.setMatrixAt(i, dummy.matrix)
      leavesRef.current?.setColorAt(i, col.set(l.col))
    })
    if (leavesRef.current) {
      leavesRef.current.instanceMatrix.needsUpdate = true
      if (leavesRef.current.instanceColor) leavesRef.current.instanceColor.needsUpdate = true
    }
    return () => {
      leafTex.dispose()
      cloudTex.dispose()
      snowTex.dispose()
    }
  }, [leavesData, leafTex, cloudTex, snowTex])

  const dummyMemo = useMemo(() => new THREE.Object3D(), [])

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime()
    if (leavesRef.current) {
      for (let i = 0; i < leavesData.length; i++) {
        const l = leavesData[i]
        const fallY = ((l.y - t * l.speed * 0.7) % 16 + 16) % 16 + 1.5
        dummyMemo.position.set(
          l.x + Math.sin(t * 0.9 + l.sway) * 1.4,
          fallY,
          l.z + Math.cos(t * 0.7 + l.sway) * 0.8
        )
        dummyMemo.rotation.set(t * l.speed, t * 0.8 + l.sway, Math.sin(t + l.sway) * 0.8)
        dummyMemo.scale.setScalar(l.scale)
        dummyMemo.updateMatrix()
        leavesRef.current.setMatrixAt(i, dummyMemo.matrix)
      }
      leavesRef.current.instanceMatrix.needsUpdate = true
    }

    if (snowRef.current) {
      const attr = snowRef.current.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < attr.count; i++) {
        let sy = attr.getY(i) - delta * 1.55
        if (sy < 18) sy = 52
        attr.setY(i, sy)
        attr.setX(i, attr.getX(i) + Math.sin(t * 0.6 + i) * delta * 0.45)
      }
      attr.needsUpdate = true
    }

    if (snowMatRef.current) {
      // Fade drifting snow out cleanly when panning into the pure sky-only zenith vista
      const skyFade = 1 - THREE.MathUtils.smoothstep(progressRef.current.t, 0.84, 0.98)
      snowMatRef.current.opacity = 0.56 * skyFade
    }

    if (cloudGroupRef.current) {
      cloudGroupRef.current.children.forEach((child, i) => {
        const c = clouds[i]
        if (!c) return
        child.position.x += delta * c.speed
        if (child.position.x > 72) child.position.x = -72
      })
    }
  })

  return (
    <>
      <instancedMesh ref={leavesRef} frustumCulled={false} args={[undefined, undefined, leavesData.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={leafTex} transparent alphaTest={0.2} side={THREE.DoubleSide} />
      </instancedMesh>
      <points ref={snowRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[snowPos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={snowMatRef}
          map={snowTex}
          size={0.42}
          color="#e2e8f0"
          transparent
          opacity={0.56}
          alphaTest={0.02}
          fog={false}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
      <group ref={cloudGroupRef}>
        {clouds.map((c) => (
          <mesh key={c.key} position={[c.x, c.y, c.z]}>
            <planeGeometry args={[c.w, c.h]} />
            <meshBasicMaterial map={cloudTex} transparent opacity={0.44} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </>
  )
}

function TrailPhotoEasel({
  src,
  position,
  rotationY,
  accent,
  onInspect,
  onHover,
}: {
  src: string
  position: [number, number, number]
  rotationY: number
  accent: string
  onInspect: (src: string) => void
  onHover: (hint: string | null) => void
}) {
  const tex = useLocalTexture(src)
  const frameRef = useRef<THREE.Group>(null)
  const photoMatRef = useRef<THREE.MeshBasicMaterial>(null)

  useEffect(() => {
    const mat = photoMatRef.current
    if (!mat || !tex) return
    mat.map = tex
    mat.color.set("#ffffff")
    mat.needsUpdate = true
  }, [tex])

  return (
    <group
      ref={frameRef}
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onInspect(src)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = "zoom-in"
        onHover("Click photograph to view full screen")
        if (frameRef.current) {
          gsap.to(frameRef.current.scale, { x: 1.07, y: 1.07, z: 1.07, duration: 0.3, ease: "power2.out" })
        }
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto"
        onHover(null)
        if (frameRef.current) {
          gsap.to(frameRef.current.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: "power2.out" })
        }
      }}
    >
      <mesh position={[-1.05, 1.25, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 2.5, 0.14]} />
        <meshStandardMaterial color="#3c2a1e" roughness={0.92} />
      </mesh>
      <mesh position={[1.05, 1.25, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 2.5, 0.14]} />
        <meshStandardMaterial color="#3c2a1e" roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.85, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[2.52, 1.72, 0.1]} />
        <meshStandardMaterial color="#1f242d" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.98, 0.08]}>
        <boxGeometry args={[2.52, 0.04, 0.06]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.2} />
      </mesh>
      {/* MeshBasicMaterial updated via ref ensures crisp true-color photos never blow out white */}
      <mesh position={[0, 1.85, 0.098]}>
        <planeGeometry args={[2.36, 1.56]} />
        <meshBasicMaterial ref={photoMatRef} color="#18181b" toneMapped={false} />
      </mesh>
    </group>
  )
}

const SUMMIT_ORIGIN = new THREE.Vector3(0, 0, 0)

function CampStation({
  chapter,
  math,
  idx,
  isSummit,
  onInspectPhoto,
  onHover,
}: {
  chapter: TrailChapter
  math: MountainMath
  idx: number
  isSummit: boolean
  onInspectPhoto: (src: string) => void
  onHover: (hint: string | null) => void
}) {
  const plaqueTex = useMemo(
    () =>
      createTrailPlaqueTexture({
        elevation: chapter.altitudeLabel,
        period: chapter.period,
        title: chapter.title,
        org: chapter.organization,
        accent: chapter.accent,
      }),
    [chapter]
  )

  useEffect(() => () => plaqueTex.dispose(), [plaqueTex])

  // Orient every station perpendicular to the incoming trail so plaque + all photos face the camera squarely
  const layout = useMemo(() => {
    const point = math.stationPoints[idx]
    const t = math.stationTs[idx]
    const tan = math.trailCurve.getTangentAt(t)
    const fx = tan.x
    const fz = tan.z
    const len = Math.hypot(fx, fz) || 1
    const nfx = fx / len
    const nfz = fz / len
    // Local +Z points back down the trail directly toward the camera (-tangent)
    const rotY = Math.atan2(-nfx, -nfz)
    const sinR = Math.sin(rotY)
    const cosR = Math.cos(rotY)

    const localGroundY = (lx: number, lz: number) => {
      const wx = point.x + lx * cosR + lz * sinR
      const wz = point.z - lx * sinR + lz * cosR
      return math.getHeight(wx, wz) - point.y
    }

    const plaqueX = -2.2
    const plaqueZ = 0.0
    const plaqueY = Math.max(-0.15, localGroundY(plaqueX, plaqueZ))

    const photos = chapter.photos.map((photoSrc, pIdx) => {
      let lx = 2.25
      let lz = 0.15
      let rY = -0.18
      if (pIdx === 1) {
        lx = 3.15
        lz = -2.1
        rY = -0.28
      } else if (pIdx >= 2) {
        lx = -3.15
        lz = -2.15
        rY = 0.28
      }
      return {
        src: photoSrc,
        pos: [lx, Math.max(-0.15, localGroundY(lx, lz)), lz] as [number, number, number],
        rotY: rY,
      }
    })

    return { point, rotY, plaquePos: [plaqueX, plaqueY, plaqueZ] as [number, number, number], photos, cairnY: Math.max(-0.15, localGroundY(0.0, -1.6)) }
  }, [math, idx, chapter.photos])

  return (
    <group position={[layout.point.x, layout.point.y, layout.point.z]} rotation={[0, layout.rotY, 0]}>
      <group position={layout.plaquePos} rotation={[0, 0.15, 0]}>
        <mesh position={[-1.15, 1.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 2.9, 0.18]} />
          <meshStandardMaterial color="#3c2a1e" roughness={0.92} />
        </mesh>
        <mesh position={[1.15, 1.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 2.9, 0.18]} />
          <meshStandardMaterial color="#3c2a1e" roughness={0.92} />
        </mesh>
        <mesh position={[0, 2.08, 0.08]} castShadow receiveShadow>
          <boxGeometry args={[2.9, 1.6, 0.12]} />
          <meshStandardMaterial color="#1f1712" roughness={0.85} />
        </mesh>
        <mesh position={[0, 2.08, 0.15]}>
          <planeGeometry args={[2.76, 1.48]} />
          <meshBasicMaterial map={plaqueTex} />
        </mesh>
        <mesh position={[1.45, 2.72, 0.18]} castShadow>
          <cylinderGeometry args={[0.1, 0.13, 0.28, 6]} />
          <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={2.2} />
        </mesh>
        <pointLight position={[1.45, 2.6, 0.4]} color="#fdba74" intensity={10} distance={11} decay={1.6} />
      </group>

      {layout.photos.map((p, pIdx) => (
        <TrailPhotoEasel
          key={`${chapter.id}-${p.src}-${pIdx}`}
          src={p.src}
          position={p.pos}
          rotationY={p.rotY}
          accent={chapter.accent}
          onInspect={onInspectPhoto}
          onHover={onHover}
        />
      ))}

      {/* Stacked River-Stone Trail Cairn */}
      <group position={[0.0, layout.cairnY, -1.6]}>
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial color="#64748b" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#788294" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.64, 0]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.95} />
        </mesh>
      </group>

      {isSummit && <SummitBasecampAndFlags summitPt={SUMMIT_ORIGIN} />}
    </group>
  )
}

function AlpineMountainWorld({
  targetProgressRef,
  smoothProgressRef,
  pointerRef,
  onProgressStep,
  onInspectPhoto,
  onHover,
}: {
  targetProgressRef: React.MutableRefObject<{ t: number }>
  smoothProgressRef: React.MutableRefObject<{ t: number }>
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
  onProgressStep: (stopIdx: number, pct: number) => void
  onInspectPhoto: (src: string) => void
  onHover: (hint: string | null) => void
}) {
  const math = useMemo(() => createMountainMath(), [])

  // Precompute exact guaranteed-unoccluded camera & lookAt rails riding STRICTLY ALONG the trail path
  // and build explicit sightline clearance corridors so NO tree ever blocks any station or transition
  const { camRailCurve, lookRailCurve, sightlineClearPts } = useMemo(() => {
    const camStops: THREE.Vector3[] = []
    const lookStops: THREE.Vector3[] = []
    const clearPts: Array<{ x: number; z: number }> = []

    for (let i = 0; i < CHAPTERS.length; i++) {
      const sp = math.stationPoints[i]
      // Stand directly down each station's forward normal so plaque + ALL photos sit square and HUGE in frame!
      const tan = math.trailCurve.getTangentAt(math.stationTs[i])
      const len = Math.hypot(tan.x, tan.z) || 1
      const backX = -tan.x / len
      const backZ = -tan.z / len
      const dist = i === CHAPTERS.length - 1 ? 7.8 : 6.8

      const cx = sp.x + backX * dist
      const cz = sp.z + backZ * dist
      const hCam = math.getHeight(cx, cz)
      const h35 = math.getHeight(sp.x + backX * (dist * 0.35), sp.z + backZ * (dist * 0.35))
      const h60 = math.getHeight(sp.x + backX * (dist * 0.6), sp.z + backZ * (dist * 0.6))

      const cy = Math.max(sp.y + 2.5, hCam + 2.35, h35 + 2.4, h60 + 2.45)
      const cVec = new THREE.Vector3(cx, cy, cz)
      camStops.push(cVec)
      lookStops.push(new THREE.Vector3(sp.x, sp.y + 2.0, sp.z))

      // Record dense points along every camera->station sightline to forbid tree spawning
      for (let step = 0; step <= 8; step++) {
        const f = step / 8
        clearPts.push({
          x: THREE.MathUtils.lerp(cVec.x, sp.x, f),
          z: THREE.MathUtils.lerp(cVec.z, sp.z, f),
        })
      }
    }

    // Stop 5: Summit Sky-Only Panorama (~68.5° pitch upward → bottom edge at +40.5° above horizon!)
    const spLast = math.stationPoints[CHAPTERS.length - 1]
    const skyCam = new THREE.Vector3(spLast.x, spLast.y + 5.6, spLast.z)
    const skyLook = new THREE.Vector3(spLast.x, spLast.y + 5.6 + 58.0, spLast.z - 22.0)
    camStops.push(skyCam)
    lookStops.push(skyLook)

    // Interleave terrain-cleared midpoints ONLY between stations so stops 0..5 stay EXACTLY anchored!
    const denseCamPts: THREE.Vector3[] = []
    const denseLookPts: THREE.Vector3[] = []
    for (let i = 0; i < camStops.length; i++) {
      denseCamPts.push(camStops[i])
      denseLookPts.push(lookStops[i])
      if (i < camStops.length - 1) {
        const mid = camStops[i].clone().lerp(camStops[i + 1], 0.5)
        if (i < CHAPTERS.length - 1) {
          const gh = math.getHeight(mid.x, mid.z)
          if (mid.y < gh + 2.8) mid.y = gh + 2.8
        }
        denseCamPts.push(mid)
        denseLookPts.push(lookStops[i].clone().lerp(lookStops[i + 1], 0.5))
      }
    }

    const cRail = new THREE.CatmullRomCurve3(denseCamPts, false, "centripetal")
    const lRail = new THREE.CatmullRomCurve3(denseLookPts, false, "centripetal")
    for (let s = 0; s <= 40; s++) {
      const p = cRail.getPoint(s / 40)
      clearPts.push({ x: p.x, z: p.z })
    }

    return {
      camRailCurve: cRail,
      lookRailCurve: lRail,
      sightlineClearPts: clearPts,
    }
  }, [math])

  const skyMatRef = useRef<THREE.ShaderMaterial>(null)
  const fogRef = useRef<THREE.Fog>(null)
  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight>(null)
  const camPosSmoothRef = useRef<THREE.Vector3 | null>(null)
  const lookPosSmoothRef = useRef<THREE.Vector3 | null>(null)
  const tempCamPtRef = useRef(new THREE.Vector3())
  const tempLookPtRef = useRef(new THREE.Vector3())
  const tempRightRef = useRef(new THREE.Vector3())
  const lastReportedStopRef = useRef(-1)
  const lastReportedPctRef = useRef(-1)

  const skyUniforms = useMemo(
    () => ({
      uProgress: { value: 0 },
      uTime: { value: 0 },
    }),
    []
  )

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta)
    // Single-stage smooth exponential tracking directly on progress eliminates double-lag jerk!
    const tgt = THREE.MathUtils.clamp(targetProgressRef.current.t, 0, 1)
    const cur = THREE.MathUtils.lerp(smoothProgressRef.current.t, tgt, 1 - Math.exp(-dt * 4.4))
    smoothProgressRef.current.t = cur

    const vistaU = THREE.MathUtils.smoothstep(cur, 0.8, 1.0)

    tempCamPtRef.current.copy(camRailCurve.getPoint(cur))
    tempLookPtRef.current.copy(lookRailCurve.getPoint(cur))

    // Gentle pointer parallax aligned with the view plane
    const viewDirX = tempLookPtRef.current.x - tempCamPtRef.current.x
    const viewDirZ = tempLookPtRef.current.z - tempCamPtRef.current.z
    const vLen = Math.hypot(viewDirX, viewDirZ) || 1
    tempRightRef.current.set(-viewDirZ / vLen, 0, viewDirX / vLen)

    tempCamPtRef.current.addScaledVector(tempRightRef.current, pointerRef.current.x * 0.45)
    tempCamPtRef.current.y += pointerRef.current.y * 0.22
    tempLookPtRef.current.addScaledVector(tempRightRef.current, pointerRef.current.x * (0.75 + vistaU * 1.4))
    tempLookPtRef.current.y += pointerRef.current.y * (0.35 + vistaU * 0.75)

    // Smooth parallax-only damping so camera position & lookAt stay 100% phase-locked to the spline
    if (!camPosSmoothRef.current || !lookPosSmoothRef.current) {
      camPosSmoothRef.current = tempCamPtRef.current.clone()
      lookPosSmoothRef.current = tempLookPtRef.current.clone()
    } else {
      const a = 1 - Math.exp(-dt * 12.0)
      camPosSmoothRef.current.lerp(tempCamPtRef.current, a)
      lookPosSmoothRef.current.lerp(tempLookPtRef.current, a)
    }

    state.camera.position.copy(camPosSmoothRef.current)
    state.camera.lookAt(lookPosSmoothRef.current)

    if (skyMatRef.current) {
      skyMatRef.current.uniforms.uProgress.value = cur
      skyMatRef.current.uniforms.uTime.value = state.clock.getElapsedTime()
    }

    const hCol = getHorizonColor(cur)
    if (fogRef.current) {
      fogRef.current.color.copy(hCol)
      fogRef.current.near = THREE.MathUtils.lerp(24, 38, cur)
      fogRef.current.far = THREE.MathUtils.lerp(116, 160, cur)
    }

    if (sunLightRef.current) {
      const l = sunLightRef.current
      if (!l.target.parent) state.scene.add(l.target)
      const bx = tempCamPtRef.current.x
      const by = tempCamPtRef.current.y
      const bz = tempCamPtRef.current.z
      l.position.set(bx + 28, by + THREE.MathUtils.lerp(36, 28, cur), bz + 18)
      l.target.position.set(bx, by - 4, bz - 18)
      l.target.updateMatrixWorld()

      const dayCol = new THREE.Color("#fff3d6")
      const sunCol = new THREE.Color("#ffae70")
      const moonCol = new THREE.Color("#b4d2ff")
      l.color.copy(cur < 0.45 ? dayCol.lerp(sunCol, cur / 0.45) : sunCol.lerp(moonCol, (cur - 0.45) / 0.55))
      l.intensity = THREE.MathUtils.lerp(2.7, 1.45, cur)
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.color.copy(new THREE.Color("#a5d8ff")).lerp(new THREE.Color("#334a85"), cur)
      hemiLightRef.current.groundColor.set(cur < 0.5 ? "#38472e" : "#182235")
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.95, 0.56, cur)
    }

    const pct = Math.round(cur * 100)
    let stopIdx = 0
    let bestDist = Infinity
    for (let k = 0; k < STOP_PROGRESS.length; k++) {
      const d = Math.abs(cur - STOP_PROGRESS[k])
      if (d < bestDist) {
        bestDist = d
        stopIdx = k
      }
    }
    if (stopIdx !== lastReportedStopRef.current || Math.abs(pct - lastReportedPctRef.current) >= 1) {
      lastReportedStopRef.current = stopIdx
      lastReportedPctRef.current = pct
      onProgressStep(stopIdx, pct)
    }
  })

  return (
    <>
      <fog ref={fogRef} attach="fog" args={["#d8b992", 24, 116]} />

      <mesh>
        <sphereGeometry args={[210, 40, 28]} />
        <shaderMaterial
          ref={skyMatRef}
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
        />
      </mesh>

      <SummitSkyObjects progressRef={smoothProgressRef} />

      <hemisphereLight ref={hemiLightRef} args={["#a5d8ff", "#38472e", 0.95]} />
      <directionalLight
        ref={sunLightRef}
        castShadow
        intensity={2.7}
        position={[28, 38, 18]}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-camera-near={5}
        shadow-camera-far={120}
      />

      <MountainTerrainMesh math={math} />
      <DenseAlpineEcology math={math} sightlineClearPts={sightlineClearPts} />
      <MountainParticlesAndClouds progressRef={smoothProgressRef} />

      {CHAPTERS.map((ch, idx) => (
        <CampStation
          key={ch.id}
          chapter={ch}
          math={math}
          idx={idx}
          isSummit={idx === CHAPTERS.length - 1}
          onInspectPhoto={onInspectPhoto}
          onHover={onHover}
        />
      ))}
    </>
  )
}

class MountainBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#090d16] text-zinc-300">
          WebGL 3D scene unavailable on this device.
        </div>
      )
    }
    return this.props.children
  }
}

export function ExperienceContent({
  onSidebarToggle,
}: {
  onSidebarToggle?: (open: boolean) => void
}) {
  const [activeStop, setActiveStop] = useState(0)
  const [scrollPct, setScrollPct] = useState(0)
  const [hoverHint, setHoverHint] = useState<string | null>(null)
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null)

  const targetProgressRef = useRef({ t: 0 })
  const smoothProgressRef = useRef({ t: 0 })
  const pointerRef = useRef({ x: 0, y: 0 })
  const touchYRef = useRef<number | null>(null)
  const tweenRef = useRef<gsap.core.Tween | null>(null)
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastDirRef = useRef(0)
  const autoSidebarStateRef = useRef<"expanded" | "collapsed">("expanded")

  const clearSnapTimer = useCallback(() => {
    if (snapTimerRef.current) {
      clearTimeout(snapTimerRef.current)
      snapTimerRef.current = null
    }
  }, [])

  const glideToStop = useCallback(
    (stopIdx: number, duration = 1.15) => {
      clearSnapTimer()
      const safe = Math.max(0, Math.min(STOP_COUNT - 1, stopIdx))
      tweenRef.current?.kill()
      tweenRef.current = gsap.to(targetProgressRef.current, {
        t: STOP_PROGRESS[safe] ?? 0,
        duration,
        ease: "power3.inOut",
      })
    },
    [clearSnapTimer]
  )

  const scheduleSnapToStop = useCallback(() => {
    clearSnapTimer()
    // Calm 520ms settle timer stops fighting discrete notched mouse-wheel clicks
    snapTimerRef.current = setTimeout(() => {
      const cur = targetProgressRef.current.t
      const nearestIdx = Math.round(cur / 0.2)
      let targetIdx = Math.max(0, Math.min(STOP_COUNT - 1, nearestIdx))

      const dir = lastDirRef.current
      const stopT = STOP_PROGRESS[targetIdx] ?? 0
      if (dir > 0 && cur > stopT + 0.045 && targetIdx < STOP_COUNT - 1) {
        targetIdx += 1
      } else if (dir < 0 && cur < stopT - 0.045 && targetIdx > 0) {
        targetIdx -= 1
      }

      tweenRef.current?.kill()
      tweenRef.current = gsap.to(targetProgressRef.current, {
        t: STOP_PROGRESS[targetIdx] ?? 0,
        duration: 0.95,
        ease: "power2.inOut",
      })
      lastDirRef.current = 0
    }, 520)
  }, [clearSnapTimer])

  const handleProgressStep = useCallback(
    (stopIdx: number, pct: number) => {
      setActiveStop(stopIdx)
      setScrollPct(pct)
      // Auto-minimize sidebar while climbing, maximize automatically at the summit summary!
      if (stopIdx === CHAPTERS.length) {
        if (autoSidebarStateRef.current !== "expanded") {
          autoSidebarStateRef.current = "expanded"
          onSidebarToggle?.(true)
        }
      } else if (pct >= 4 && autoSidebarStateRef.current !== "collapsed") {
        autoSidebarStateRef.current = "collapsed"
        onSidebarToggle?.(false)
      }
    },
    [onSidebarToggle]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightboxSrc) {
        if (e.key === "Escape") setLightboxSrc(null)
        return
      }
      if (e.key === "ArrowDown" || e.key === "ArrowRight") glideToStop(activeStop + 1, 1.05)
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") glideToStop(activeStop - 1, 1.05)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [activeStop, glideToStop, lightboxSrc])

  useEffect(
    () => () => {
      tweenRef.current?.kill()
      clearSnapTimer()
    },
    [clearSnapTimer]
  )

  const isStarrySummary = activeStop === CHAPTERS.length
  const currentChapter = CHAPTERS[Math.min(activeStop, CHAPTERS.length - 1)]

  return (
    <div
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
        pointerRef.current.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2
      }}
      onWheel={(e) => {
        if (lightboxSrc) return
        tweenRef.current?.kill()
        const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
        const clamped = THREE.MathUtils.clamp(rawDelta, -180, 180)
        if (Math.abs(clamped) < 1) return
        lastDirRef.current = clamped > 0 ? 1 : -1
        targetProgressRef.current.t = THREE.MathUtils.clamp(
          targetProgressRef.current.t + clamped * 0.0005,
          0,
          1
        )
        scheduleSnapToStop()
      }}
      onTouchStart={(e) => {
        clearSnapTimer()
        touchYRef.current = e.touches[0]?.clientY ?? null
      }}
      onTouchMove={(e) => {
        if (lightboxSrc || touchYRef.current === null) return
        const cy = e.touches[0]?.clientY ?? touchYRef.current
        const dy = touchYRef.current - cy
        touchYRef.current = cy
        if (Math.abs(dy) < 0.5) return
        lastDirRef.current = dy > 0 ? 1 : -1
        tweenRef.current?.kill()
        targetProgressRef.current.t = THREE.MathUtils.clamp(targetProgressRef.current.t + dy * 0.0019, 0, 1)
      }}
      onTouchEnd={() => {
        touchYRef.current = null
        scheduleSnapToStop()
      }}
      className="relative h-full w-full overflow-hidden bg-[#0c1626] text-white select-none"
    >
      <div className="absolute inset-0 z-0">
        <MountainBoundary>
          <Canvas
            shadows="soft"
            dpr={[1, 2]}
            camera={{ position: [-3.5, 4.5, 22], fov: 56, near: 0.3, far: 280 }}
          >
            <AlpineMountainWorld
              targetProgressRef={targetProgressRef}
              smoothProgressRef={smoothProgressRef}
              pointerRef={pointerRef}
              onProgressStep={handleProgressStep}
              onInspectPhoto={(src) => setLightboxSrc(src)}
              onHover={setHoverHint}
            />
          </Canvas>
        </MountainBoundary>
      </div>

      {/* Subtle Atmospheric Scrims */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/55 via-black/15 to-transparent z-10" />
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/82 via-black/38 to-transparent z-10 transition-all duration-700 ${isStarrySummary ? "h-28" : "h-44"
          }`}
      />

      {/* Top Left Telemetry (padded away from floating close X button on right) */}
      <header className="pointer-events-none relative z-20 flex flex-wrap items-start justify-between gap-4 px-6 sm:px-10 pt-6 pr-20 sm:pr-24">
        {isStarrySummary ? (
          <div className="space-y-1 drop-shadow-[0_2px_14px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.26em] text-sky-300 font-bold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>4,840m Summit Panorama · Starry Night Sky</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-white">
              The Climb So Far
            </h1>
          </div>
        ) : (
          <div className="space-y-1 max-w-2xl drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-[0.22em] text-stone-100">
              <span style={{ color: currentChapter.accent }} className="inline-flex items-center gap-1.5 font-bold">
                <Mountain className="h-3.5 w-3.5" />
                {currentChapter.altitudeLabel}
              </span>
              <span className="text-white/40">/</span>
              <span>{currentChapter.timeLabel}</span>
              <span className="text-white/40">/</span>
              <span>{currentChapter.period}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-white">
              {currentChapter.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
              <span style={{ color: currentChapter.accent }} className="font-semibold">
                {currentChapter.organization}
              </span>
              <span className="inline-flex items-center gap-1 text-stone-200/85">
                <MapPin className="h-3 w-3" />
                {currentChapter.location}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-baseline gap-2 border-l-2 border-white/40 pl-4 font-mono drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
          <span className="text-2xl sm:text-4xl font-bold tabular-nums text-white">
            <NumberFlow value={isStarrySummary ? 4840 : currentChapter.altitude} suffix="m" />
          </span>
        </div>
      </header>

      {/* Full-Sky Organic Constellation Summary Spread Across the Entire Starry Night */}
      {isStarrySummary && (
        <section className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {/* Desktop: Full-Bleed Ascending Constellation Arc Spanning Left to Right */}
          <div className="hidden md:block relative h-full w-full">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <linearGradient id="constellation-arc-grad" x1="0%" y1="60%" x2="100%" y2="30%">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.85" />
                  <stop offset="28%" stopColor="#34d399" stopOpacity="0.8" />
                  <stop offset="52%" stopColor="#fb923c" stopOpacity="0.8" />
                  <stop offset="76%" stopColor="#a78bfa" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.9" />
                </linearGradient>
              </defs>

              {/* Recognizable Real Background Constellations in Open Velvet Pockets */}
              {BG_CONSTELLATIONS.map((c) => (
                <g key={c.name} opacity="0.58">
                  {c.links.map(([a, b], lIdx) => (
                    <line
                      key={`${c.name}-l-${lIdx}`}
                      x1={c.pts[a][0]}
                      y1={c.pts[a][1]}
                      x2={c.pts[b][0]}
                      y2={c.pts[b][1]}
                      stroke="rgba(186, 230, 253, 0.34)"
                      strokeWidth="0.9"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {c.pts.map(([px, py], pIdx) => (
                    <circle
                      key={`${c.name}-p-${pIdx}`}
                      cx={px}
                      cy={py}
                      r="0.24"
                      fill="#e0f2fe"
                    />
                  ))}
                </g>
              ))}

              {/* Main 5-Milestone Constellation Arc (Connecting Star Centers Cleanly Behind Zero Text!) */}
              <motion.path
                d={`M ${SKY_NODES.map((n) => `${n.x} ${n.y}`).join(" L ")}`}
                fill="none"
                stroke="url(#constellation-arc-grad)"
                strokeWidth="1.4"
                strokeOpacity="0.88"
                strokeDasharray="1.8 1.2"
                vectorEffect="non-scaling-stroke"
                initial={{ pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>

            {/* Whisper-Faint Constellation Labels */}
            {BG_CONSTELLATIONS.map((c) => (
              <div
                key={`lbl-${c.name}`}
                style={{
                  left: `${c.pts[0][0]}%`,
                  top: `${c.pts[0][1] - 3.6}%`,
                }}
                className="pointer-events-none absolute text-[8px] font-mono uppercase tracking-[0.28em] text-sky-200/35"
              >
                {c.name}
              </div>
            ))}

            {CHAPTERS.map((ch, idx) => {
              const node = SKY_NODES[idx] ?? SKY_NODES[0]
              const labelAlign =
                node.align === "left"
                  ? "items-start text-left left-0"
                  : node.align === "right"
                    ? "items-end text-right right-0"
                    : "items-center text-center left-1/2 -translate-x-1/2"
              const labelVertical = node.labelSide === "above" ? "bottom-7" : "top-7"

              return (
                <motion.button
                  key={ch.id}
                  type="button"
                  onClick={() => glideToStop(idx, 1.25)}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.12 + idx * 0.09, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  className="pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
                >
                  {/* Luminous Star Anchor + Halo Ring */}
                  <span className="relative flex items-center justify-center h-6 w-6">
                    <span
                      style={{ borderColor: ch.accent }}
                      className="absolute inset-0 rounded-full border opacity-45 scale-100 group-hover:scale-150 transition-transform duration-300"
                    />
                    <span
                      style={{
                        backgroundColor: ch.accent,
                        boxShadow: `0 0 18px ${ch.accent}, 0 0 38px ${ch.accent}99`,
                      }}
                      className="h-3 w-3 rounded-full"
                    />
                  </span>

                  {/* Floating Sky Annotation (Zero Boxes, Crisp Legibility Across Stars & Aurora) */}
                  <div
                    className={`absolute ${labelVertical} ${labelAlign} flex flex-col w-44 xl:w-52`}
                    style={{
                      textShadow: "0 2px 14px rgba(2,6,23,0.95), 0 0 28px rgba(2,6,23,0.9)",
                    }}
                  >
                    <div
                      style={{ color: ch.accent }}
                      className="text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
                    >
                      {ch.altitudeLabel.split(" ")[0]} · {node.shortYear}
                    </div>
                    <div className="text-sm lg:text-[15px] font-bold text-white capitalize leading-snug group-hover:text-sky-200 transition-colors mt-0.5">
                      {ch.title}
                    </div>
                    <div className="text-[11px] text-sky-100/85 mt-0.5">{ch.organization}</div>
                    <p className="text-[11px] text-stone-200/80 mt-1 line-clamp-2 leading-snug">
                      {ch.achievements[0] ?? ch.description}
                    </p>
                  </div>
                </motion.button>
              )
            })}
          </div>

          {/* Mobile: Clean Full-Height Staggered Star List */}
          <div className="md:hidden pointer-events-auto absolute left-5 right-12 top-[22%] bottom-16 overflow-y-auto flex flex-col justify-center gap-4">
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => glideToStop(idx, 1.1)}
                className="flex items-start gap-3 text-left cursor-pointer focus:outline-none"
                style={{ textShadow: "0 2px 12px rgba(2,6,23,0.95)" }}
              >
                <span
                  style={{
                    backgroundColor: ch.accent,
                    boxShadow: `0 0 14px ${ch.accent}`,
                  }}
                  className="mt-1.5 h-2.5 w-2.5 rounded-full shrink-0"
                />
                <div>
                  <div style={{ color: ch.accent }} className="text-[10px] font-mono font-bold uppercase tracking-[0.18em]">
                    {ch.altitudeLabel.split(" ")[0]} · {SKY_NODES[idx]?.shortYear ?? ch.period}
                  </div>
                  <div className="text-sm font-bold text-white capitalize">{ch.title}</div>
                  <div className="text-[11px] text-sky-100/80">{ch.organization}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Right Interactive Altitude Navigation Ticks (absolute inside stage — never overlaps sidebar) */}
      <nav className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-30 flex flex-col items-end gap-3">
        {[
          { stopIdx: 5, label: "Summit Sky", accent: "#a5f3fc" },
          ...[...CHAPTERS].reverse().map((c) => ({
            stopIdx: CHAPTERS.findIndex((x) => x.id === c.id),
            label: c.altitudeLabel,
            accent: c.accent,
          })),
        ].map((item) => {
          const active = item.stopIdx === activeStop
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => glideToStop(item.stopIdx)}
              className="group flex items-center gap-2 cursor-pointer focus:outline-none"
            >
              <span
                className={`text-[10px] font-mono uppercase tracking-[0.16em] transition-all ${active ? "text-white font-bold opacity-100" : "text-white/70 opacity-0 group-hover:opacity-100"
                  }`}
              >
                {item.label}
              </span>
              <span
                style={{
                  backgroundColor: active ? item.accent : "rgba(255,255,255,0.45)",
                  width: active ? 28 : 12,
                }}
                className="h-[2.5px] transition-all duration-300 shadow-[0_0_8px_rgba(0,0,0,0.65)]"
              />
            </button>
          )
        })}
      </nav>

      {/* Bottom Dynamic Overlay (absolute inside stage so sidebar NEVER clips left text!) */}
      <footer className="absolute bottom-0 inset-x-0 z-20 px-6 sm:px-10 pb-5 space-y-3 pointer-events-none">
        {!isStarrySummary && (
          <div className="grid grid-cols-1 md:grid-cols-12 items-end gap-4 border-t border-white/20 pt-3">
            <p className="md:col-span-5 text-xs text-stone-100/90 leading-relaxed">
              {hoverHint ?? currentChapter.description}
            </p>
            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
              {currentChapter.achievements.slice(0, 4).map((ach, i) => (
                <div key={i} className="flex items-baseline gap-2 text-[11px] text-stone-100">
                  <span style={{ color: currentChapter.accent }} className="font-mono font-bold">
                    0{i + 1}
                  </span>
                  <span className="line-clamp-1">{ach}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <div className="h-[2px] flex-1 bg-white/20 overflow-hidden">
            <div
              style={{
                width: `${scrollPct}%`,
                backgroundColor: isStarrySummary ? "#a5f3fc" : currentChapter.accent,
              }}
              className="h-full"
            />
          </div>
          <button
            type="button"
            onClick={() => glideToStop(isStarrySummary ? 0 : CHAPTERS.length, 1.5)}
            className="pointer-events-auto inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-white/90 hover:text-white border-b border-white/30 hover:border-white pb-0.5 transition-colors cursor-pointer shrink-0"
          >
            {isStarrySummary ? (
              <>
                <RotateCcw className="h-3 w-3 text-sky-300" />
                <span>Replay Climb</span>
              </>
            ) : (
              <>
                <span>Skip to Summary</span>
                <FastForward className="h-3 w-3" style={{ color: currentChapter.accent }} />
              </>
            )}
          </button>
          <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-stone-200 shrink-0">
            <ArrowUp className="h-3 w-3" />
            <span>{isStarrySummary ? "Scroll Up" : "Scroll"}</span>
            <ArrowDown className="h-3 w-3" style={{ color: isStarrySummary ? "#a5f3fc" : currentChapter.accent }} />
          </div>
        </div>
      </footer>

      {lightboxSrc && (
        <div
          onClick={() => setLightboxSrc(null)}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 p-6 cursor-zoom-out"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close photograph"
            className="absolute top-6 right-6 p-2 border border-white/30 text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxSrc}
            alt="Mountain milestone photograph"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86vh] max-w-[90vw] object-contain cursor-default"
          />
        </div>
      )}
    </div>
  )
}
