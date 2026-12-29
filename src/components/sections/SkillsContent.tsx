"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import NumberFlow from "@number-flow/react"
import {
  ArrowUpRight,
  Bookmark,
  Brain,
  Cpu,
  Flame,
  Github,
  Layers,
  Lock,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Volume2,
  VolumeX,
  Workflow,
} from "lucide-react"
import { Icons } from "@/components/icons"
import { createSeededRandom } from "@/lib/mountain-world"
import { synthAudio } from "@/lib/synth-audio"
import portfolioData from "@/lib/portfolio-data.json"

type BranchKey = "Frontend" | "Backend & AI" | "Databases" | "Tools"
type FilterTab = "All" | BranchKey | "Locked"

interface TreeNode {
  id: string
  name: string
  branch: BranchKey
  locked: boolean
  x: number
  y: number
  tier: 0 | 1 | 2 | 3 | 4
  requires: string[]
  level: number
  years: number
  rank: string
  note: string
  projectIds: string[]
  nextQuest?: string
  labelPos?: "below" | "right"
}

const SVG_W = 1200
const SVG_H = 680
const ORIGIN_X = 600
const ORIGIN_Y = 604

const BRANCH_COLORS: Record<BranchKey, string> = {
  Frontend: "#38bdf8",
  "Backend & AI": "#c084fc",
  Databases: "#34d399",
  Tools: "#fbbf24",
}

const PROJECT_ACCENTS: Record<string, string> = {
  "1": "#818cf8",
  "2": "#f472b6",
  "3": "#34d399",
  "4": "#38bdf8",
}

const FILTER_TABS: FilterTab[] = ["All", "Frontend", "Backend & AI", "Databases", "Tools", "Locked"]

function getRankLabel(level: number): string {
  if (level >= 92) return "Grandmaster"
  if (level >= 88) return "Master"
  if (level >= 82) return "Adept"
  return "Journeyman"
}

function getPortfolioSkill(name: string): { level: number; years: number } {
  const all = [
    ...portfolioData.skills.frontend,
    ...portfolioData.skills.backend,
    ...portfolioData.skills.devops,
    ...portfolioData.skills.tools,
  ]
  const found = all.find((s) => s.name.toLowerCase() === name.toLowerCase())
  return found ? { level: found.level, years: found.years } : { level: 80, years: 2 }
}

