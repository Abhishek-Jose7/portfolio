import { createNoise2D } from "simplex-noise"
import * as THREE from "three"

/**
 * Deterministic Mulberry32 PRNG so React 19 Compiler purity rules are respected
 * and the mountain world builds identically on every mount.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface MountainMath {
  trailCurve: THREE.CatmullRomCurve3
  stationTs: number[]
  stationPoints: THREE.Vector3[]
  getHeight: (x: number, z: number) => number
  getTrailDistance: (x: number, z: number) => { dist: number; closest: THREE.Vector3; t: number }
  getNormal: (x: number, z: number) => THREE.Vector3
}

/**
 * Builds a single continuous alpine mountain heightfield sloping organically from
 * a sunlit lush forest base valley (z ≈ +28, y ≈ 0.5) up through winding switchbacks
 * to a snow-capped rocky summit plateau (z ≈ -82, y ≈ 36).
 */
export function createMountainMath(): MountainMath {
  const rng = createSeededRandom(20250519)
  const noiseA = createNoise2D(rng)
  const noiseB = createNoise2D(rng)
  const noiseC = createNoise2D(rng)

  const fbm = (x: number, z: number, octaves = 4): number => {
    let val = 0
    let amp = 1
    let freq = 1
    let norm = 0
    for (let i = 0; i < octaves; i++) {
      const n =
        i % 3 === 0
          ? noiseA(x * freq, z * freq)
          : i % 3 === 1
            ? noiseB(x * freq, z * freq)
            : noiseC(x * freq, z * freq)
      val += n * amp
      norm += amp
      amp *= 0.48
      freq *= 2.08
    }
    return val / norm
  }

  // Smooth sweeping switchback waypoints (X, Z) from open base trailhead up to summit peak
  const rawWaypoints: Array<[number, number]> = [
    [0, 30],      // Generous open trailhead lead-in
    [-3.2, 16],   // Station 0: Base Forest Clearing (2021 Stanford ML)
    [3.5, 4],     // Gentle curve right through pine grove
    [7.8, -8],    // Station 1: Sun-dappled Mid Forest (2023 Human)
    [1.2, -21],   // Gentle curve left across meadow
    [-7.5, -33],  // Station 2: Sunset Meadow (2024 GDSC Workforce)
    [-1.0, -46],  // Gentle curve right toward treeline
    [6.5, -58],   // Station 3: Twilight Rocky Ridge (2024-28 Fr. CRCE)
    [1.5, -70],   // Final ridge switchback
    [0, -82],     // Station 4: Starry Midnight Summit (2025 Technical Associate)
  ]

  // Raw base elevation function before trail leveling
  const rawElevation = (x: number, z: number): number => {
    // Main mountain slope factor along Z (from +32 base up to -86 peak)
    const u = THREE.MathUtils.clamp((28 - z) / 112, 0, 1.15)
    const mainSlope = Math.pow(Math.min(u, 1.0), 1.28) * 35.5

    // Summit peak cone behind z = -82 + natural flanking mountain ridges
    const dxSummit = x
    const dzSummit = z + 86
    const summitDist = Math.hypot(dxSummit * 0.72, dzSummit * 0.85)
    const summitBump = Math.max(0, 1 - summitDist / 34) * 5.2

    // Flanking valley amphitheater ridges framing left and right sightlines
    const valleyWall = Math.pow(Math.min(Math.abs(x) / 38, 1.5), 1.75) * 14.5
    const ridgeNoise = fbm(x * 0.032, z * 0.032, 4) * (4.2 + u * 5.5)
    const detailNoise = fbm(x * 0.11, z * 0.11, 2) * (0.9 + u * 1.4)

    // Keep summit top nicely flattened for the overlook shrine & campfire
    const summitFlatDist = Math.hypot(x, z + 82)
    const flatBlend = THREE.MathUtils.smoothstep(summitFlatDist, 4.5, 13.5)

    // Distant jagged alpine backdrop peaks behind the summit
    const backPeakLeft =
      z < -75 ? Math.max(0, 1 - Math.hypot(x + 36, z + 116) / 34) * 28 : 0
    const backPeakRight =
      z < -75 ? Math.max(0, 1 - Math.hypot(x - 40, z + 122) / 36) * 32 : 0
    const backPeakCenter =
      z < -92 ? Math.max(0, 1 - Math.hypot(x - 4, z + 132) / 32) * 24 : 0

    // Base meadow gentle dip right at trailhead
    const baseFlat = THREE.MathUtils.smoothstep(Math.hypot(x, z - 17), 5.0, 16.0)

    const organic = (ridgeNoise + detailNoise) * flatBlend * (0.28 + 0.72 * baseFlat)
    return mainSlope + summitBump * 0.35 + valleyWall * 0.65 + organic + backPeakLeft + backPeakRight + backPeakCenter
  }

  // Centripetal Catmull-Rom prevents overshoot/cusps on curving switchbacks
  const tempPts = rawWaypoints.map(([x, z]) => new THREE.Vector3(x, rawElevation(x, z), z))
  const preCurve = new THREE.CatmullRomCurve3(tempPts, false, "centripetal")

  // Sample dense lookup points for super-fast nearest-trail-distance checks
  const sampleCount = 360
  const samples: Array<{ pt: THREE.Vector3; t: number; smoothY: number }> = []
  for (let i = 0; i <= sampleCount; i++) {
    const t = i / sampleCount
    const pt = preCurve.getPointAt(t)
    samples.push({ pt, t, smoothY: pt.y })
  }
  // Smooth the trail Y thoroughly so camera and trail glide smoothly without dips
  for (let pass = 0; pass < 10; pass++) {
    for (let i = 1; i < samples.length - 1; i++) {
      samples[i].smoothY =
        samples[i - 1].smoothY * 0.25 + samples[i].smoothY * 0.5 + samples[i + 1].smoothY * 0.25
    }
  }
  samples.forEach((s) => {
    s.pt.y = s.smoothY
  })

  const getTrailDistance = (x: number, z: number) => {
    let bestDistSq = Infinity
    let best = samples[0]
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i]
      const dx = x - s.pt.x
      const dz = z - s.pt.z
      const dSq = dx * dx + dz * dz
      if (dSq < bestDistSq) {
        bestDistSq = dSq
        best = s
      }
    }
    return { dist: Math.sqrt(bestDistSq), closest: best.pt, t: best.t }
  }

  // Final carved elevation blending terrain seamlessly into the flattened trail & camp pads
  const campCenters: Array<{ x: number; z: number; r: number }> = [
    { x: -3.2, z: 16, r: 5.5 },
    { x: 7.8, z: -8, r: 5.5 },
    { x: -7.5, z: -33, r: 5.5 },
    { x: 6.5, z: -58, r: 5.5 },
    { x: 0, z: -82, r: 7.5 },
  ]
  const campElevs = campCenters.map((c) => {
    const info = getTrailDistance(c.x, c.z)
    return { ...c, y: info.closest.y }
  })

  const getHeight = (x: number, z: number): number => {
    let h = rawElevation(x, z)
    const tr = getTrailDistance(x, z)
    const pathInfluence = 1 - THREE.MathUtils.smoothstep(tr.dist, 2.2, 6.2)
    if (pathInfluence > 0) {
      h = THREE.MathUtils.lerp(h, tr.closest.y, pathInfluence * 0.92)
    }

    for (let i = 0; i < campElevs.length; i++) {
      const c = campElevs[i]
      const d = Math.hypot(x - c.x, z - c.z)
      if (d < c.r + 4.5) {
        const blend = 1 - THREE.MathUtils.smoothstep(d, c.r * 0.6, c.r + 4.5)
        h = THREE.MathUtils.lerp(h, c.y, blend * 0.96)
      }
    }
    return h
  }

  // Re-sample exact smooth centripetal trail curve sitting cleanly on carved terrain
  const finalCurvePts = rawWaypoints.map(([x, z]) => new THREE.Vector3(x, getHeight(x, z), z))
  const trailCurve = new THREE.CatmullRomCurve3(finalCurvePts, false, "centripetal")

  // Match station normalized `t` parameters to exact camp coordinates
  const stationTs = campCenters.map((c) => getTrailDistance(c.x, c.z).t)
  const stationPoints = stationTs.map((t) => {
    const p = trailCurve.getPointAt(t)
    return new THREE.Vector3(p.x, getHeight(p.x, p.z), p.z)
  })

  const getNormal = (x: number, z: number): THREE.Vector3 => {
    const eps = 0.35
    const hL = getHeight(x - eps, z)
    const hR = getHeight(x + eps, z)
    const hD = getHeight(x, z - eps)
    const hU = getHeight(x, z + eps)
    return new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize()
  }

  return {
    trailCurve,
    stationTs,
    stationPoints,
    getHeight,
    getTrailDistance,
    getNormal,
  }
}

