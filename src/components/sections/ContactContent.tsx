"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import {
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  Phone,
  RotateCcw,
  Zap,
} from "lucide-react"
import { createSeededRandom } from "@/lib/mountain-world"
import { synthAudio } from "@/lib/synth-audio"
import portfolioData from "@/lib/portfolio-data.json"

type SignalPhase = "standby" | "firing" | "lit"

interface RainDrop {
  x: number
  y: number
  len: number
  speed: number
  alpha: number
}

interface DustMote {
  t: number
  spread: number
  size: number
  speed: number
  phase: number
}

function RooftopRainCanvas({
  intensityRef,
}: {
  intensityRef: React.MutableRefObject<number>
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const rng = createSeededRandom(9421)
    let width = 1280
    let height = 720
    let rafId = 0

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const drops: RainDrop[] = Array.from({ length: 130 }, () => ({
      x: rng() * width,
      y: rng() * height,
      len: 14 + rng() * 30,
      speed: 7 + rng() * 9,
      alpha: 0.08 + rng() * 0.18,
    }))

    // Luminous dust motes gently drifting inside the diagonal searchlight beam
    const motes: DustMote[] = Array.from({ length: 38 }, () => ({
      t: rng(),
      spread: (rng() - 0.5) * 0.11,
      size: 1.0 + rng() * 2.2,
      speed: 0.015 + rng() * 0.025,
      phase: rng() * Math.PI * 2,
    }))

    let time = 0
    const draw = () => {
      time += 0.016
      ctx.clearRect(0, 0, width, height)
      const glow = intensityRef.current

      // Rain streaks illuminating gold right where they slice across the projector beam
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        d.x -= d.speed * 0.16
        d.y += d.speed
        if (d.y > height + 32 || d.x < -32) {
          d.y = -32 - rng() * 140
          d.x = rng() * (width + 220)
        }

        const nx = d.x / width
        const ny = d.y / height
        // Beam runs diagonally from lens (0.84, 0.72) up to Spider-Signal (0.585, 0.22)
        const beamX = 0.84 - (0.72 - ny) * 0.51
        const inVertical = ny >= 0.12 && ny <= 0.76 ? 1 : 0
        const inBeam =
          inVertical * Math.max(0, 1 - Math.abs(nx - beamX) * 7.2)

        const r = Math.round(175 + inBeam * 80 * glow)
        const g = Math.round(195 + inBeam * 38 * glow)
        const b = Math.round(230 - inBeam * 92 * glow)
        const alpha = Math.min(0.72, d.alpha + inBeam * 0.34 * glow)

        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`
        ctx.lineWidth = inBeam > 0.25 ? 1.2 : 0.8
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x - d.len * 0.16, d.y + d.len)
        ctx.stroke()
      }

      // Soft warm drifting atmospheric motes inside the beam
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]
        m.t = (m.t + m.speed * 0.016) % 1
        const bx = 0.84 + (0.585 - 0.84) * m.t
        const by = 0.72 + (0.22 - 0.72) * m.t
        const spreadScale = 0.35 + m.t * 0.95
        const mx = (bx + (m.spread + Math.sin(time + m.phase) * 0.012) * spreadScale) * width
        const my = by * height
        const a = Math.sin(m.t * Math.PI) * (0.22 + glow * 0.45)

        ctx.fillStyle = `rgba(255, 236, 179, ${a})`
        ctx.beginPath()
        ctx.arc(mx, my, m.size, 0, Math.PI * 2)
        ctx.fill()
      }

      rafId = requestAnimationFrame(draw)
    }
    rafId = requestAnimationFrame(draw)

    window.addEventListener("resize", resize)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("resize", resize)
    }
  }, [intensityRef])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full z-20"
    />
  )
}

export function ContactContent() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [phase, setPhase] = useState<SignalPhase>("standby")
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [parallax, setParallax] = useState({ x: 0, y: 0 })

  const intensityRef = useRef(0.45)

  const chargeLevel = useMemo(() => {
    let score = 0
    if (name.trim().length > 1) score += 0.28
    if (email.includes("@")) score += 0.34
    if (message.trim().length > 4) score += 0.38
    return score
  }, [name, email, message])

  const visualIntensity =
    phase === "lit" ? 1.0 : phase === "firing" ? 1.2 : 0.42 + chargeLevel * 0.42

  useEffect(() => {
    intensityRef.current = visualIntensity
  }, [visualIntensity])

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(portfolioData.personal.email)
      setCopied(true)
      synthAudio.playMechanicalLatch(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleFireSignal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Fill in your name, email, and message first.")
      return
    }
    setError(null)
    setPhase("firing")
    synthAudio.playMechanicalLatch(true)

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "Could not light the signal right now.")
      }
      setTimeout(() => {
        setPhase("lit")
        synthAudio.playChime([440, 554.37, 659.25, 880])
      }, 360)
    } catch (err) {
      setPhase("standby")
      setError(err instanceof Error ? err.message : "Transmission failed. Try again.")
    }
  }

  const handleReset = () => {
    setName("")
    setEmail("")
    setMessage("")
    setError(null)
    setPhase("standby")
    synthAudio.playMechanicalLatch(false)
  }

  return (
    <div
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setParallax({
          x: ((e.clientX - r.left) / r.width - 0.5) * 2,
          y: ((e.clientY - r.top) / r.height - 0.5) * 2,
        })
      }}
      className="relative h-full w-full overflow-hidden bg-[#06060d] text-zinc-100 select-none"
    >
      {/* Full-Bleed Painted Neo-Noir Rooftop & Spider-Signal Artwork with Smooth Parallax */}
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        style={{
          transform: `translate3d(${parallax.x * -10}px, ${parallax.y * -6}px, 0) scale(1.06)`,
          transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <img
          src="/contact-rooftop.jpg"
          alt="Rooftop searchlight projecting a spider emblem into stormy midnight clouds over a city skyline"
          className="h-full w-full object-cover object-center transition-all duration-700"
          style={{
            filter:
              phase === "lit"
                ? "brightness(1.12) contrast(1.06) saturate(1.08)"
                : phase === "firing"
                  ? "brightness(1.28) contrast(1.08) saturate(1.12)"
                  : `brightness(${0.76 + chargeLevel * 0.24}) contrast(1.05)`,
          }}
        />

        {/* Dynamic Spotlight Flare & Shockwave Centered Right on the Cloud Spider Emblem */}
        <motion.div
          animate={{
            opacity:
              phase === "lit" ? [0.22, 0.34, 0.22] : phase === "firing" ? 0.55 : chargeLevel * 0.14,
          }}
          transition={{
            duration: phase === "lit" ? 3.8 : 0.35,
            repeat: phase === "lit" ? Infinity : 0,
            ease: "easeInOut",
          }}
          style={{
            background:
              "radial-gradient(24% 28% at 58.5% 22%, rgba(254, 240, 138, 0.72) 0%, rgba(245, 158, 11, 0.24) 48%, transparent 78%)",
            mixBlendMode: "screen",
          }}
          className="absolute inset-0"
        />

        {/* Warm Lens Flare Burst Right at the Rooftop Projector Aperture */}
        <motion.div
          animate={{
            opacity: phase === "firing" ? 0.85 : phase === "lit" ? 0.38 : chargeLevel * 0.2,
          }}
          transition={{ duration: 0.35 }}
          style={{
            background:
              "radial-gradient(12% 16% at 84% 72%, rgba(255, 250, 220, 0.95) 0%, rgba(251, 191, 36, 0.32) 45%, transparent 78%)",
            mixBlendMode: "screen",
          }}
          className="absolute inset-0"
        />

        {phase === "lit" && (
          <motion.div
            initial={{ scale: 0.4, opacity: 0.85 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 1.35, ease: "easeOut" }}
            style={{ left: "58.5%", top: "22%" }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full border-2 border-amber-200/80"
          />
        )}
      </div>

      {/* Live Diagonal Rain & Golden Beam-Lit Atmospheric Dust Motes */}
      <RooftopRainCanvas intensityRef={intensityRef} />

      {/* Subtle Edge Scrims Preserving Crisp Typography Contrast Without Muddy Boxes */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/65 via-black/25 to-transparent z-20" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#05050b]/82 via-[#05050b]/22 to-transparent z-20" />

      {/* Top-Left Architectural Header */}
      <header className="pointer-events-none relative z-30 flex items-start justify-between px-6 sm:px-10 pt-6 pr-20">
        <div className="space-y-1 drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)]">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.28em] text-amber-300 font-bold">
            <Zap className="h-3.5 w-3.5" />
            <span>Direct Rooftop Signal · Fast Reply</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-white">
            Light the Signal
          </h1>
          <p className="text-xs sm:text-sm text-zinc-200/90 max-w-md">
            Goes straight to my inbox — I usually reply within a few hours.
          </p>
        </div>
      </header>

      {/* Bottom-Left Sleek Minimal Dispatch Form Over the Shadowed Foreground */}
      <section className="absolute left-6 sm:left-10 bottom-6 z-30 w-[min(410px,calc(100vw-3rem))] sm:w-[410px]">
        {phase === "lit" ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-l-2 border-amber-300 bg-[#07070e]/78 backdrop-blur-md px-5 py-5 space-y-4"
          >
            <div className="space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-[0.24em] text-amber-300 font-bold">
                Signal Lit Overhead
              </div>
              <h2 className="text-xl font-bold text-white">Got it, {name.split(" ")[0]}.</h2>
              <p className="text-xs text-zinc-200/90 leading-relaxed">
                Your message hit {portfolioData.personal.email}. I&apos;ll reply back at {email} as soon as I&apos;m free — usually within a few hours.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-mono font-bold uppercase tracking-[0.18em] px-4 py-2.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Fire Another Signal</span>
            </button>
          </motion.div>
        ) : (
          <form
            onSubmit={handleFireSignal}
            className="border-l-2 border-amber-400/90 bg-[#07070e]/72 backdrop-blur-md px-5 py-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[9px] font-mono uppercase tracking-[0.22em] text-zinc-300">
                  Name
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  disabled={phase === "firing"}
                  className="mt-1 w-full border-b border-white/25 bg-transparent pb-1.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-300 focus:outline-none select-text"
                />
              </label>
              <label className="block">
                <span className="text-[9px] font-mono uppercase tracking-[0.22em] text-zinc-300">
                  Email
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  disabled={phase === "firing"}
                  className="mt-1 w-full border-b border-white/25 bg-transparent pb-1.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-300 focus:outline-none select-text"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[9px] font-mono uppercase tracking-[0.22em] text-zinc-300">
                Message
              </span>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What are we building?"
                disabled={phase === "firing"}
                className="mt-1 w-full resize-none border-b border-white/25 bg-transparent pb-1.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-300 focus:outline-none select-text"
              />
            </label>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2">
                <div className="w-16 h-[2px] bg-white/15 overflow-hidden">
                  <div
                    style={{ width: `${Math.round(chargeLevel * 100)}%` }}
                    className="h-full bg-amber-300 transition-all duration-300"
                  />
                </div>
                <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-zinc-300">
                  {phase === "firing"
                    ? "Igniting..."
                    : chargeLevel >= 0.99
                      ? "Armed"
                      : "Standby"}
                </span>
              </div>

              <button
                type="submit"
                disabled={phase === "firing"}
                className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-zinc-950 text-xs font-mono font-bold uppercase tracking-[0.18em] px-4 py-2.5 transition-colors cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>{phase === "firing" ? "Firing..." : "Fire Signal"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Direct Instant Channels */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-zinc-200 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
          >
            <Mail className="h-3 w-3 text-amber-300" />
            <span>{portfolioData.personal.email}</span>
            {copied ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3 opacity-60" />
            )}
          </button>
          <a
            href={`tel:${portfolioData.personal.phone}`}
            className="inline-flex items-center gap-1 hover:text-white transition-colors"
          >
            <Phone className="h-3 w-3 text-amber-300" />
            <span>{portfolioData.personal.phone}</span>
          </a>
          <a
            href={portfolioData.social.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 hover:text-white transition-colors"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
          <a
            href={portfolioData.social.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 hover:text-white transition-colors"
          >
            <span>LinkedIn</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </section>
    </div>
  )
}
