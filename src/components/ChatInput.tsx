"use client"

import { useState, useRef } from "react"
import { Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
  centered?: boolean
  currentPersona?: "professional" | "casual" | "technical"
  onPersonaChange?: (persona: "professional" | "casual" | "technical") => void
}

export function ChatInput({
  onSend,
  disabled = false,
  centered = false,
  currentPersona = "casual",
  onPersonaChange,
}: ChatInputProps) {
  const [message, setMessage] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (message.trim() && !disabled) {
      onSend(message.trim())
      setMessage("")
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const personaLabels = {
    professional: "💼",
    casual: "😊",
    technical: "🔧",
  }

  const personaDisplayText = {
    professional: "Professional Abhishek",
    casual: "Casual Abhishek",
    technical: "Technical Abhishek",
  }

  return (
    <div className={`w-full ${centered ? "max-w-3xl mx-auto" : ""}`}>
      <form onSubmit={handleSubmit} className="relative group">
        <div className="relative rounded-[2rem] bg-gradient-to-br from-white/25 via-white/15 to-white/5 p-[1px] shadow-[0_4px_20px_0_rgba(0,0,0,0.35),inset_0_1px_0_0_rgba(255,255,255,0.4)] transition-all duration-300 hover:shadow-[0_8px_28px_0_rgba(139,92,246,0.25),inset_0_1px_0_0_rgba(255,255,255,0.5)]">
          <div
            onClick={(e) => {
              if (!(e.target as HTMLElement).closest("button")) {
                textareaRef.current?.focus()
              }
            }}
            className="relative rounded-[2rem] bg-zinc-950/75 backdrop-blur-3xl w-full h-full cursor-text"
          >
            <Textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask ${personaDisplayText[currentPersona]} anything... (try /tour or /stats)`}
              disabled={disabled}
              aria-label="Ask Abhishek AI a question"
              className="relative z-10 min-h-[58px] max-h-[180px] w-full resize-none rounded-[2rem] border-0 bg-transparent px-14 py-4 text-sm md:text-base focus:outline-none focus:ring-0 focus-visible:ring-0 placeholder:text-muted-foreground/60 cursor-text"
              rows={1}
            />

            {/* Persona Toggle Button */}
            {onPersonaChange && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="absolute bottom-2.5 left-3 z-20 h-9 w-9 rounded-full hover:bg-white/10 text-xl transition-transform hover:scale-110"
                    title={`Persona: ${currentPersona}`}
                    aria-label="Switch AI persona"
                  >
                    {personaLabels[currentPersona]}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56 p-2 bg-zinc-950/95 backdrop-blur-xl border-white/10">
                  <DropdownMenuItem onClick={() => onPersonaChange("professional")} className="rounded-lg focus:bg-white/10">
                    <div className="flex items-center gap-3 py-1">
                      <span className="text-xl">💼</span>
                      <div className="flex flex-col">
                        <span className="font-medium">Professional</span>
                        <span className="text-xs text-muted-foreground">Formal & Business</span>
                      </div>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onPersonaChange("casual")} className="rounded-lg focus:bg-white/10">
                    <div className="flex items-center gap-3 py-1">
                      <span className="text-xl">😊</span>
                      <div className="flex flex-col">
                        <span className="font-medium">Casual</span>
                        <span className="text-xs text-muted-foreground">Friendly & Relaxed</span>
                      </div>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onPersonaChange("technical")} className="rounded-lg focus:bg-white/10">
                    <div className="flex items-center gap-3 py-1">
                      <span className="text-xl">🔧</span>
                      <div className="flex flex-col">
                        <span className="font-medium">Technical</span>
                        <span className="text-xs text-muted-foreground">Deep Dive & Code</span>
                      </div>
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Send Button */}
            <div className="absolute bottom-2.5 right-3 z-20">
              <Button
                type="submit"
                size="icon"
                disabled={disabled || !message.trim()}
                aria-label="Send message"
                className="h-9 w-9 rounded-full bg-primary hover:bg-primary/90 transition-all duration-300 shadow-lg shadow-primary/20 hover:scale-105 disabled:opacity-40 disabled:hover:scale-100"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
