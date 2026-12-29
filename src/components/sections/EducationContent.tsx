"use client"

import { motion } from "framer-motion"
import { Calendar, GraduationCap, CheckCircle2, Award } from "lucide-react"
import portfolioData from "@/lib/portfolio-data.json"
import { Badge } from "@/components/ui/badge"

export function EducationContent() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 pb-12"
    >
      <div className="space-y-2">
        <p className="text-xs font-mono-tech uppercase tracking-widest text-violet-400">Academic Background</p>
        <h1 className="text-3xl font-bold tracking-tight text-white">Education & Foundations</h1>
      </div>

      <div className="space-y-5">
        {portfolioData.education.map((edu, index) => (
          <motion.div
            key={edu.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-violet-400">
                  <GraduationCap className="h-4 w-4" />
                  <span className="text-sm font-medium">{edu.field}</span>
                </div>
                <h2 className="text-xl font-bold text-white">{edu.degree}</h2>
                <p className="text-sm text-neutral-400">{edu.institution}</p>
              </div>
              <Badge variant="outline" className="w-fit border-white/15 bg-white/5 font-mono-tech text-xs gap-1.5">
                <Calendar className="h-3 w-3" />
                {edu.startDate} — {edu.endDate}
              </Badge>
            </div>

            <p className="text-sm text-neutral-300 leading-relaxed">{edu.description}</p>

            {edu.achievements?.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-xs font-mono-tech uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-cyan-400" />
                  Highlights
                </p>
                <ul className="space-y-1.5">
                  {edu.achievements.map((item, idx) => (
                    <li key={idx} className="text-sm text-neutral-300 flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}
