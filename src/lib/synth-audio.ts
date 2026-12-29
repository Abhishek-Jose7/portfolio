"use client"

/**
 * Zero-dependency Web Audio procedural foley synthesizer.
 * Plays tactile mechanical switch "thock", RPG step/coin chimes, and cassette relay clicks.
 * Always fails silently if audio is muted or browser blocks AudioContext.
 */
class ProceduralAudio {
  private ctx: AudioContext | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      try {
        this.ctx = new AC()
      } catch {
        return null
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  /** Crisp PBT mechanical keyboard switch thock */
  playKeyThock(pitchOffset = 0) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    // Low woody body resonance
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "triangle"
    osc.frequency.setValueAtTime(165 + pitchOffset * 14, now)
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.055)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.07)

    // Tiny filtered click transient
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.02), ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.25))
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    const filter = ctx.createBiquadFilter()
    filter.type = "bandpass"
    filter.frequency.value = 1800 + pitchOffset * 110
    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.09, now)
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025)
    noise.connect(filter).connect(nGain).connect(ctx.destination)
    noise.start(now)
  }

  /** Warm dual-tone cassette latch / button click */
  playMechanicalLatch(open = false) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "square"
    osc.frequency.setValueAtTime(open ? 220 : 120, now)
    osc.frequency.exponentialRampToValueAtTime(open ? 85 : 55, now + 0.06)
    const filter = ctx.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.value = 650
    gain.gain.setValueAtTime(0.11, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)
    osc.connect(filter).connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.08)
  }

  /** Bright harmonic chime when message sends or RPG quest unlocks */
  playChime(notes: number[] = [523.25, 659.25, 783.99]) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      const t0 = now + idx * 0.075
      osc.frequency.setValueAtTime(freq, t0)
      gain.gain.setValueAtTime(0.001, t0)
      gain.gain.linearRampToValueAtTime(0.1, t0 + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.42)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t0)
      osc.stop(t0 + 0.45)
    })
  }
}

export const synthAudio = new ProceduralAudio()