const TREE_NODES: TreeNode[] = [
  // Branch I — Frontend (Ice Cyan, Left Wing)
  {
    id: "react",
    name: "React",
    branch: "Frontend",
    locked: false,
    x: 328,
    y: 472,
    tier: 1,
    requires: ["origin"],
    ...getPortfolioSkill("React"),
    rank: getRankLabel(getPortfolioSkill("React").level),
    note: "Component architecture, custom hooks, stateful interactive worlds, and crisp 60fps UI motion.",
    projectIds: ["1", "2", "3"],
  },
  {
    id: "tailwind-css",
    name: "Tailwind CSS",
    branch: "Frontend",
    locked: false,
    x: 184,
    y: 382,
    tier: 2,
    requires: ["react"],
    ...getPortfolioSkill("Tailwind CSS"),
    rank: getRankLabel(getPortfolioSkill("Tailwind CSS").level),
    note: "Fluid responsive layout systems, dark-mode contrast craft, and disciplined typography scales.",
    projectIds: ["1", "2"],
  },
  {
    id: "typescript",
    name: "TypeScript",
    branch: "Frontend",
    locked: false,
    x: 356,
    y: 332,
    tier: 2,
    requires: ["react"],
    ...getPortfolioSkill("TypeScript"),
    rank: getRankLabel(getPortfolioSkill("TypeScript").level),
    note: "Discriminated unions, strict schema contracts, and confident refactors across full-stack repos.",
    projectIds: ["1", "2"],
  },
  {
    id: "next-js",
    name: "Next.js",
    branch: "Frontend",
    locked: false,
    x: 244,
    y: 230,
    tier: 3,
    requires: ["tailwind-css", "typescript"],
    ...getPortfolioSkill("Next.js"),
    rank: getRankLabel(getPortfolioSkill("Next.js").level),
    note: "App Router SSR, streaming AI chat endpoints, dynamic routes, and fast edge deployments.",
    projectIds: ["1", "2"],
  },
  {
    id: "react-native",
    name: "React Native",
    branch: "Frontend",
    locked: true,
    x: 102,
    y: 256,
    tier: 4,
    requires: ["tailwind-css"],
    level: 0,
    years: 0,
    rank: "Locked Rune",
    note: "Future mobile mastery branch for cross-platform native gestures and offline-first apps.",
    nextQuest: "Ship a full Expo / React Native mobile companion build to the Play Store.",
    projectIds: [],
  },
  {
    id: "webgl-shaders",
    name: "GLSL Shaders",
    branch: "Frontend",
    locked: true,
    x: 184,
    y: 112,
    tier: 4,
    requires: ["next-js"],
    level: 0,
    years: 0,
    rank: "Locked Rune",
    note: "Custom vertex/fragment GPU pipelines, raymarching, atmospheric fog, and compute post-FX.",
    nextQuest: "Author bespoke post-processing and procedural terrain shaders in raw GLSL / WGSL.",
    projectIds: [],
  },

  // Branch II — Backend & AI (Royal Violet, Center-Left Crown)
  {
    id: "python",
    name: "Python",
    branch: "Backend & AI",
    locked: false,
    x: 522,
    y: 448,
    tier: 1,
    requires: ["origin"],
    ...getPortfolioSkill("Python"),
    rank: getRankLabel(getPortfolioSkill("Python").level),
    note: "NLP preprocessing, OpenCV computer vision pipelines, TensorFlow inference, and automation.",
    projectIds: ["2", "3", "4"],
  },
  {
    id: "node-js",
    name: "Node.js",
    branch: "Backend & AI",
    locked: false,
    x: 472,
    y: 304,
    tier: 2,
    requires: ["python"],
    ...getPortfolioSkill("Node.js"),
    rank: getRankLabel(getPortfolioSkill("Node.js").level),
    note: "Event-driven REST endpoints, webhooks, and concurrent full-stack backend orchestration.",
    projectIds: ["1", "3"],
  },
  {
    id: "flask",
    name: "Flask",
    branch: "Backend & AI",
    locked: false,
    x: 590,
    y: 298,
    tier: 2,
    requires: ["python"],
    ...getPortfolioSkill("Flask"),
    rank: getRankLabel(getPortfolioSkill("Flask").level),
    note: "Lean Python inference microservices serving live camera frames and ML models under 1s.",
    projectIds: ["4"],
  },
  {
    id: "machine-learning",
    name: "Machine Learning",
    branch: "Backend & AI",
    locked: false,
    x: 526,
    y: 194,
    tier: 3,
    requires: ["node-js", "flask"],
    ...getPortfolioSkill("Machine Learning"),
    rank: getRankLabel(getPortfolioSkill("Machine Learning").level),
    note: "Applied classification, semantic document retrieval, object detection, and forecasting.",
    projectIds: ["2", "3", "4"],
  },
  {
    id: "llm-rag",
    name: "Agentic RAG",
    branch: "Backend & AI",
    locked: true,
    x: 468,
    y: 92,
    tier: 4,
    requires: ["machine-learning"],
    level: 0,
    years: 0,
    rank: "Locked Rune",
    note: "Multi-agent evaluation harnesses, hybrid semantic retrieval, and fine-tuned local LLMs.",
    nextQuest: "Deploy an end-to-end evaluated multi-agent workflow with citation grounding.",
    projectIds: [],
    labelPos: "right",
  },
  {
    id: "pytorch-cuda",
    name: "PyTorch / CUDA",
    branch: "Backend & AI",
    locked: true,
    x: 642,
    y: 100,
    tier: 4,
    requires: ["machine-learning"],
    level: 0,
    years: 0,
    rank: "Locked Rune",
    note: "Custom neural architectures, quantized local weights, and GPU kernel acceleration.",
    nextQuest: "Train and benchmark a custom domain vision/NLP model directly on PyTorch.",
    projectIds: [],
    labelPos: "right",
  },

  // Branch III — Databases (Emerald, Center-Right Wing)
  {
    id: "postgresql",
    name: "PostgreSQL",
    branch: "Databases",
    locked: false,
    x: 702,
    y: 452,
    tier: 1,
    requires: ["origin"],
    ...getPortfolioSkill("PostgreSQL"),
    rank: getRankLabel(getPortfolioSkill("PostgreSQL").level),
    note: "Relational schema modeling, query indexing, and reliable ACID transactional integrity.",
    projectIds: ["2", "3"],
  },
  {
    id: "sqlite",
    name: "SQLite",
    branch: "Databases",
    locked: false,
    x: 696,
    y: 318,
    tier: 2,
    requires: ["postgresql"],
    ...getPortfolioSkill("SQLite"),
    rank: getRankLabel(getPortfolioSkill("SQLite").level),
    note: "Zero-latency embedded local databases for fast prototypes, tools, and edge workloads.",
    projectIds: ["4"],
  },
  {
    id: "mongodb",
    name: "MongoDB",
    branch: "Databases",
    locked: false,
    x: 806,
    y: 344,
    tier: 2,
    requires: ["postgresql"],
    ...getPortfolioSkill("MongoDB"),
    rank: getRankLabel(getPortfolioSkill("MongoDB").level),
    note: "Document collections and aggregation pipelines powering retail analytics and snapshots.",
    projectIds: ["3"],
  },
  {
    id: "firebase",
    name: "Firebase",
    branch: "Databases",
    locked: false,
    x: 752,
    y: 212,
    tier: 3,
    requires: ["sqlite", "mongodb"],
    ...getPortfolioSkill("Firebase"),
    rank: getRankLabel(getPortfolioSkill("Firebase").level),
    note: "Realtime state synchronization, live event updates, and instant auth scaffolding.",
    projectIds: ["1"],
  },
  {
    id: "redis-vector",
    name: "Redis & Vectors",
    branch: "Databases",
    locked: true,
    x: 822,
    y: 106,
    tier: 4,
    requires: ["firebase"],
    level: 0,
    years: 0,
    rank: "Locked Rune",
    note: "Sub-millisecond caching, pub/sub event streams, and pgvector / Qdrant semantic search.",
    nextQuest: "Add low-latency vector recall + Redis rate-limited caching in production.",
    projectIds: [],
  },

  // Branch IV — Tools & Ops (Warm Amber Gold, Right Wing)
  {
    id: "git",
    name: "Git",
    branch: "Tools",
    locked: false,
    x: 896,
    y: 472,
    tier: 1,
    requires: ["origin"],
    ...getPortfolioSkill("Git"),
    rank: getRankLabel(getPortfolioSkill("Git").level),
    note: "Clean branching, rebasing, PR review discipline, and multi-contributor release tracking.",
    projectIds: ["1", "2", "3", "4"],
  },
  {
    id: "vs-code",
    name: "VS Code",
    branch: "Tools",
    locked: false,
    x: 1002,
    y: 368,
    tier: 2,
    requires: ["git"],
    ...getPortfolioSkill("VS Code"),
    rank: getRankLabel(getPortfolioSkill("VS Code").level),
    note: "Keyboard-first workflows, TypeScript diagnostics, and tight debug iteration loops.",
    projectIds: ["1", "2", "3", "4"],
  },
  {
    id: "figma",
    name: "Figma",
    branch: "Tools",
    locked: false,
    x: 904,
    y: 274,
    tier: 2,
    requires: ["git"],
    ...getPortfolioSkill("Figma"),
    rank: getRankLabel(getPortfolioSkill("Figma").level),
    note: "Translating spacing systems, contrast balance, and motion prototypes straight into code.",
    projectIds: ["1", "2"],
  },
  {
    id: "docker",
    name: "Docker",
    branch: "Tools",
    locked: false,
    x: 1002,
    y: 214,
    tier: 3,
    requires: ["vs-code", "figma"],
    ...getPortfolioSkill("Docker"),
    rank: getRankLabel(getPortfolioSkill("Docker").level),
    note: "Reproducible multi-stage containers isolating TensorFlow, OpenCV, and NLP runtimes.",
    projectIds: ["2", "4"],
  },
  {
    id: "kubernetes",
    name: "Kubernetes",
    branch: "Tools",
    locked: true,
    x: 992,
    y: 104,
    tier: 4,
    requires: ["docker"],
    level: 0,
    years: 0,
    rank: "Locked Rune",
    note: "Container orchestration, zero-downtime rolling deploys, observability, and GitOps.",
    nextQuest: "Orchestrate an auto-scaled multi-service deployment with Helm & Prometheus.",
    projectIds: [],
  },
  {
    id: "rust-systems",
    name: "Rust / WASM",
    branch: "Tools",
    locked: true,
    x: 1106,
    y: 268,
    tier: 4,
    requires: ["docker"],
    level: 0,
    years: 0,
    rank: "Locked Rune",
    note: "Memory-safe systems programming, blazing CLI tooling, and WebAssembly browser kernels.",
    nextQuest: "Build a native Rust CLI or WASM visual compute module.",
    projectIds: [],
  },
]