/* -------------------------------------------------------------------------- */
/* Procedural High-Craft Canvas PBR Textures (zero external CDN dependencies) */
/* -------------------------------------------------------------------------- */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  return [c, c.getContext("2d")]
}

export function createBarkTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const rng = createSeededRandom(1101)
  const [cCol, ctxCol] = makeCanvas(256, 512)
  const [cBump, ctxBump] = makeCanvas(256, 512)

  if (ctxCol && ctxBump) {
    ctxCol.fillStyle = "#3f2b1d"
    ctxCol.fillRect(0, 0, 256, 512)
    ctxBump.fillStyle = "#666666"
    ctxBump.fillRect(0, 0, 256, 512)

    for (let i = 0; i < 420; i++) {
      const x = rng() * 256
      const y = rng() * 512
      const w = 2 + rng() * 6
      const h = 24 + rng() * 76
      const shade = rng()
      ctxCol.fillStyle =
        shade > 0.72
          ? `rgba(92, 68, 48, ${0.35 + rng() * 0.3})`
          : shade > 0.25
            ? `rgba(42, 27, 18, ${0.45 + rng() * 0.35})`
            : `rgba(54, 72, 42, ${0.22 + rng() * 0.25})` // subtle lichen moss
      ctxCol.fillRect(x, y, w, h)

      const bv = Math.floor(40 + shade * 180)
      ctxBump.fillStyle = `rgb(${bv},${bv},${bv})`
      ctxBump.fillRect(x, y, w, h)
    }
  }

  const map = new THREE.CanvasTexture(cCol)
  const bumpMap = new THREE.CanvasTexture(cBump)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping
  map.repeat.set(1, 2.2)
  bumpMap.repeat.set(1, 2.2)
  return { map, bumpMap }
}

