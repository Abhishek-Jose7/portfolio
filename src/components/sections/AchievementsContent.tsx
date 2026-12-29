"use client"

import { motion } from "framer-motion"
import { Award, ExternalLink, Calendar, Sparkles } from "lucide-react"
import portfolioData from "@/lib/portfolio-data.json"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export function AchievementsContent() {
  const achievements = portfolioData.achievements as Array<{
    id: string
    title: string
    category: string
    date: string
    description: string
  }>

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8 pb-12"
    >
      <div className="space-y-2">
        <p className="text-xs font-mono-tech uppercase tracking-widest text-violet-400">Milestones & Credentials</p>
        <h1 className="text-3xl font-bold tracking-tight text-white">Achievements & Certifications</h1>
      </div>

      {achievements.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((achievement) => (
            <div key={achievement.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-semibold text-white">{achievement.title}</h3>
                <Badge variant="outline">{achievement.category}</Badge>
              </div>
              <p className="text-xs text-neutral-400 flex items-center gap-1.5">
                <Calendar className="h-3 w-3" />
                {achievement.date}
              </p>
              <p className="text-sm text-neutral-300">{achievement.description}</p>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-sm font-mono-tech uppercase tracking-wider text-neutral-400 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-cyan-400" />
          Verified Certifications
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {portfolioData.certifications.map((cert) => (
            <div
              key={cert.id}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex flex-col justify-between gap-4 hover:border-violet-500/30 transition-colors"
            >
              <div className="space-y-2">
                <div className="h-9 w-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                  <Award className="h-4 w-4" />
                </div>
                <h3 className="text-base font-semibold text-white leading-snug">{cert.name}</h3>
                <p className="text-xs text-neutral-400">{cert.issuer}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <span className="text-xs font-mono-tech text-neutral-400">{cert.date}</span>
                {cert.url && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => window.open(cert.url, "_blank")}
                    className="h-7 px-2 text-xs gap-1 text-violet-300 hover:text-white"
                  >
                    Verify <ExternalLink className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