function RuneIcon({ id, className }: { id: string; className?: string }) {
  switch (id) {
    case "react":
      return <Icons.react className={className} />
    case "next-js":
      return <Icons.nextjs className={className} />
    case "typescript":
      return <Icons.typescript className={className} />
    case "tailwind-css":
      return <Icons.tailwind className={className} />
    case "node-js":
      return <Icons.nodejs className={className} />
    case "python":
      return <Icons.python className={className} />
    case "machine-learning":
      return <Brain className={className} />
    case "flask":
      return <Icons.flask className={className} />
    case "postgresql":
      return <Icons.postgresql className={className} />
    case "mongodb":
      return <Icons.mongodb className={className} />
    case "firebase":
      return <Icons.firebase className={className} />
    case "sqlite":
      return <Icons.sqlite className={className} />
    case "docker":
      return <Icons.docker className={className} />
    case "git":
      return <Icons.git className={className} />
    case "figma":
      return <Icons.figma className={className} />
    case "vs-code":
      return <Terminal className={className} />
    case "react-native":
      return <Smartphone className={className} />
    case "webgl-shaders":
      return <Sparkles className={className} />
    case "llm-rag":
      return <Workflow className={className} />
    case "pytorch-cuda":
      return <Flame className={className} />
    case "redis-vector":
      return <Layers className={className} />
    case "kubernetes":
      return <Shield className={className} />
    case "rust-systems":
      return <Cpu className={className} />
    default:
      return <Terminal className={className} />
  }
}