export function createRockTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const rng = createSeededRandom(2202)
  const [cCol, ctxCol] = makeCanvas(256, 256)
  const [cBump, ctxBump] = makeCanvas(256, 256)

  if (ctxCol && ctxBump) {
    ctxCol.fillStyle = "#5c626e"
    ctxCol.fillRect(0, 0, 256, 256)
    ctxBump.fillStyle = "#808080"
    ctxBump.fillRect(0, 0, 256, 256)

    for (let i = 0; i < 1600; i++) {
      const x = rng() * 256
      const y = rng() * 256
      const r = 1.5 + rng() * 8
      const s = rng()
      ctxCol.fillStyle =
        s > 0.7
          ? `rgba(148, 156, 170, ${0.22 + rng() * 0.25})`
          : s > 0.22
            ? `rgba(52, 56, 66, ${0.28 + rng() * 0.3})`
            : `rgba(88, 108, 78, ${0.2 + rng() * 0.22})`
      ctxCol.beginPath()
      ctxCol.arc(x, y, r, 0, Math.PI * 2)
      ctxCol.fill()

      const bv = Math.floor(30 + s * 200)
      ctxBump.fillStyle = `rgba(${bv},${bv},${bv},0.45)`
      ctxBump.beginPath()
      ctxBump.arc(x, y, r, 0, Math.PI * 2)
      ctxBump.fill()
    }

    // Crisp hairline granite fractures
    ctxCol.strokeStyle = "rgba(24, 28, 36, 0.55)"
    ctxBump.strokeStyle = "rgba(10, 10, 10, 0.85)"
    for (let i = 0; i < 24; i++) {
      let x = rng() * 256
      let y = rng() * 256
      ctxCol.beginPath()
      ctxBump.beginPath()
      ctxCol.moveTo(x, y)
      ctxBump.moveTo(x, y)
      for (let j = 0; j < 5; j++) {
        x += (rng() - 0.5) * 48
        y += (rng() - 0.5) * 48
        ctxCol.lineTo(x, y)
        ctxBump.lineTo(x, y)
      }
      ctxCol.lineWidth = 1.2
      ctxBump.lineWidth = 1.8
      ctxCol.stroke()
      ctxBump.stroke()
    }
  }

  const map = new THREE.CanvasTexture(cCol)
  const bumpMap = new THREE.CanvasTexture(cBump)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping
  return { map, bumpMap }
}

