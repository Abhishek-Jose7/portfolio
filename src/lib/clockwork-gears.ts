import * as THREE from "three"

/**
 * Generates a real machined involute-style toothed gear ExtrudeGeometry
 * with optional inner rim cutout and chamfered bevels so gears physically mesh.
 */
export function createGearGeometry({
  outerRadius,
  innerRadius,
  teeth,
  thickness,
  holeRadius = 0.25,
  bevel = 0.03,
}: {
  outerRadius: number
  innerRadius: number
  teeth: number
  thickness: number
  holeRadius?: number
  bevel?: number
}): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const step = (Math.PI * 2) / teeth

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step
    const a1 = a0 + step * 0.18
    const a2 = a0 + step * 0.32
    const a3 = a0 + step * 0.54
    const a4 = a0 + step * 0.68

    const x0 = Math.cos(a0) * innerRadius
    const y0 = Math.sin(a0) * innerRadius
    if (i === 0) shape.moveTo(x0, y0)
    else shape.lineTo(x0, y0)

    shape.lineTo(Math.cos(a1) * innerRadius, Math.sin(a1) * innerRadius)
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius)
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius)
    shape.lineTo(Math.cos(a4) * innerRadius, Math.sin(a4) * innerRadius)
  }
  shape.closePath()

  if (holeRadius > 0.02) {
    const hole = new THREE.Path()
    hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 16,
  })
  geo.center()
  return geo
}

/**
 * Generates a realistic sculpted glass bottle LatheGeometry with thick base,
 * rounded shoulder, tapered neck, and flanged lip.
 */
export function createBottleGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -1.05),
    new THREE.Vector2(0.38, -1.05),
    new THREE.Vector2(0.45, -0.96),
    new THREE.Vector2(0.46, -0.82),
    new THREE.Vector2(0.46, 0.08),
    new THREE.Vector2(0.43, 0.25),
    new THREE.Vector2(0.33, 0.45),
    new THREE.Vector2(0.18, 0.64),
    new THREE.Vector2(0.16, 0.92),
    new THREE.Vector2(0.21, 0.98),
    new THREE.Vector2(0.21, 1.06),
    new THREE.Vector2(0.13, 1.08),
    new THREE.Vector2(0.13, 0.62),
  ]
  const geo = new THREE.LatheGeometry(pts, 28)
  geo.computeVertexNormals()
  return geo
}
