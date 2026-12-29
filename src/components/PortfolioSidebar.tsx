"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  ChevronRight,
  ChevronDown,
  Download,
  User,
  Briefcase,
  Award,
  Mail,
  FolderGit2,
  Github,
  Linkedin,
  Instagram,
  Plus,
  MessageSquare,
  Sparkles,
  Palette,
  Code2,
  Zap,
  Database,
  Globe,
  Cpu,
  Smartphone,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import portfolioData from "@/lib/portfolio-data.json"

interface ChatSession {
  id: string
  title: string
  timestamp: number
  messages: any[]
}

interface PortfolioSidebarProps {
  onSectionClick: (section: string, item?: any) => void
  onNewChat: () => void
  activeSection?: string
  isOpen: boolean
  onToggle: (open: boolean) => void
  chatSessions: ChatSession[]
  onLoadChat: (chatId: string) => void
  currentChatId: string | null
}

const projectIcons: Record<string, any> = {
  "AI/ML": Cpu,
  "Web App": Globe,
  "Mobile App": Smartphone,
  "Analytics": Zap,
  "E-Commerce": Database,
  "SaaS": Code2,
  "Web / Community": Globe,
  "Legal / AI": Cpu,
  "Retail / AI": Zap,
  "AI / Accessibility": Cpu,
}

function getProjectIcon(category: string) {
  return projectIcons[category] || Code2
}