export function createTerrainDetailBump(): THREE.CanvasTexture {
  const rng = createSeededRandom(3303)
  const [c, ctx] = makeCanvas(256, 256)
  if (ctx) {
    ctx.fillStyle = "#808080"
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2400; i++) {
      const v = Math.floor(40 + rng() * 175)
      ctx.fillStyle = `rgba(${v},${v},${v},0.32)`
      ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 5, 2 + rng() * 5)
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(28, 32)
  return tex
}

export function createSoftCloudTexture(): THREE.CanvasTexture {
  const rng = createSeededRandom(4404)
  const [c, ctx] = makeCanvas(256, 128)
  if (ctx) {
    ctx.clearRect(0, 0, 256, 128)
    for (let i = 0; i < 18; i++) {
      const x = 44 + rng() * 168
      const y = 38 + rng() * 52
      const rx = 28 + rng() * 38
      const g = ctx.createRadialGradient(x, y, 2, x, y, rx)
      g.addColorStop(0, "rgba(255, 255, 255, 0.34)")
      g.addColorStop(0.5, "rgba(235, 240, 255, 0.14)")
      g.addColorStop(1, "rgba(255, 255, 255, 0)")
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, rx, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createSoftCircleTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64)
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64)
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30)
    g.addColorStop(0, "rgba(255, 255, 255, 1)")
    g.addColorStop(0.28, "rgba(255, 255, 255, 0.85)")
    g.addColorStop(0.62, "rgba(220, 235, 255, 0.25)")
    g.addColorStop(1, "rgba(255, 255, 255, 0)")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createLeafTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64)
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64)
    ctx.fillStyle = "#ffffff"
    ctx.beginPath()
    ctx.moveTo(32, 4)
    ctx.quadraticCurveTo(56, 22, 32, 60)
    ctx.quadraticCurveTo(8, 22, 32, 4)
    ctx.fill()
    ctx.strokeStyle = "rgba(0,0,0,0.22)"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(32, 10)
    ctx.lineTo(32, 54)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Generates an organic multi-blade grass tuft texture with dark mossy roots and sunlit tips.
 */
export function createGrassBladeTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128)
    const blades: Array<[number, number, number, number, number]> = [
      [18, 128, 6, 48, 8],
      [34, 128, 24, 24, 10],
      [50, 128, 44, 10, 11],
      [66, 128, 70, 6, 11],
      [82, 128, 92, 18, 10],
      [98, 128, 112, 36, 9],
      [112, 128, 124, 62, 8],
    ]
    blades.forEach(([x0, y0, x1, y1, w]) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(0, "rgba(38, 62, 28, 1)")
      g.addColorStop(0.55, "rgba(104, 152, 62, 1)")
      g.addColorStop(1, "rgba(182, 212, 108, 0.96)")
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x0 - w * 0.5, y0)
      ctx.quadraticCurveTo((x0 + x1) * 0.5 - w * 0.35, (y0 + y1) * 0.5, x1, y1)
      ctx.quadraticCurveTo((x0 + x1) * 0.5 + w * 0.35, (y0 + y1) * 0.5, x0 + w * 0.5, y0)
      ctx.closePath()
      ctx.fill()
    })
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Generates an organic multi-leaflet fern frond alpha texture for forest floor undergrowth.
 */