function collectAncestors(nodeId: string, nodeMap: Map<string, TreeNode>): Set<string> {
  const visited = new Set<string>()
  const stack = [nodeId]
  while (stack.length > 0) {
    const curr = stack.pop()
    if (!curr || visited.has(curr)) continue
    visited.add(curr)
    if (curr === "origin") continue
    const node = nodeMap.get(curr)
    if (!node) continue
    node.requires.forEach((req) => {
      if (!visited.has(req)) stack.push(req)
    })
  }
  return visited
}

function SanctuaryEmbersCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const rng = createSeededRandom(31415)
    let w = 1200
    let h = 680
    let rafId = 0

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = Math.max(1, r.width)
      h = Math.max(1, r.height)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const palette = ["#38bdf8", "#c084fc", "#34d399", "#fbbf24", "#e2e8f0"]
    const motes = Array.from({ length: 48 }, () => ({
      x: rng() * w,
      y: rng() * h,
      vy: 0.14 + rng() * 0.28,
      sway: rng() * Math.PI * 2,
      r: 0.9 + rng() * 1.9,
      col: palette[Math.floor(rng() * palette.length)],
      alpha: 0.18 + rng() * 0.45,
    }))

    let t = 0
    const frame = () => {
      t += 0.014
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]
        m.y -= m.vy
        m.x += Math.sin(t + m.sway) * 0.22
        if (m.y < -8) {
          m.y = h + 8
          m.x = rng() * w
        }
        ctx.fillStyle = m.col
        ctx.globalAlpha = m.alpha * (0.65 + Math.sin(t * 2.2 + m.sway) * 0.35)
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      rafId = requestAnimationFrame(frame)
    }
    rafId = requestAnimationFrame(frame)
    window.addEventListener("resize", resize)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("resize", resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full z-10" />
}

