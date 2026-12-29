"use client";

import { useEffect, useRef, useState } from "react";
import { Zap } from "lucide-react";

type Category = "all" | "tech" | "science" | "creative" | "philosophy";

interface GraphNode {
  id: string;
  label: string;
  category: Exclude<Category, "all">;
  note: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const INTERESTS: Array<{
  id: string;
  label: string;
  category: Exclude<Category, "all">;
  note: string;
}> = [
  { id: "react", label: "REACT", category: "tech", note: "Primary canvas for expressive UI architecture and component systems." },
  { id: "nextjs", label: "NEXT.JS", category: "tech", note: "Go-to framework for full-stack apps, streaming APIs, and edge routing." },
  { id: "typescript", label: "TYPESCRIPT", category: "tech", note: "Strict contracts that make rapid iteration fearless." },
  { id: "python", label: "PYTHON", category: "tech", note: "Bridge between clean APIs, Flask services, and ML pipelines." },
  { id: "aiml", label: "AI / ML", category: "tech", note: "Applied NLP, computer vision, and agentic workflows solving real tasks." },
  { id: "threejs", label: "THREE.JS", category: "tech", note: "Bringing spatial 3D depth directly into browser interfaces." },
  { id: "nodejs", label: "NODE.JS", category: "tech", note: "Event-driven backends and real-time tooling." },
  { id: "docker", label: "DOCKER", category: "tech", note: "Reproducible environments from laptop to cloud deploy." },
  { id: "postgresql", label: "POSTGRES", category: "tech", note: "Reliable relational core for structured product data." },
  { id: "astronomy", label: "ASTRONOMY", category: "science", note: "Scale changes how you think about complexity." },
  { id: "quantum", label: "QUANTUM", category: "science", note: "Systems where intuition breaks and deeper math emerges." },
  { id: "astrophysics", label: "ASTROPHYSICS", category: "science", note: "Cosmic mechanics, black holes, and orbital beauty." },
  { id: "neuroscience", label: "NEURAL SCI", category: "science", note: "How biological intelligence inspires artificial neural systems." },
  { id: "anime", label: "ANIME", category: "creative", note: "Dynamic framing, pacing, and bold visual emotion." },
  { id: "sketching", label: "SKETCHING", category: "creative", note: "Traditional pencil work — explore the 3D Sketches sphere." },
  { id: "scifi", label: "SCI-FI", category: "creative", note: "World-building future human-computer interfaces." },
  { id: "music", label: "SYNTH / LO-FI", category: "creative", note: "Soundtrack for late-night debugging and flow states." },
  { id: "philosophy", label: "PHILOSOPHY", category: "philosophy", note: "First-principles thinking before writing line one." },
  { id: "stoicism", label: "STOICISM", category: "philosophy", note: "Stay calm when production breaks at 2 AM." },
  { id: "simplicity", label: "MINIMALISM", category: "philosophy", note: "Remove everything that doesn't earn its pixel." },
];

const RELATIONSHIPS: Record<string, string[]> = {
  react: ["nextjs", "typescript", "threejs", "nodejs"],
  nextjs: ["react", "typescript", "nodejs", "aiml"],
  typescript: ["react", "nextjs", "nodejs", "simplicity"],
  python: ["aiml", "postgresql", "docker", "neuroscience"],
  aiml: ["python", "neuroscience", "quantum", "nextjs", "scifi"],
  threejs: ["react", "sketching", "astrophysics"],
  nodejs: ["react", "nextjs", "typescript", "postgresql", "docker"],
  docker: ["nodejs", "python", "postgresql"],
  postgresql: ["python", "nodejs", "docker"],
  astronomy: ["astrophysics", "quantum", "scifi"],
  quantum: ["astrophysics", "astronomy", "aiml", "philosophy"],
  astrophysics: ["astronomy", "quantum", "threejs"],
  neuroscience: ["aiml", "philosophy"],
  anime: ["sketching", "scifi", "music"],
  sketching: ["anime", "threejs", "simplicity"],
  scifi: ["anime", "astronomy", "aiml", "philosophy"],
  music: ["anime", "stoicism"],
  philosophy: ["stoicism", "simplicity", "quantum", "neuroscience", "scifi"],
  stoicism: ["philosophy", "simplicity", "music"],
  simplicity: ["philosophy", "stoicism", "sketching", "typescript"],
};

const CATEGORY_COLORS: Record<Exclude<Category, "all">, string> = {
  tech: "#38bdf8",
  science: "#c8ff00",
  creative: "#ff4d2e",
  philosophy: "#f4f1ea",
};

export function NeuralNetwork() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<GraphNode[]>([]);
  const hoveredIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>("aiml");
  const draggedNodeRef = useRef<GraphNode | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const activeFilterRef = useRef<Category>("all");
  const pulseRef = useRef<{ active: boolean; start: number; originId: string }>({
    active: false,
    start: 0,
    originId: "aiml",
  });