export function createFernTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128)
    ctx.strokeStyle = "rgba(42, 82, 36, 1)"
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(64, 126)
    ctx.quadraticCurveTo(62, 64, 64, 8)
    ctx.stroke()

    for (let i = 0; i < 11; i++) {
      const t = i / 10
      const y = 114 - t * 98
      const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * 52 + 8
      ctx.fillStyle = t > 0.65 ? "rgba(118, 168, 72, 1)" : "rgba(56, 112, 46, 1)"
      ctx.beginPath()
      ctx.ellipse(64 - span * 0.48, y, span * 0.5, 5.5 - t * 2, -0.35, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(64 + span * 0.48, y, span * 0.5, 5.5 - t * 2, 0.35, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Merges 3 crossed curved planes into one lush grass-clump instanced geometry.
 */
export function createGrassClumpGeometry(): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  let vOffset = 0

  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3]
  angles.forEach((ang) => {
    const c = Math.cos(ang)
    const s = Math.sin(ang)
    const hw = 0.55
    const h = 0.92
    const bend = 0.16
    const pts = [
      [-hw, 0, 0, 0, 0],
      [hw, 0, 0, 1, 0],
      [-hw, h * 0.55, bend * 0.4, 0, 0.55],
      [hw, h * 0.55, bend * 0.4, 1, 0.55],
      [-hw * 0.9, h, bend, 0, 1],
      [hw * 0.9, h, bend, 1, 1],
    ]
    pts.forEach(([px, py, pz, u, v]) => {
      positions.push(px * c + pz * s, py, -px * s + pz * c)
      normals.push(0, 1, 0)
      uvs.push(u, v)
    })
    indices.push(
      vOffset, vOffset + 1, vOffset + 2,
      vOffset + 1, vOffset + 3, vOffset + 2,
      vOffset + 2, vOffset + 3, vOffset + 4,
      vOffset + 3, vOffset + 5, vOffset + 4
    )
    vOffset += 6
  })

  const geo = new THREE.BufferGeometry()
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return geo
}

/**
 * Generates a 5-frond arching forest fern rosette for dense trail-side undergrowth.
 */
export function createFernRosetteGeometry(): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  let vOffset = 0

  for (let f = 0; f < 5; f++) {
    const ang = (f / 5) * Math.PI * 2 + 0.25
    const c = Math.cos(ang)
    const s = Math.sin(ang)
    const w = 0.28
    const segs = [
      [0.05, 0.04, 0],
      [0.42, 0.42, 0.48],
      [0.95, 0.22, 1.0],
    ]
    segs.forEach(([r, y, v]) => {
      const pts = [
        [r, y, -w, 0, v],
        [r, y, w, 1, v],
      ]
      pts.forEach(([px, py, pz, u, vv]) => {
        positions.push(px * c + pz * s, py, -px * s + pz * c)
        normals.push(0, 1, 0)
        uvs.push(u, vv)
      })
    })
    indices.push(
      vOffset, vOffset + 1, vOffset + 2,
      vOffset + 1, vOffset + 3, vOffset + 2,
      vOffset + 2, vOffset + 3, vOffset + 4,
      vOffset + 3, vOffset + 5, vOffset + 4
    )
    vOffset += 6
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return geo
}

/**
 * Generates an organic sculpted conifer tier geometry with rich serrated drooping boughs.
 */
export function createPineTierGeometry(radius: number, height: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, 15, 3, false)
  const pos = geo.attributes.position
  const rng = createSeededRandom(seed)
  const jitter = new Map<string, number>()

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const key = `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`
    let factor = jitter.get(key)
    if (factor === undefined) {
      const ang = Math.atan2(z, x)
      const ruffle = Math.sin(ang * 7.0 + seed) * 0.25 + (rng() - 0.5) * 0.22
      factor = y < height * 0.35 ? 1 + ruffle : 1
      jitter.set(key, factor)
    }
    const droop = y < -height * 0.25 ? -Math.abs(factor - 0.8) * 0.32 * radius : 0
    pos.setXYZ(i, x * factor, y + droop, z * factor)
  }

  geo.computeVertexNormals()
  return geo
}