export function SkillsContent() {
  const [filter, setFilter] = useState<FilterTab>("All")
  const [selectedId, setSelectedId] = useState<string>("react")
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [trackedIds, setTrackedIds] = useState<Set<string>>(() => new Set(["llm-rag", "webgl-shaders"]))
  const [soundOn, setSoundOn] = useState(true)

  const nodeMap = useMemo(() => {
    const map = new Map<string, TreeNode>()
    TREE_NODES.forEach((n) => map.set(n.id, n))
    return map
  }, [])

  const unlockedCount = useMemo(() => TREE_NODES.filter((n) => !n.locked).length, [])
  const totalCount = TREE_NODES.length

  const activeId = hoveredId ?? selectedId
  const activeNode = nodeMap.get(activeId) ?? TREE_NODES[0]

  const activeAncestors = useMemo(
    () => collectAncestors(activeNode.id, nodeMap),
    [activeNode.id, nodeMap]
  )

  const branches = useMemo(() => {
    const edges: Array<{
      key: string
      fromId: string
      toId: string
      d: string
      color: string
      locked: boolean
      inActivePath: boolean
    }> = []

    TREE_NODES.forEach((node) => {
      node.requires.forEach((reqId) => {
        const x1 = reqId === "origin" ? ORIGIN_X : nodeMap.get(reqId)?.x ?? ORIGIN_X
        const y1 = reqId === "origin" ? ORIGIN_Y : nodeMap.get(reqId)?.y ?? ORIGIN_Y
        const x2 = node.x
        const y2 = node.y
        const midY = (y1 + y2) * 0.5
        const cx1 = reqId === "origin" ? x1 + (x2 - x1) * 0.36 : x1
        const cx2 = reqId === "origin" ? x2 : x2
        const d = `M ${x1} ${y1} C ${cx1} ${midY}, ${cx2} ${midY}, ${x2} ${y2}`
        const inActivePath = activeAncestors.has(node.id) && activeAncestors.has(reqId)
        edges.push({
          key: `${reqId}->${node.id}`,
          fromId: reqId,
          toId: node.id,
          d,
          color: BRANCH_COLORS[node.branch],
          locked: node.locked,
          inActivePath,
        })
      })
    })
    return edges
  }, [nodeMap, activeAncestors])

  const projects = portfolioData.projects
  const activeAccent = activeNode.locked ? "#fbbf24" : BRANCH_COLORS[activeNode.branch]

  const matchesFilter = (n: TreeNode) => {
    if (filter === "All") return true
    if (filter === "Locked") return n.locked
    return n.branch === filter
  }

  const toggleTrackQuest = (id: string) => {
    setTrackedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    if (soundOn) synthAudio.playChime([523.25, 659.25])
  }

  const selectNode = (n: TreeNode) => {
    setSelectedId(n.id)
    if (!soundOn) return
    if (n.locked) synthAudio.playMechanicalLatch(false)
    else synthAudio.playChime([392, 523.25])
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070810] text-zinc-100 flex flex-col justify-between select-none">
      {/* Atmospheric Carved Stone Sanctuary Backdrop (Zero External Asset / Instant 4K Crisp) */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(64% 58% at 50% 94%, rgba(251, 191, 36, 0.14) 0%, transparent 56%), radial-gradient(48% 55% at 18% 12%, rgba(56, 189, 248, 0.08) 0%, transparent 62%), radial-gradient(48% 55% at 84% 12%, rgba(192, 132, 252, 0.08) 0%, transparent 62%), radial-gradient(70% 60% at 50% 42%, #131626 0%, #0a0c16 58%, #05060c 100%)",
        }}
      />

      {/* Subtle Diagonal Twilight Shafts Descending Into the Vault */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-45"
        style={{
          background:
            "linear-gradient(112deg, transparent 22%, rgba(148,163,184,0.06) 31%, transparent 40%), linear-gradient(68deg, transparent 58%, rgba(192,132,252,0.05) 68%, transparent 78%)",
        }}
      />

      {/* Fine Basalt Grain & Faint Architectural Astrolabe Texture */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full z-0 opacity-[0.065]">
        <defs>
          <filter id="sanctuary-stone-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#sanctuary-stone-grain)" />
      </svg>

      {/* Faint Mossy Stone Pillars Framing Far Left & Right Edges */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-black/80 via-black/30 to-transparent z-0" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-black/80 via-black/30 to-transparent z-0" />

      <div
        className="pointer-events-none absolute inset-0 z-0 transition-all duration-500"
        style={{
          background: `radial-gradient(48% 54% at 50% 48%, ${activeAccent}1c 0%, transparent 70%)`,
        }}
      />

      {/* Ambient Floating Sanctuary Fireflies & Embers */}
      <SanctuaryEmbersCanvas />

      {/* Top RPG Header + Branch Filter Tabs + Unlock Progress */}
      <header className="relative z-20 flex flex-wrap items-end justify-between gap-4 px-6 sm:px-10 pt-5 pb-3 pr-16 sm:pr-20 border-b border-white/[0.08]">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.28em] text-amber-300/90 font-bold">
            <Sparkles className="h-3 w-3" />
            <span>Character Build · Level 19</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white">
            Skill Sanctuary
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-4">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab
              const tabColor =
                tab === "All"
                  ? "#e2e8f0"
                  : tab === "Locked"
                    ? "#f59e0b"
                    : BRANCH_COLORS[tab]
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setFilter(tab)
                    if (soundOn) synthAudio.playKeyThock(2)
                  }}
                  className={`relative pb-1.5 text-xs tracking-tight transition-colors cursor-pointer ${
                    active ? "text-white font-semibold" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {tab === "Locked" ? (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3 text-amber-400/80" />
                      <span>Locked</span>
                    </span>
                  ) : (
                    tab
                  )}
                  {active && (
                    <motion.div
                      layoutId="rpg-branch-underline"
                      style={{ backgroundColor: tabColor }}
                      className="absolute inset-x-0 bottom-0 h-[2px]"
                    />
                  )}
                </button>
              )
            })}
          </div>

          <div className="hidden md:flex items-center gap-4 border-l border-white/10 pl-4 font-mono">
            <div>
              <div className="text-[9px] uppercase tracking-[0.2em] text-zinc-400">Unlocked</div>
              <div className="text-base font-bold text-white leading-tight tabular-nums">
                <NumberFlow value={unlockedCount} />
                <span className="text-zinc-500 text-xs"> / {totalCount}</span>
              </div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-[0.2em] text-zinc-400">Tracked</div>
              <div className="text-base font-bold text-amber-300 leading-tight tabular-nums">
                <NumberFlow value={trackedIds.size} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}
              className="p-1.5 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Center Interactive Branching RPG Tree (1:1 Locked Aspect Ratio on Desktop) */}
      <main className="relative z-20 flex-1 min-h-0 flex items-center justify-center overflow-hidden">
        <div className="hidden lg:flex h-full w-full items-center justify-center p-2">
          <div
            style={{
              aspectRatio: `${SVG_W} / ${SVG_H}`,
              width: `min(100%, calc((100vh - 172px) * ${SVG_W / SVG_H}))`,
            }}
            className="relative max-h-full max-w-full"
          >
            {/* Luminous Roots & Dashed Iron Chains for Locked Branches */}
            <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="h-full w-full overflow-visible">
              <defs>
                <filter id="rune-bloom" x="-60%" y="-60%" width="220%" height="220%">
                  <feGaussianBlur stdDeviation="3.8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Subtle Carved Concentric Sanctuary Rings Behind the Tree */}
              <circle cx={ORIGIN_X} cy={360} r={220} fill="none" stroke="rgba(255,255,255,0.045)" strokeWidth="1" />
              <circle cx={ORIGIN_X} cy={360} r={370} fill="none" stroke="rgba(255,255,255,0.03)" strokeDasharray="3 9" strokeWidth="1" />

              {/* Branch Connections */}
              {branches.map((e) => {
                const targetNode = nodeMap.get(e.toId)
                const dimmed = targetNode ? !matchesFilter(targetNode) : false
                return (
                  <g key={e.key} opacity={dimmed ? 0.14 : 1}>
                    <path
                      d={e.d}
                      fill="none"
                      stroke={
                        e.inActivePath
                          ? e.locked
                            ? "#f59e0b"
                            : e.color
                          : e.locked
                            ? "rgba(148,163,184,0.28)"
                            : e.color
                      }
                      strokeOpacity={e.inActivePath ? 0.96 : e.locked ? 0.65 : 0.34}
                      strokeWidth={e.inActivePath ? 2.8 : e.locked ? 1.5 : 1.7}
                      strokeDasharray={e.locked ? "6 6" : "none"}
                      style={{ transition: "stroke 250ms ease, stroke-opacity 250ms ease" }}
                    />
                    {e.inActivePath && (
                      <>
                        <path
                          d={e.d}
                          fill="none"
                          stroke={e.locked ? "#f59e0b" : e.color}
                          strokeOpacity="0.22"
                          strokeWidth="8"
                        />
                        {!e.locked && (
                          <circle r="3.6" fill="#ffffff" filter="url(#rune-bloom)">
                            <animateMotion dur="1.7s" repeatCount="indefinite" path={e.d} />
                          </circle>
                        )}
                      </>
                    )}
                  </g>
                )
              })}
            </svg>

            {/* Central Origin Stone Anchor (LVL 19) */}
            <div
              style={{
                left: `${(ORIGIN_X / SVG_W) * 100}%`,
                top: `${(ORIGIN_Y / SVG_H) * 100}%`,
              }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
            >
              <div className="relative h-14 w-14 flex items-center justify-center rounded-full border-2 border-amber-300/75 bg-[#0b0d18]/95 shadow-[0_0_32px_rgba(251,191,36,0.35)]">
                <div className="absolute inset-1 rounded-full border border-white/15" />
                <span className="text-[11px] font-mono font-bold text-amber-200 tracking-wider">
                  L19
                </span>
              </div>
              <span
                className="text-[9px] font-mono uppercase tracking-[0.26em] text-amber-200/80 whitespace-nowrap"
                style={{ textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}
              >
                Origin Core
              </span>
            </div>

            {/* Interactive Skill Rune Nodes (16 Unlocked + 7 Locked Future Branches) */}
            {TREE_NODES.map((node) => {
              const color = BRANCH_COLORS[node.branch]
              const isSelected = activeNode.id === node.id
              const inPath = activeAncestors.has(node.id)
              const isTracked = trackedIds.has(node.id)
              const dimmed = !matchesFilter(node)

              return (
                <button
                  key={node.id}
                  type="button"
                  onMouseEnter={() => {
                    setHoveredId(node.id)
                    if (soundOn) synthAudio.playKeyThock(node.tier)
                  }}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => selectNode(node)}
                  style={{
                    left: `${(node.x / SVG_W) * 100}%`,
                    top: `${(node.y / SVG_H) * 100}%`,
                  }}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none cursor-pointer transition-all duration-200 ${
                    isSelected ? "scale-115 z-30" : inPath ? "scale-105 z-20" : "hover:scale-110 z-10"
                  } ${dimmed ? "opacity-20" : "opacity-100"}`}
                >
                  {/* Carved Medallion Socket */}
                  <div
                    style={{
                      borderColor: node.locked
                        ? isSelected
                          ? "#f59e0b"
                          : isTracked
                            ? "rgba(245,158,11,0.7)"
                            : "rgba(148,163,184,0.38)"
                        : isSelected || inPath
                          ? color
                          : `${color}88`,
                      boxShadow: node.locked
                        ? isSelected
                          ? "0 0 22px rgba(245,158,11,0.45)"
                          : isTracked
                            ? "0 0 14px rgba(245,158,11,0.28)"
                            : "none"
                        : isSelected
                          ? `0 0 28px ${color}aa, inset 0 0 14px ${color}40`
                          : inPath
                            ? `0 0 18px ${color}66`
                            : `0 0 10px ${color}26`,
                      borderStyle: node.locked ? "dashed" : "solid",
                    }}
                    className={`relative h-12 w-12 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
                      node.locked ? "bg-[#0d0f18]/92" : "bg-[#090c18]/95"
                    }`}
                  >
                    <span
                      style={{
                        color: node.locked
                          ? isSelected || isTracked
                            ? "#fbbf24"
                            : "#64748b"
                          : isSelected || inPath
                            ? "#ffffff"
                            : color,
                      }}
                    >
                      <RuneIcon id={node.id} className="h-5 w-5" />
                    </span>

                    {/* Padlock Badge on Locked Branches */}
                    {node.locked && (
                      <span
                        className={`absolute -top-1 -right-1 h-4 w-4 rounded-full border flex items-center justify-center ${
                          isTracked
                            ? "bg-amber-500/90 border-amber-200 text-zinc-950"
                            : "bg-zinc-900 border-zinc-500/70 text-zinc-300"
                        }`}
                      >
                        {isTracked ? <Bookmark className="h-2.5 w-2.5" /> : <Lock className="h-2.5 w-2.5" />}
                      </span>
                    )}
                  </div>

                  {/* Clean Rune Nameplate */}
                  <div
                    className={`pointer-events-none absolute whitespace-nowrap ${
                      node.labelPos === "right"
                        ? "left-[56px] top-1/2 -translate-y-1/2 text-left"
                        : "top-[54px] left-1/2 -translate-x-1/2 text-center"
                    }`}
                    style={{ textShadow: "0 2px 10px rgba(0,0,0,0.98)" }}
                  >
                    <div
                      className={`text-[11px] font-semibold tracking-tight leading-tight ${
                        node.locked ? "text-zinc-400" : "text-white"
                      }`}
                    >
                      {node.name}
                    </div>
                    <div
                      style={{ color: node.locked ? (isTracked ? "#fbbf24" : "#64748b") : color }}
                      className="text-[9px] font-mono tabular-nums uppercase tracking-[0.12em]"
                    >
                      {node.locked ? (isTracked ? "Tracked" : "Locked") : `${node.level}%`}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Mobile / Narrow Tablet Grouped Branch Tree */}
        <div className="lg:hidden h-full w-full overflow-y-auto px-5 py-4 space-y-5">
          {(["Frontend", "Backend & AI", "Databases", "Tools"] as BranchKey[])
            .filter((b) => filter === "All" || filter === "Locked" || filter === b)
            .map((branch) => {
              const items = TREE_NODES.filter(
                (n) => n.branch === branch && (filter !== "Locked" || n.locked)
              )
              if (items.length === 0) return null
              const bCol = BRANCH_COLORS[branch]
              return (
                <div key={branch} className="space-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em]">
                    <span style={{ color: bCol }}>{branch}</span>
                    <span className="h-[1px] flex-1 bg-white/10" />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {items.map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => selectNode(node)}
                        style={{
                          borderColor:
                            activeNode.id === node.id
                              ? node.locked
                                ? "#f59e0b"
                                : bCol
                              : "rgba(255,255,255,0.12)",
                          borderStyle: node.locked ? "dashed" : "solid",
                        }}
                        className="flex items-center gap-2.5 border bg-[#0b0d18]/90 px-3 py-2 text-left cursor-pointer"
                      >
                        <span style={{ color: node.locked ? "#64748b" : bCol }}>
                          {node.locked ? <Lock className="h-4 w-4" /> : <RuneIcon id={node.id} className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{node.name}</div>
                          <div className="text-[9px] font-mono text-zinc-400">
                            {node.locked ? "Locked" : `${node.level}% · ${node.years}y`}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
        </div>
      </main>

      {/* Bottom Forged Relic Inspector Panel */}
      <footer
        style={{
          borderTopColor: activeNode.locked ? "rgba(245,158,11,0.45)" : `${BRANCH_COLORS[activeNode.branch]}55`,
        }}
        className="relative z-30 border-t bg-[#070811]/92 backdrop-blur-md px-6 sm:px-10 py-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Active Rune Identity & Lore */}
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <div
              style={{
                borderColor: activeNode.locked ? "#f59e0b" : BRANCH_COLORS[activeNode.branch],
                borderStyle: activeNode.locked ? "dashed" : "solid",
              }}
              className="h-11 w-11 rounded-full border-2 bg-[#0d101c] flex items-center justify-center shrink-0"
            >
              <span style={{ color: activeNode.locked ? "#fbbf24" : BRANCH_COLORS[activeNode.branch] }}>
                <RuneIcon id={activeNode.id} className="h-5 w-5" />
              </span>
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm sm:text-base font-bold text-white">
                  {activeNode.name}
                </span>
                <span
                  style={{ color: activeNode.locked ? "#fbbf24" : BRANCH_COLORS[activeNode.branch] }}
                  className="text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
                >
                  {activeNode.rank}
                </span>
                {!activeNode.locked && (
                  <span className="text-xs font-mono text-zinc-300 tabular-nums">
                    <NumberFlow value={activeNode.level} suffix="%" /> · {activeNode.years} yrs
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-300 truncate max-w-2xl">
                {activeNode.locked && activeNode.nextQuest
                  ? `Requires ${activeNode.requires.map((r) => nodeMap.get(r)?.name ?? r).join(" + ")} · Next Quest: ${activeNode.nextQuest}`
                  : activeNode.note}
              </p>
            </div>
          </div>

          {/* Right Action Slot: Track Locked Quest OR Linked Shipped Projects */}
          {activeNode.locked ? (
            <button
              type="button"
              onClick={() => toggleTrackQuest(activeNode.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono font-bold uppercase tracking-[0.16em] border transition-colors cursor-pointer shrink-0 ${
                trackedIds.has(activeNode.id)
                  ? "bg-amber-400 text-zinc-950 border-amber-300 hover:bg-amber-300"
                  : "border-amber-400/60 text-amber-300 hover:bg-amber-400/15"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>{trackedIds.has(activeNode.id) ? "Quest Tracked" : "Track Next Quest"}</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-4 shrink-0">
              {activeNode.projectIds.map((pid) => {
                const proj = projects.find((p) => p.id === pid)
                if (!proj) return null
                const href = proj.demo || proj.github
                return (
                  <div key={pid} className="flex items-center gap-1.5 text-xs">
                    <span
                      style={{ backgroundColor: PROJECT_ACCENTS[pid] }}
                      className="h-1.5 w-1.5 rounded-full"
                    />
                    <span className="text-zinc-200 font-medium">
                      {proj.title.split(" ").slice(0, 2).join(" ")}
                    </span>
                    {proj.github && !proj.demo && (
                      <a
                        href={proj.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${proj.title} GitHub`}
                        className="text-zinc-400 hover:text-white"
                      >
                        <Github className="h-3 w-3" />
                      </a>
                    )}
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${proj.title}`}
                        className="text-zinc-400 hover:text-white"
                      >
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </footer>
    </div>
  )
}
