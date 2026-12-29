"use client"

import { motion } from "framer-motion"
import { ExternalLink, Github, TrendingUp, Sparkles, ArrowUpRight, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function ProjectContent({
  project,
  onAskAI,
}: {
  project: any
  onAskAI?: (prompt: string) => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-8 pb-12"
    >
      {/* Hero Header */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl overflow-hidden">
        {project.image && (
          <div className="relative h-64 md:h-80 w-full overflow-hidden">
            <img
              src={project.image}
              alt={project.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d] via-[#0d0d0d]/40 to-transparent" />
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <Badge className="bg-black/60 backdrop-blur-md text-white border-white/15">
                {project.category}
              </Badge>
              {project.year && (
                <Badge variant="outline" className="bg-black/60 backdrop-blur-md border-white/15 text-neutral-300 font-mono-tech">
                  {project.year}
                </Badge>
              )}
            </div>
          </div>
        )}

        <div className="p-6 md:p-8 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="space-y-2">
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
                {project.title}
              </h1>
              <p className="text-base text-neutral-400 leading-relaxed max-w-2xl">
                {project.longDescription || project.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            {project.demo && (
              <Button
                onClick={() => window.open(project.demo, "_blank")}
                className="gap-2 rounded-full bg-white text-black hover:bg-neutral-200"
              >
                <ExternalLink className="h-4 w-4" />
                Live Demo
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            )}
            {project.github && (
              <Button
                variant="outline"
                onClick={() => window.open(project.github, "_blank")}
                className="gap-2 rounded-full border-white/15 bg-white/5 hover:bg-white/10"
              >
                <Github className="h-4 w-4" />
                Source Code
              </Button>
            )}
            {onAskAI && (
              <Button
                variant="ghost"
                onClick={() => onAskAI(`Tell me about ${project.title}`)}
                className="gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 hover:text-white"
              >
                <Sparkles className="h-4 w-4" />
                Ask AI Deep Dive
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Metrics */}
      {project.metrics && (
        <div className="space-y-3">
          <h3 className="text-xs font-mono-tech uppercase tracking-widest text-neutral-400 flex items-center gap-2">
            <TrendingUp className="h-3.5 w-3.5 text-violet-400" />
            Measured Impact
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Object.entries(project.metrics).map(([key, value]) => (
              <div
                key={key}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 hover:border-violet-500/30 transition-colors"
              >
                <div className="text-2xl md:text-3xl font-bold text-white font-display">
                  {value as string}
                </div>
                <div className="text-xs text-neutral-400 mt-1 capitalize font-mono-tech">
                  {key.replace(/([A-Z])/g, " $1").trim()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Architecture / Story Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {project.problem && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-2">
            <span className="text-xs font-mono-tech uppercase tracking-wider text-rose-400">01 / Problem</span>
            <p className="text-sm text-neutral-300 leading-relaxed">{project.problem}</p>
          </div>
        )}
        {project.approach && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-2">
            <span className="text-xs font-mono-tech uppercase tracking-wider text-cyan-400">02 / Approach</span>
            <p className="text-sm text-neutral-300 leading-relaxed">{project.approach}</p>
          </div>
        )}
        {project.results && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-2">
            <span className="text-xs font-mono-tech uppercase tracking-wider text-emerald-400">03 / Outcome</span>
            <p className="text-sm text-neutral-300 leading-relaxed">{project.results}</p>
          </div>
        )}
      </div>

      {/* Tech Stack */}
      {project.tags?.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
          <h3 className="text-xs font-mono-tech uppercase tracking-widest text-neutral-400 flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            Stack & Capabilities
          </h3>
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag: string) => (
              <Badge
                key={tag}
                variant="outline"
                className="rounded-full border-white/15 bg-white/5 px-3 py-1 text-xs text-neutral-200"
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}
