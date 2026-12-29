"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { motion } from "framer-motion"
import { Download, Share2, X, Menu, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PortfolioSidebar } from "@/components/PortfolioSidebar"
import { ChatMessage } from "@/components/ChatMessage"
import { ChatInput } from "@/components/ChatInput"
import { SuggestedPrompts } from "@/components/SuggestedPrompts"
import { EtherealShadow } from "@/components/ui/ethereal-shadow"
import DecryptedText from "@/components/ui/DecryptedText"
import { exportChatToPDF } from "@/lib/exportToPdf"
import { cn } from "@/lib/utils"
import portfolioData from "@/lib/portfolio-data.json"
import { ProjectContent } from "@/components/sections/ProjectContent"
import { AboutContent } from "@/components/sections/AboutContent"
import { SkillsContent } from "@/components/sections/SkillsContent"
import { ExperienceContent } from "@/components/sections/ExperienceContent"
import { EducationContent } from "@/components/sections/EducationContent"
import { AchievementsContent } from "@/components/sections/AchievementsContent"
import { SketchesContent } from "@/components/sections/SketchesContent"
import { ContactContent } from "@/components/sections/ContactContent"
import { usePathname } from "next/navigation"

interface Message {
  role: "user" | "assistant"
  content: string
  isTyping?: boolean
}

interface ChatSession {
  id: string
  title: string
  timestamp: number
  messages: Message[]
}

const DEFAULT_SUGGESTIONS = [
  "Show me your best work",
  "Tell me about the Legal Assistant AI",
  "Walk me through your journey",
  "What are your strongest skills?",
  "Show me your AI projects",
]

function resolveRouteState(pathname: string | null): { section: string | null; item: any } {
  if (!pathname || pathname === "/") return { section: null, item: null }
  const path = pathname.replace(/^\/+|\/+$/g, "")
  if (!path) return { section: null, item: null }

  const project = portfolioData.projects.find(
    (p) => p.title.toLowerCase().replace(/\s+/g, "-") === path
  )
  if (project) {
    return { section: `project-${project.id}`, item: project }
  }

  if (["about", "skills", "experience", "education", "achievements", "sketches", "contact"].includes(path)) {
    return { section: path, item: null }
  }

  return { section: null, item: null }
}

