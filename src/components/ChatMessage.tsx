"use client"

import { useState, useEffect, useMemo } from "react"
import { motion } from "framer-motion"
import { Sparkles, ChevronDown, Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ChatMessageProps {
  role: "user" | "assistant"
  content: string
  isTyping?: boolean
  onPersonaChange?: (persona: "professional" | "casual" | "technical") => void
  onTypingProgress?: () => void
  onTypingComplete?: () => void
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g
  const parts = text.split(tokenRegex)

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-white/10 border border-white/10 text-violet-300 font-mono-tech text-[0.85em]"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-violet-400 hover:text-violet-300 underline underline-offset-4 transition-colors"
        >
          {linkMatch[1]}
        </a>
      )
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-neutral-200">
          {part.slice(1, -1)}
        </em>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

function FormattedMessage({ content }: { content: string }) {
  const lines = useMemo(() => content.split("\n"), [content])

  return (
    <div className="space-y-1.5 text-sm md:text-[15px] text-neutral-200 leading-relaxed max-w-3xl break-words">
      {lines.map((line, i) => {
        const trimmed = line.trim()
        if (!trimmed) {
          return <div key={i} className="h-1.5" />
        }
        if (trimmed === "---") {
          return <hr key={i} className="border-white/10 my-3" />
        }
        if (trimmed.startsWith("• ") || trimmed.startsWith("- ")) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-violet-400 mt-0.5 select-none">•</span>
              <span className="flex-1">{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          )
        }
        return <p key={i}>{renderInlineMarkdown(line)}</p>
      })}
    </div>
  )
}

function AssistantStream({
  content,
  isTyping,
  onPersonaChange,
  onTypingProgress,
  onTypingComplete,
}: {
  content: string
  isTyping: boolean
  onPersonaChange?: (persona: "professional" | "casual" | "technical") => void
  onTypingProgress?: () => void
  onTypingComplete?: () => void
}) {
  const [currentIndex, setCurrentIndex] = useState(isTyping ? 0 : content.length)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!isTyping || currentIndex >= content.length) return

    // Fast ASAP character reveal so answers stream in under ~160ms
    const step = Math.max(16, Math.ceil(content.length / 10))
    const delay = 10
    const timeout = setTimeout(() => {
      const nextIdx = Math.min(currentIndex + step, content.length)
      setCurrentIndex(nextIdx)
      onTypingProgress?.()
      if (nextIdx >= content.length) {
        onTypingComplete?.()
      }
    }, delay)

    return () => clearTimeout(timeout)
  }, [content, currentIndex, isTyping, onTypingProgress, onTypingComplete])

  const displayedContent = isTyping ? content.slice(0, currentIndex) : content
  const doneTyping = !isTyping || currentIndex >= content.length

  const handleCopy = () => {
    navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="flex-1 space-y-2 overflow-hidden">
      <div>
        <FormattedMessage content={displayedContent} />
        {!doneTyping && <span className="typing-cursor text-violet-400 ml-0.5" />}
      </div>

      {doneTyping && (
        <div className="pt-1 flex items-center gap-1.5">
          {onPersonaChange && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground rounded-full"
                >
                  Change Persona
                  <ChevronDown className="ml-1 h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52 bg-zinc-950/95 backdrop-blur-xl border-white/10">
                <DropdownMenuItem onClick={() => onPersonaChange("professional")}>
                  <div className="flex flex-col">
                    <span className="font-medium">💼 Professional</span>
                    <span className="text-xs text-muted-foreground">Formal and business-focused</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onPersonaChange("casual")}>
                  <div className="flex flex-col">
                    <span className="font-medium">😊 Casual</span>
                    <span className="text-xs text-muted-foreground">Friendly and conversational</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onPersonaChange("technical")}>
                  <div className="flex flex-col">
                    <span className="font-medium">🔧 Technical</span>
                    <span className="text-xs text-muted-foreground">Deep technical details</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground rounded-full opacity-70 group-hover:opacity-100 transition-opacity"
            title="Copy response"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          </Button>
        </div>
      )}
    </div>
  )
}

export function ChatMessage({
  role,
  content,
  isTyping = false,
  onPersonaChange,
  onTypingProgress,
  onTypingComplete,
}: ChatMessageProps) {
  if (role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex justify-end px-3 md:px-4 py-2 my-2"
      >
        <div className="bg-primary text-white px-4 py-2.5 rounded-2xl rounded-br-sm max-w-[85%] md:max-w-[70%] shadow-md shadow-primary/20">
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{content}</p>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex gap-2.5 md:gap-3.5 px-3 md:px-4 py-2.5 my-2 group"
    >
      <div className="flex-shrink-0 mt-0.5">
        <div className="flex h-7 w-7 md:h-8 md:w-8 items-center justify-center rounded-full bg-violet-500/15 border border-violet-500/30">
          <Sparkles className="h-3.5 w-3.5 md:h-4 md:w-4 text-violet-400" />
        </div>
      </div>
      <AssistantStream
        key={`${content}-${isTyping}`}
        content={content}
        isTyping={isTyping}
        onPersonaChange={onPersonaChange}
        onTypingProgress={onTypingProgress}
        onTypingComplete={onTypingComplete}
      />
    </motion.div>
  )
}