export function PortfolioSidebar({
  onSectionClick,
  onNewChat,
  activeSection,
  isOpen,
  onToggle,
  chatSessions,
  onLoadChat,
  currentChatId,
}: PortfolioSidebarProps) {
  const [projectsExpanded, setProjectsExpanded] = useState(true)
  const [chatsExpanded, setChatsExpanded] = useState(true)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && isMobile) {
        onToggle(false)
      }
    }
    window.addEventListener("keydown", handleEsc)
    return () => window.removeEventListener("keydown", handleEsc)
  }, [isOpen, isMobile, onToggle])

  const sections = [
    { id: "about", label: "About Me", icon: User },
    { id: "skills", label: "Skills", icon: Award },
    { id: "experience", label: "Experience", icon: Briefcase },
    { id: "sketches", label: "Sketches", icon: Palette },
    { id: "contact", label: "Contact", icon: Mail },
  ]

  return (
    <>
      <AnimatePresence>
        {isOpen && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={() => onToggle(false)}
          />
        )}
      </AnimatePresence>

      {/* Fixed 60px desktop flow spacer keeps the adjacent WebGL Canvas at a constant size
          so opening/closing the drawer runs purely on the GPU compositor with zero resize jerk */}
      {!isMobile && <div className="w-[60px] flex-shrink-0 h-screen" aria-hidden="true" />}

      {/* Always-mounted 60px collapsed icon rail (desktop) */}
      {!isMobile && (
        <motion.div
          initial={false}
          animate={{ opacity: isOpen ? 0 : 1 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed left-0 top-0 bottom-0 w-[60px] border-r border-white/10 bg-sidebar/95 backdrop-blur-xl z-40 h-screen flex flex-col items-center py-4 gap-3"
          style={{ pointerEvents: isOpen ? "none" : "auto" }}
        >
          <Button
            onClick={() => onToggle(true)}
            size="icon"
            variant="ghost"
            className="h-9 w-9 flex-shrink-0"
            title="Expand Sidebar"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          <Separator className="w-8" />

          <button
            onClick={onNewChat}
            className="h-9 w-9 rounded-lg bg-gradient-to-br from-violet-500 to-primary flex items-center justify-center flex-shrink-0"
            title="AI Chat Home"
          >
            <Sparkles className="h-4 w-4 text-white" />
          </button>

          <Separator className="w-8" />

          <Button
            onClick={onNewChat}
            size="icon"
            variant="ghost"
            className="h-9 w-9 flex-shrink-0"
            title="New Chat"
            aria-label="New chat"
          >
            <Plus className="h-4 w-4" />
          </Button>

          <Separator className="w-8" />

          {sections.map((section) => {
            const Icon = section.icon
            const isActive = activeSection === section.id
            return (
              <Button
                key={section.id}
                onClick={() => onSectionClick(section.id)}
                size="icon"
                variant="ghost"
                className={`h-9 w-9 flex-shrink-0 ${
                  isActive ? "bg-violet-500/20 text-violet-300 border border-violet-500/30" : ""
                }`}
                title={section.label}
                aria-label={section.label}
              >
                <Icon className="h-4 w-4" />
              </Button>
            )
          })}
        </motion.div>
      )}

      {/* GPU-composited sliding 270px drawer — ZERO width animation, ZERO WebGL reflow! */}
      <motion.div
        initial={false}
        animate={{
          x: isOpen ? 0 : -270,
          opacity: isOpen ? 1 : 0.92,
        }}
        transition={{
          duration: isMobile ? 0.28 : 0.36,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="fixed left-0 top-0 bottom-0 h-screen w-[270px] overflow-hidden border-r border-white/10 bg-gradient-to-b from-sidebar/96 via-sidebar/96 to-sidebar/96 backdrop-blur-xl z-50"
        style={{
          boxShadow: isOpen ? "6px 0 36px rgba(0, 0, 0, 0.38), inset -1px 0 0 0 rgba(255, 255, 255, 0.06)" : "none",
          willChange: "transform",
          pointerEvents: isOpen ? "auto" : "none",
        }}
      >
        <div className="flex h-full flex-col" style={{ width: 270 }}>
              {/* Logo at top */}
              <div className="px-4 pt-5 pb-3">
                <div className="flex items-center justify-between">
                  <button
                    onClick={onNewChat}
                    className="flex items-center gap-2.5 group text-left"
                    title="Back to AI Chat"
                  >
                    <div className="relative h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 via-primary to-cyan-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-violet-500/20 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-[shimmer_3s_ease-in-out_infinite]" />
                      <Sparkles className="h-4 w-4 text-white relative z-10" />
                    </div>
                    <span className="text-xs font-mono-tech uppercase tracking-widest text-muted-foreground group-hover:text-foreground transition-colors">
                      AJ // OS
                    </span>
                  </button>
                  <Button
                    onClick={() => onToggle(false)}
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 flex-shrink-0"
                    aria-label="Close sidebar"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Profile Section */}
              <div className="px-4 pb-4 pt-1">
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-sm font-semibold">{portfolioData.personal.name}</h3>
                  <p className="text-xs text-muted-foreground">{portfolioData.personal.title}</p>
                </div>
              </div>

              {/* New Chat Button */}
              <div className="px-4 pb-2">
                <Button
                  onClick={onNewChat}
                  size="sm"
                  className="relative w-full justify-start gap-2 bg-white/5 hover:bg-white/10 text-foreground border border-white/10 h-9 backdrop-blur-sm transition-all duration-200 overflow-hidden group"
                >
                  <Plus className="h-4 w-4 flex-shrink-0 relative z-10" />
                  <span className="text-sm relative z-10">New Chat</span>
                </Button>
              </div>

              {/* Download Resume */}
              <div className="px-4 pb-3">
                <Button
                  onClick={() => window.open(portfolioData.personal.resumeUrl, "_blank")}
                  size="sm"
                  className="relative w-full justify-start gap-2 bg-gradient-to-r from-violet-600 to-primary hover:from-violet-500 hover:to-primary/90 text-white h-9 shadow-lg shadow-violet-500/20 transition-all duration-300 overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <Download className="h-4 w-4 flex-shrink-0 relative z-10" />
                  <span className="text-sm relative z-10">Download Resume</span>
                </Button>
              </div>

              <Separator />

              {/* Main Content - Scrollable */}
              <ScrollArea className="flex-1 overflow-y-auto">
                <div className="space-y-4 px-4 py-3">
                  {/* Sections */}
                  <div>
                    <div className="mb-2 flex items-center gap-2 px-2">
                      <MessageSquare className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                      <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Explore
                      </h4>
                    </div>
                    <div className="space-y-1">
                      {sections.map((section) => {
                        const Icon = section.icon
                        const isActive = activeSection === section.id
                        return (
                          <Button
                            key={section.id}
                            onClick={() => onSectionClick(section.id)}
                            variant="ghost"
                            size="sm"
                            className={`w-full justify-start gap-2.5 text-sm h-8 px-2.5 transition-all ${
                              isActive
                                ? "bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/20"
                                : "hover:bg-white/5"
                            }`}
                          >
                            <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${isActive ? "text-violet-400" : ""}`} />
                            <span className="truncate text-left">{section.label}</span>
                          </Button>
                        )
                      })}
                    </div>
                  </div>

                  <Separator />

                  {/* Projects */}
                  <div>
                    <Button
                      onClick={() => setProjectsExpanded(!projectsExpanded)}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start gap-2 px-2 mb-1 hover:bg-white/5 h-8"
                    >
                      <FolderGit2 className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                      <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex-1 text-left">
                        Projects
                      </h4>
                      <motion.div
                        animate={{ rotate: projectsExpanded ? 0 : -90 }}
                        transition={{ duration: 0.2 }}
                        className="flex-shrink-0"
                      >
                        <ChevronDown className="h-3 w-3 text-muted-foreground" />
                      </motion.div>
                    </Button>

                    <AnimatePresence initial={false}>
                      {projectsExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          style={{ overflow: "hidden" }}
                        >
                          <div className="space-y-1 pt-1">
                            {portfolioData.projects.map((project) => {
                              const ProjectIcon = getProjectIcon(project.category)
                              const isActive = activeSection === `project-${project.id}`
                              return (
                                <Button
                                  key={project.id}
                                  onClick={() => onSectionClick("project", project)}
                                  variant="ghost"
                                  size="sm"
                                  className={`w-full justify-start gap-2 text-sm h-8 px-2.5 ${
                                    isActive
                                      ? "bg-violet-500/15 text-violet-300 border border-violet-500/30"
                                      : "hover:bg-white/5"
                                  }`}
                                >
                                  <ProjectIcon className="h-3.5 w-3.5 flex-shrink-0 text-violet-400/80" />
                                  <span className="truncate text-left">{project.title}</span>
                                </Button>
                              )
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Recent Chats */}
                  {chatSessions.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <Button
                          onClick={() => setChatsExpanded(!chatsExpanded)}
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start gap-2 px-2 mb-1 hover:bg-white/5 h-8"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                          <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex-1 text-left">
                            Recent Chats
                          </h4>
                          <motion.div
                            animate={{ rotate: chatsExpanded ? 0 : -90 }}
                            transition={{ duration: 0.2 }}
                            className="flex-shrink-0"
                          >
                            <ChevronDown className="h-3 w-3 text-muted-foreground" />
                          </motion.div>
                        </Button>

                        <AnimatePresence initial={false}>
                          {chatsExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              style={{ overflow: "hidden" }}
                            >
                              <div className="space-y-1 pt-1">
                                {chatSessions.slice(-5).reverse().map((chat) => (
                                  <Button
                                    key={chat.id}
                                    onClick={() => onLoadChat(chat.id)}
                                    variant="ghost"
                                    size="sm"
                                    className={`w-full justify-start gap-2 text-sm h-8 px-2.5 ${
                                      currentChatId === chat.id && !activeSection
                                        ? "bg-violet-500/15 text-violet-300 border border-violet-500/30"
                                        : "hover:bg-white/5"
                                    }`}
                                  >
                                    <MessageSquare className="h-3.5 w-3.5 flex-shrink-0 text-primary/70" />
                                    <span className="truncate text-left text-xs">{chat.title}</span>
                                  </Button>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </>
                  )}
                </div>
              </ScrollArea>

              {/* Footer - Social Links */}
              <div className="border-t border-border px-4 py-3.5">
                <div className="flex items-center justify-center gap-3">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 flex-shrink-0 hover:bg-white/10"
                    onClick={() => window.open(portfolioData.social.github, "_blank")}
                    title="GitHub"
                  >
                    <Github className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 flex-shrink-0 hover:bg-white/10"
                    onClick={() => window.open(portfolioData.social.linkedin, "_blank")}
                    title="LinkedIn"
                  >
                    <Linkedin className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 flex-shrink-0 hover:bg-white/10"
                    onClick={() => window.open(portfolioData.social.instagram, "_blank")}
                    title="Instagram"
                  >
                    <Instagram className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
      </motion.div>
    </>
  )
}