export function PortfolioContent() {
  const pathname = usePathname()
  const initialRoute = resolveRouteState(pathname)

  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPersona, setCurrentPersona] = useState<"professional" | "casual" | "technical">("casual")
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS)
  const [activeSection, setActiveSection] = useState<string | null>(initialRoute.section)
  const [activeSectionItem, setActiveSectionItem] = useState<any>(initialRoute.item)
  const scrollRef = useRef<HTMLDivElement>(null)
  const sectionScrollRef = useRef<HTMLDivElement>(null)
  const [sessionId] = useState(() => Math.random().toString(36).substring(7))
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [isMobile, setIsMobile] = useState(false)
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([])
  const [currentChatId, setCurrentChatId] = useState<string | null>(null)
  const [shareFeedback, setShareFeedback] = useState(false)

  // Hydrate persisted chat sessions cleanly on client
  useEffect(() => {
    try {
      const savedSessions = sessionStorage.getItem("chatSessions")
      const parsedSessions: ChatSession[] = savedSessions ? JSON.parse(savedSessions) : []
      setChatSessions(parsedSessions)

      const savedMessages = sessionStorage.getItem("chatMessages")
      const savedChatId = sessionStorage.getItem("currentChatId")
      if (savedMessages && !initialRoute.section) {
        const parsedMsgs: Message[] = JSON.parse(savedMessages).map((m: Message) => ({
          ...m,
          isTyping: false,
        }))
        if (parsedMsgs.length > 0) {
          setMessages(parsedMsgs)
          setCurrentChatId(savedChatId || parsedSessions[parsedSessions.length - 1]?.id || null)
        }
      }
    } catch {
      // ignore corrupted sessionStorage
    }
  }, [])

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      setSidebarOpen(!mobile)
    }
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  // Handle browser back / forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const resolved = resolveRouteState(window.location.pathname)
      setActiveSection(resolved.section)
      setActiveSectionItem(resolved.item)
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  // Scroll chat to bottom
  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, isLoading, scrollToBottom])

  // Persist chat sessions
  useEffect(() => {
    if (typeof window === "undefined") return
    if (currentChatId && messages.length > 0) {
      const storableMessages = messages.map(({ role, content }) => ({ role, content }))
      sessionStorage.setItem("chatMessages", JSON.stringify(storableMessages))
      sessionStorage.setItem("currentChatId", currentChatId)
      setChatSessions((prev) => {
        const updated = prev.map((chat) =>
          chat.id === currentChatId ? { ...chat, messages: storableMessages } : chat
        )
        sessionStorage.setItem("chatSessions", JSON.stringify(updated))
        return updated
      })
    }
  }, [messages, currentChatId])

  // Sync URL cleanly when activeSection changes
  useEffect(() => {
    if (typeof window === "undefined") return
    if (activeSection) {
      const targetPath = activeSection.startsWith("project-")
        ? `/${activeSectionItem?.title.toLowerCase().replace(/\s+/g, "-")}`
        : `/${activeSection}`
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, "", targetPath)
      }
    } else if (window.location.pathname !== "/") {
      window.history.pushState({}, "", "/")
    }
    if (sectionScrollRef.current) {
      sectionScrollRef.current.scrollTop = 0
    }
  }, [activeSection, activeSectionItem])

  const isChatEmpty = messages.length === 0 && !activeSection

  const handleSendMessage = async (message: string) => {
    const userMessage: Message = { role: "user", content: message }

    // Ensure we are in chat view if triggered from a section page
    if (activeSection) {
      setActiveSection(null)
      setActiveSectionItem(null)
    }

    let chatId = currentChatId
    if (!chatId) {
      chatId = `chat_${Date.now()}_${Math.random().toString(36).substring(7)}`
      const chatTitle = message.length > 48 ? message.substring(0, 48) + "..." : message
      const newSession: ChatSession = {
        id: chatId,
        title: chatTitle,
        timestamp: Date.now(),
        messages: [userMessage],
      }
      setChatSessions((prev) => {
        const updated = [...prev, newSession]
        sessionStorage.setItem("chatSessions", JSON.stringify(updated))
        return updated
      })
      setCurrentChatId(chatId)
      sessionStorage.setItem("currentChatId", chatId)
    }

    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)

    try {
      const recentHistory = messages.slice(-10).map(({ role, content }) => ({ role, content }))
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          sessionId,
          persona: currentPersona,
          history: recentHistory,
        }),
      })

      const data = await response.json()

      const assistantMessage: Message = {
        role: "assistant",
        content: data.response || "Sorry, I couldn't generate a response.",
        isTyping: true,
      }

      setMessages((prev) => [...prev, assistantMessage])

      if (data.suggestions) {
        setSuggestions(data.suggestions)
      }
    } catch (error) {
      console.error("Failed to send message:", error)
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handlePersonaChange = async (
    targetIndex: number,
    persona: "professional" | "casual" | "technical"
  ) => {
    setCurrentPersona(persona)

    // Find the closest preceding user message for this assistant reply
    let precedingUserPrompt = "Tell me about yourself"
    for (let i = targetIndex - 1; i >= 0; i--) {
      if (messages[i]?.role === "user") {
        precedingUserPrompt = messages[i].content
        break
      }
    }

    setIsLoading(true)
    try {
      const recentHistory = messages
        .slice(0, targetIndex)
        .slice(-10)
        .map(({ role, content }) => ({ role, content }))
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: precedingUserPrompt,
          sessionId,
          persona,
          regenerate: true,
          history: recentHistory,
        }),
      })

      const data = await response.json()

      setMessages((prev) =>
        prev.map((msg, idx) =>
          idx === targetIndex
            ? { role: "assistant", content: data.response, isTyping: true }
            : msg
        )
      )
    } catch (error) {
      console.error("Failed to regenerate message:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSectionClick = (section: string, item?: any) => {
    setActiveSection(section === "project" ? `project-${item?.id}` : section)
    setActiveSectionItem(item || null)

    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false)
    }
  }

  const handleNewChat = () => {
    setMessages([])
    setCurrentChatId(null)
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("chatMessages")
      sessionStorage.removeItem("currentChatId")
    }
    setActiveSection(null)
    setActiveSectionItem(null)
    setCurrentPersona("casual")
    setSuggestions(DEFAULT_SUGGESTIONS)
  }

  const handleCloseSection = () => {
    setActiveSection(null)
    setActiveSectionItem(null)
  }

  const handleLoadChat = (chatId: string) => {
    const chat = chatSessions.find((c) => c.id === chatId)
    if (chat) {
      const loadedMessages = chat.messages.map((msg) => ({
        ...msg,
        isTyping: false,
      }))
      setMessages(loadedMessages)
      setCurrentChatId(chatId)
      setActiveSection(null)
      setActiveSectionItem(null)

      if (typeof window !== "undefined") {
        sessionStorage.setItem("chatMessages", JSON.stringify(loadedMessages))
        sessionStorage.setItem("currentChatId", chatId)
      }

      if (window.innerWidth < 768) {
        setSidebarOpen(false)
      }
    }
  }

  const handleAskAI = (prompt: string) => {
    setMessages([])
    setCurrentChatId(null)
    setActiveSection(null)
    setActiveSectionItem(null)
    setTimeout(() => {
      handleSendMessage(prompt)
    }, 30)
  }

  const handleExportChat = () => {
    if (messages.length === 0) return
    exportChatToPDF(messages)
  }

  const handleShareChat = async () => {
    const chatText = messages
      .map((msg) => `${msg.role === "user" ? "You" : "Abhishek Jose AI"}: ${msg.content}`)
      .join("\n\n")

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Chat with Abhishek Jose",
          text: chatText,
        })
        return
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(chatText)
    setShareFeedback(true)
    setTimeout(() => setShareFeedback(false), 2000)
  }

  const renderSectionContent = () => {
    if (!activeSection) return null
    const sectionType = activeSection.startsWith("project-") ? "project" : activeSection

    const sectionTitle =
      sectionType === "project"
        ? activeSectionItem?.title
        : sectionType === "about"
          ? "About"
          : sectionType === "contact"
            ? "Contact"
            : sectionType.charAt(0).toUpperCase() + sectionType.slice(1)

    const isFullBleedStage = ["sketches", "about", "skills", "experience", "contact"].includes(sectionType)

    if (isFullBleedStage) {
      return (
        <div className="flex-1 flex flex-col relative h-full w-full overflow-hidden bg-[#09090b]">
          {/* Minimal Floating Chrome */}
          {!sidebarOpen && (
            <div className="absolute top-4 left-4 z-40 md:hidden">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setSidebarOpen(true)}
                className="h-9 w-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white hover:bg-white/15"
                aria-label="Open sidebar"
              >
                <Menu className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="absolute top-4 right-4 z-40">
            <Button
              size="icon"
              variant="ghost"
              onClick={handleCloseSection}
              className="h-9 w-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-neutral-300 hover:text-white hover:bg-white/15"
              title="Back to Chat"
              aria-label="Close section"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Full-Bleed Interactive Canvas */}
          <div className="flex-1 w-full h-full relative overflow-hidden">
            {sectionType === "sketches" && <SketchesContent />}
            {sectionType === "about" && <AboutContent />}
            {sectionType === "skills" && <SkillsContent />}
            {sectionType === "experience" && (
              <ExperienceContent onSidebarToggle={setSidebarOpen} />
            )}
            {sectionType === "contact" && <ContactContent />}
          </div>
        </div>
      )
    }

    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b border-white/10 bg-background/80 backdrop-blur-xl flex-shrink-0 z-30">
          <div className="px-4 md:px-8 py-3">
            <div className="flex items-center justify-center md:justify-between relative">
              {!sidebarOpen && (
                <div className="absolute left-0 md:hidden flex items-center h-full">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setSidebarOpen(true)}
                    className="h-8 w-8 rounded-full"
                    aria-label="Open sidebar"
                  >
                    <Menu className="h-4 w-4" />
                  </Button>
                </div>
              )}

              <div className="flex items-center gap-3 px-10 md:px-0">
                <h2 className="text-base md:text-lg font-semibold truncate">{sectionTitle}</h2>
              </div>

              <div className="absolute right-0 flex items-center gap-2 h-full">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleAskAI(`Tell me about ${sectionTitle}`)}
                  className="hidden sm:inline-flex h-8 rounded-full gap-1.5 text-xs text-muted-foreground hover:text-white hover:bg-white/10"
                >
                  <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                  Ask AI
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleCloseSection}
                  className="h-8 w-8 rounded-full"
                  title="Return to Chat"
                  aria-label="Close section"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div
          ref={sectionScrollRef}
          className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 md:py-10">
            {sectionType === "project" && activeSectionItem && (
              <ProjectContent project={activeSectionItem} onAskAI={handleAskAI} />
            )}
            {sectionType === "education" && <EducationContent />}
            {sectionType === "achievements" && <AchievementsContent />}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <PortfolioSidebar
        onSectionClick={handleSectionClick}
        onNewChat={handleNewChat}
        activeSection={activeSection || undefined}
        isOpen={sidebarOpen}
        onToggle={setSidebarOpen}
        chatSessions={chatSessions}
        onLoadChat={handleLoadChat}
        currentChatId={currentChatId}
      />

      <div className="flex-1 flex flex-col relative h-screen overflow-hidden">
        {!sidebarOpen && !activeSection && (
          <div className="absolute top-4 left-4 z-30 md:hidden">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setSidebarOpen(true)}
              className="rounded-full glass h-10 w-10"
              title="Open Menu"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        )}

        <div className="absolute top-4 right-4 z-30 flex gap-2">
          {!activeSection && messages.length > 0 && (
            <>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleShareChat}
                className="rounded-full glass"
                title={shareFeedback ? "Copied!" : "Share Chat"}
                aria-label="Share chat"
              >
                <Share2 className={cn("h-4 w-4", shareFeedback && "text-emerald-400")} />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleExportChat}
                className="rounded-full glass"
                title="Export as PDF"
                aria-label="Export chat as PDF"
              >
                <Download className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>

        {activeSection ? (
          renderSectionContent()
        ) : (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {isChatEmpty ? (
              <div className="flex-1 flex flex-col items-center justify-center px-4 py-16 md:py-0 relative overflow-y-auto">
                <div
                  className="pointer-events-none absolute inset-0 z-0"
                  style={{
                    background: "radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.15), transparent 70%)",
                  }}
                >
                  {isMobile ? (
                    <div className="absolute inset-0 overflow-hidden pointer-events-none">
                      <div
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] aspect-square rounded-full opacity-20"
                        style={{ background: "radial-gradient(circle, rgba(139, 92, 246, 0.4) 0%, transparent 70%)" }}
                      />
                      <div className="absolute inset-0 backdrop-blur-[60px]" />
                    </div>
                  ) : (
                    <EtherealShadow
                      sizing="stretch"
                      color="rgba(139, 92, 246, 0.8)"
                      animation={{ scale: 80, speed: 95 }}
                      noise={{ opacity: 50, scale: 1.5 }}
                      className="pointer-events-none"
                    />
                  )}
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="relative z-20 w-full max-w-3xl space-y-6 md:space-y-8 mx-auto"
                >
                  <div className="text-center space-y-2">
                    <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                      Hi, I'm{" "}
                      {isMobile ? (
                        <span>{portfolioData.personal.name}</span>
                      ) : (
                        <DecryptedText
                          text={portfolioData.personal.name}
                          animateOn="hover"
                          speed={80}
                          maxIterations={20}
                          className="cursor-pointer"
                          parentClassName="inline-block align-baseline"
                          style={{ display: "inline-block", verticalAlign: "baseline" }}
                        />
                      )}
                    </h1>
                    <p className="text-sm md:text-base text-muted-foreground">
                      {portfolioData.personal.title}
                    </p>
                  </div>

                  <div className="w-full">
                    <SuggestedPrompts prompts={suggestions} onSelect={handleSendMessage} />
                  </div>

                  <ChatInput
                    onSend={handleSendMessage}
                    disabled={isLoading}
                    centered
                    currentPersona={currentPersona}
                    onPersonaChange={setCurrentPersona}
                  />
                </motion.div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col h-full bg-transparent relative">
                <div className="pointer-events-none absolute top-0 left-0 right-0 h-12 bg-gradient-to-b from-background to-transparent z-10" />

                <div
                  className="flex-1 overflow-y-auto overflow-x-hidden pb-36 md:pb-40"
                  ref={scrollRef}
                  style={{ WebkitOverflowScrolling: "touch" }}
                >
                  <div className="max-w-4xl mx-auto py-4 px-3 md:px-4">
                    {messages.map((message, index) => (
                      <ChatMessage
                        key={`${index}-${message.role}`}
                        role={message.role}
                        content={message.content}
                        isTyping={message.isTyping}
                        onPersonaChange={(persona) => handlePersonaChange(index, persona)}
                        onTypingProgress={scrollToBottom}
                      />
                    ))}
                    {isLoading && (
                      <div className="flex gap-3 px-4 py-2 my-2">
                        <div className="shrink-0">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-500/15 border border-violet-500/30">
                            <div className="flex space-x-1">
                              <motion.div
                                animate={{ opacity: [0.3, 1, 0.3] }}
                                transition={{ duration: 1.2, repeat: Infinity, delay: 0 }}
                                className="w-1.5 h-1.5 bg-violet-400 rounded-full"
                              />
                              <motion.div
                                animate={{ opacity: [0.3, 1, 0.3] }}
                                transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
                                className="w-1.5 h-1.5 bg-violet-400 rounded-full"
                              />
                              <motion.div
                                animate={{ opacity: [0.3, 1, 0.3] }}
                                transition={{ duration: 1.2, repeat: Infinity, delay: 0.4 }}
                                className="w-1.5 h-1.5 bg-violet-400 rounded-full"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background via-background/80 to-transparent z-10" />

                <div className="absolute bottom-4 md:bottom-6 left-0 right-0 flex justify-center z-30 px-3 md:px-4 pointer-events-none">
                  <div className="w-full max-w-3xl relative pointer-events-auto">
                    <div className="mb-2 md:mb-3">
                      <SuggestedPrompts prompts={suggestions} onSelect={handleSendMessage} />
                    </div>

                    <ChatInput
                      onSend={handleSendMessage}
                      disabled={isLoading}
                      currentPersona={currentPersona}
                      onPersonaChange={setCurrentPersona}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