/**
 * Generates displaced rocky alpine boulders that sit flush in the terrain.
 */
export function createBoulderGeometry(seed: number): THREE.BufferGeometry {
  const rng = createSeededRandom(seed)
  const n3 = createNoise2D(rng)
  const geo = new THREE.IcosahedronGeometry(1, 2)
  const pos = geo.attributes.position

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n1 = n3(vx * 1.4 + seed * 0.01, vz * 1.4 + vy * 0.8)
    const n2 = n3(vy * 2.2, vx * 1.8 - vz * 1.3)
    const disp = 0.78 + (n1 * 0.28 + n2 * 0.14)
    const flatBottom = vy < -0.35 ? 0.62 : 0.88
    pos.setXYZ(i, vx * disp * 1.12, vy * disp * flatBottom, vz * disp * 0.96)
  }

  geo.computeVertexNormals()
  return geo
}

/**
 * Generates curved carved wooden trail signpost plaque for crisp alpine integration.
 */
export function createTrailPlaqueTexture({
  elevation,
  period,
  title,
  org,
  accent,
}: {
  elevation: string
  period: string
  title: string
  org: string
  accent: string
}): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 560)
  if (ctx) {
    // Rich dark stained alpine timber board with warm brass frame
    ctx.fillStyle = "#1a1410"
    ctx.fillRect(0, 0, 1024, 560)

    // Subtle woodgrain streaks
    const rng = createSeededRandom(title.length * 91 + period.length * 17)
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255, 224, 185, ${0.02 + rng() * 0.035})`
      ctx.fillRect(0, rng() * 560, 1024, 2 + rng() * 6)
    }

    // Accent metallic inlay border
    ctx.strokeStyle = accent
    ctx.lineWidth = 10
    ctx.strokeRect(20, 20, 984, 520)

    ctx.strokeStyle = "rgba(255,255,255,0.16)"
    ctx.lineWidth = 2
    ctx.strokeRect(42, 42, 940, 476)

    // Header row: Elevation & Period
    ctx.fillStyle = accent
    ctx.font = "700 32px system-ui, -apple-system, sans-serif"
    ctx.fillText(`▲ ${elevation}`, 76, 112)

    ctx.fillStyle = "#e7e5e4"
    ctx.font = "600 30px system-ui, -apple-system, sans-serif"
    ctx.textAlign = "right"
    ctx.fillText(period, 946, 112)
    ctx.textAlign = "left"

    // Divider
    ctx.fillStyle = "rgba(255,255,255,0.18)"
    ctx.fillRect(76, 142, 872, 2)

    // Title wrapped up to 2 lines
    ctx.fillStyle = "#fafaf9"
    ctx.font = "800 72px system-ui, -apple-system, sans-serif"
    const words = title.split(" ")
    let line = ""
    let y = 262
    for (const w of words) {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > 860 && line) {
        ctx.fillText(line, 76, y)
        line = w
        y += 84
      } else {
        line = test
      }
    }
    if (line) ctx.fillText(line, 76, y)

    // Organization footer
    ctx.fillStyle = "#fde68a"
    ctx.font = "600 38px system-ui, -apple-system, sans-serif"
    ctx.fillText(org, 76, 464)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/**
 * Generates crisp woven dark studio desk-mat texture for Skills mechanical keyboard scene.
 */
export function createDeskMatTexture(): THREE.CanvasTexture {
  const rng = createSeededRandom(7707)
  const [canvas, ctx] = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = "#181a22"
    ctx.fillRect(0, 0, 512, 512)
    // Micro woven fabric grain
    for (let y = 0; y < 512; y += 4) {
      for (let x = 0; x < 512; x += 4) {
        const v = Math.floor(20 + rng() * 14)
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`
        ctx.fillRect(x, y, 2, 2)
      }
    }
    // Crisp architectural desk blueprint crosshairs
    ctx.strokeStyle = "rgba(255,255,255,0.04)"
    ctx.lineWidth = 1
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, 512)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(512, i)
      ctx.stroke()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}
