"use client"

import { useEffect, useState } from "react"
import * as THREE from "three"

/**
 * Loads an image URL asynchronously into a Three.js texture without
 * suspending the parent Canvas tree if a texture is slow or fails.
 */
export function useLocalTexture(url: string | undefined): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    if (!url) return
    let disposed = false
    const loader = new THREE.TextureLoader()
    if (/^https?:\/\//i.test(url)) {
      loader.setCrossOrigin("anonymous")
    }

    loader.load(
      url,
      (loaded) => {
        if (disposed) {
          loaded.dispose()
          return
        }
        loaded.colorSpace = THREE.SRGBColorSpace
        loaded.anisotropy = 4
        loaded.needsUpdate = true
        setTexture(loaded)
      },
      undefined,
      () => {
        // Ignore transient external/network load errors without crashing the scene
      }
    )

    return () => {
      disposed = true
    }
  }, [url])

  return texture
}

export interface PlaqueTextureOptions {
  eyebrow: string
  title: string
  subtitle: string
  accent: string
  metric?: string
  index?: string
}

/**
 * Renders sharp, edge-to-edge architectural typography plates onto an offscreen canvas
 * for WebGL monoliths without external font CDN requests or rounded card frames.
 */
export function createPlaqueTexture({
  eyebrow,
  title,
  subtitle,
  accent,
  metric,
  index,
}: PlaqueTextureOptions): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 1024
  canvas.height = 640
  const ctx = canvas.getContext("2d")

  if (ctx) {
    // Rich dark concrete base with edge-to-edge accent bar (0px sharp edges)
    ctx.fillStyle = "#0f0f12"
    ctx.fillRect(0, 0, 1024, 640)

    // Left vertical architectural stripe
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 14, 640)

    // Subtle structural hairline grid
    ctx.strokeStyle = "rgba(255,255,255,0.06)"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, 130)
    ctx.lineTo(1024, 130)
    ctx.moveTo(0, 480)
    ctx.lineTo(1024, 480)
    ctx.stroke()

    // Giant translucent background index numeral filling empty space
    if (index) {
      ctx.fillStyle = "rgba(255,255,255,0.045)"
      ctx.font = "800 320px system-ui, -apple-system, sans-serif"
      ctx.textAlign = "right"
      ctx.fillText(index, 1000, 450)
      ctx.textAlign = "left"
    }

    // Eyebrow header
    ctx.fillStyle = accent
    ctx.font = "700 28px system-ui, -apple-system, sans-serif"
    ctx.fillText(eyebrow.toUpperCase(), 54, 82)

    // Metric top-right
    if (metric) {
      ctx.fillStyle = "#f4f4f5"
      ctx.font = "700 38px system-ui, -apple-system, sans-serif"
      ctx.textAlign = "right"
      ctx.fillText(metric, 972, 86)
      ctx.textAlign = "left"
    }

    // Heavy tight-tracked headline
    ctx.fillStyle = "#ffffff"
    ctx.font = "800 74px system-ui, -apple-system, sans-serif"
    const words = title.split(" ")
    let line = ""
    let y = 250
    for (const word of words) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > 900 && line) {
        ctx.fillText(line, 54, y)
        line = word
        y += 84
      } else {
        line = test
      }
    }
    if (line) ctx.fillText(line, 54, y)

    // Footer subcopy below horizontal rule
    ctx.fillStyle = "#d4d4d8"
    ctx.font = "500 30px system-ui, -apple-system, sans-serif"
    const subWords = subtitle.split(" ")
    let subLine = ""
    let sy = 538
    for (const word of subWords) {
      const test = subLine ? `${subLine} ${word}` : word
      if (ctx.measureText(test).width > 910 && subLine) {
        ctx.fillText(subLine, 54, sy)
        subLine = word
        sy += 40
        if (sy > 590) break
      } else {
        subLine = test
      }
    }
    if (subLine && sy <= 590) ctx.fillText(subLine, 54, sy)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