  const [activeFilter, setActiveFilter] = useState<Category>("all");
  const [selectedNode, setSelectedNode] = useState<(typeof INTERESTS)[number]>(
    INTERESTS.find((i) => i.id === "aiml")!
  );

  useEffect(() => {
    activeFilterRef.current = activeFilter;
  }, [activeFilter]);

  const triggerPulse = (originId?: string) => {
    pulseRef.current = {
      active: true,
      start: performance.now(),
      originId: originId || selectedIdRef.current || "aiml",
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth || 900;
    let height = container.clientHeight || 550;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const setupSize = () => {
      width = container.clientWidth || 900;
      height = container.clientHeight || 550;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setupSize();

    nodesRef.current = INTERESTS.map((interest, idx) => {
      const angle = idx * 2.39996;
      const rx = width * 0.38 * Math.sqrt((idx + 1) / INTERESTS.length);
      const ry = height * 0.34 * Math.sqrt((idx + 1) / INTERESTS.length);
      return {
        ...interest,
        x: width / 2 + Math.cos(angle) * rx,
        y: height / 2 + Math.sin(angle) * ry,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
      };
    });

    const getCanvasCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const findNodeAt = (x: number, y: number): GraphNode | null => {
      for (let i = nodesRef.current.length - 1; i >= 0; i--) {
        const n = nodesRef.current[i];
        if (Math.hypot(x - n.x, y - n.y) <= 32) return n;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      const pos = getCanvasCoords(e.clientX, e.clientY);
      pointerDownPosRef.current = pos;
      const hit = findNodeAt(pos.x, pos.y);
      if (hit) {
        draggedNodeRef.current = hit;
        canvas.setPointerCapture(e.pointerId);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const pos = getCanvasCoords(e.clientX, e.clientY);
      if (draggedNodeRef.current) {
        draggedNodeRef.current.x = Math.max(60, Math.min(width - 60, pos.x));
        draggedNodeRef.current.y = Math.max(60, Math.min(height - 90, pos.y));
        draggedNodeRef.current.vx = 0;
        draggedNodeRef.current.vy = 0;
        canvas.style.cursor = "grabbing";
        return;
      }
      const hit = findNodeAt(pos.x, pos.y);
      hoveredIdRef.current = hit ? hit.id : null;
      canvas.style.cursor = hit ? "pointer" : "default";
    };

    const onPointerUp = (e: PointerEvent) => {
      const pos = getCanvasCoords(e.clientX, e.clientY);
      if (draggedNodeRef.current && pointerDownPosRef.current) {
        const moved = Math.hypot(
          pos.x - pointerDownPosRef.current.x,
          pos.y - pointerDownPosRef.current.y
        );
        if (moved < 6) {
          const clicked = draggedNodeRef.current;
          selectedIdRef.current = clicked.id;
          const fullInfo = INTERESTS.find((item) => item.id === clicked.id);
          if (fullInfo) setSelectedNode(fullInfo);
          triggerPulse(clicked.id);
        }
      }
      draggedNodeRef.current = null;
      pointerDownPosRef.current = null;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);

    let rafId = 0;
    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const nodes = nodesRef.current;
      const focusId = hoveredIdRef.current || selectedIdRef.current;
      const focusNeighbors = focusId ? new Set(RELATIONSHIPS[focusId] || []) : new Set<string>();
      const filter = activeFilterRef.current;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (draggedNodeRef.current?.id === n.id) continue;
        n.x += n.vx;
        n.y += n.vy;

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = m.x - n.x;
          const dy = m.y - n.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 105) {
            const push = (105 - dist) * 0.0028;
            n.vx -= (dx / dist) * push;
            n.vy -= (dy / dist) * push;
            m.vx += (dx / dist) * push;
            m.vy += (dy / dist) * push;
          }
        }

        n.vx *= 0.994;
        n.vy *= 0.994;
        if (Math.hypot(n.vx, n.vy) < 0.16) {
          n.vx += (Math.random() - 0.5) * 0.05;
          n.vy += (Math.random() - 0.5) * 0.05;
        }

        if (n.x < 70) {
          n.x = 70;
          n.vx = Math.abs(n.vx);
        } else if (n.x > width - 70) {
          n.x = width - 70;
          n.vx = -Math.abs(n.vx);
        }
        if (n.y < 64) {
          n.y = 64;
          n.vy = Math.abs(n.vy);
        } else if (n.y > height - 105) {
          n.y = height - 105;
          n.vy = -Math.abs(n.vy);
        }
      }

      const drawnEdges = new Set<string>();
      for (const node of nodes) {
        const related = RELATIONSHIPS[node.id] || [];
        for (const relId of related) {
          const key = node.id < relId ? `${node.id}:${relId}` : `${relId}:${node.id}`;
          if (drawnEdges.has(key)) continue;
          drawnEdges.add(key);
          const other = nodes.find((n) => n.id === relId);
          if (!other) continue;

          const isHighlighted = focusId && (node.id === focusId || other.id === focusId);
          const matchesFilter = filter === "all" || node.category === filter || other.category === filter;

          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(other.x, other.y);

          if (!matchesFilter) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
            ctx.lineWidth = 1;
          } else if (isHighlighted) {
            ctx.strokeStyle = "#c8ff00";
            ctx.lineWidth = 1.6;
          } else {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
            ctx.lineWidth = 1;
          }
          ctx.stroke();

          if (
            pulseRef.current.active &&
            (node.id === pulseRef.current.originId || other.id === pulseRef.current.originId)
          ) {
            const elapsed = (now - pulseRef.current.start) / 850;
            if (elapsed <= 1) {
              const from = node.id === pulseRef.current.originId ? node : other;
              const to = node.id === pulseRef.current.originId ? other : node;
              const px = from.x + (to.x - from.x) * elapsed;
              const py = from.y + (to.y - from.y) * elapsed;
              ctx.beginPath();
              ctx.arc(px, py, 3.5, 0, Math.PI * 2);
              ctx.fillStyle = "#ff4d2e";
              ctx.fill();
            } else {
              pulseRef.current.active = false;
            }
          }
        }
      }

      for (const node of nodes) {
        const color = CATEGORY_COLORS[node.category];
        const isSelected = selectedIdRef.current === node.id;
        const isHovered = hoveredIdRef.current === node.id;
        const isNeighbor = focusNeighbors.has(node.id);
        const matchesFilter = filter === "all" || node.category === filter;
        const alpha = !matchesFilter ? 0.18 : focusId && !isSelected && !isHovered && !isNeighbor ? 0.42 : 1;

        ctx.save();
        ctx.globalAlpha = alpha;

        const r = isSelected || isHovered ? 7 : isNeighbor ? 5.5 : 4.5;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? "#ff4d2e" : color;
        ctx.fill();

        if (isSelected || isHovered) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, r + 6, 0, Math.PI * 2);
          ctx.strokeStyle = isSelected ? "#ff4d2e" : "#ffffff";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.font = `${isSelected || isHovered ? "700" : "500"} 11px 'JetBrains Mono', monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = isSelected ? "#ffffff" : "rgba(244, 241, 234, 0.9)";
        ctx.fillText(node.label, node.x, node.y + 12);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    const resizeObserver = new ResizeObserver(setupSize);
    resizeObserver.observe(container);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const filters: Array<{ id: Category; label: string }> = [
    { id: "all", label: "ALL" },
    { id: "tech", label: "TECH" },
    { id: "science", label: "COSMOS" },
    { id: "creative", label: "CRAFT" },
    { id: "philosophy", label: "ETHOS" },
  ];

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#070709] overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block touch-none" />

      {/* Top Floating Unboxed Filter Strip */}
      <div className="pointer-events-none absolute top-14 left-4 right-4 flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="pointer-events-auto flex items-center border border-white/15 bg-black/70 backdrop-blur-md">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`px-3 py-1.5 text-[10px] font-mono-tech tracking-widest border-r border-white/15 last:border-r-0 transition-colors cursor-pointer ${
                activeFilter === f.id
                  ? "bg-[#f4f1ea] text-black font-semibold"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => triggerPulse()}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#c8ff00]/40 bg-black/75 text-[#c8ff00] text-[10px] font-mono-tech tracking-widest hover:bg-[#c8ff00] hover:text-black transition-colors cursor-pointer"
        >
          <Zap className="h-3 w-3" />
          SYNAPTIC PULSE
        </button>
      </div>

      {/* Bottom Bare Edge Telemetry Readout */}
      <div className="pointer-events-none absolute bottom-14 left-0 right-0 border-t border-white/15 bg-black/65 backdrop-blur-md px-4 md:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono-tech font-bold text-[#ff4d2e] tracking-widest">
            {selectedNode.label}
          </span>
          <span className="text-xs text-neutral-300">{selectedNode.note}</span>
        </div>
        <span className="text-[10px] font-mono-tech text-neutral-500 uppercase tracking-widest shrink-0">
          DRAG NODES TO REWIRE · CLICK TO PULSE
        </span>
      </div>
    </div>
  );
}
