"use client"

import React from "react"
import { motion, type HTMLMotionProps } from "framer-motion"
import { cn } from "@/lib/utils"

interface Button3DProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children: React.ReactNode
  onClick?: () => void
  className?: string
  variant?: "primary" | "secondary" | "outline"
}

export function Button3D({
  children,
  onClick,
  className,
  variant = "primary",
  type = "button",
  disabled,
  ...props
}: Button3DProps) {
  const variants = {
    primary: {
      front: "bg-gradient-to-b from-violet-500 to-indigo-600 text-white",
      edge: "bg-indigo-900",
      shadow: "bg-violet-600/40",
    },
    secondary: {
      front: "bg-gradient-to-b from-cyan-500 to-blue-600 text-white",
      edge: "bg-blue-900",
      shadow: "bg-cyan-600/40",
    },
    outline: {
      front: "bg-zinc-800 text-white border border-zinc-600",
      edge: "bg-zinc-950",
      shadow: "bg-black/40",
    },
  }

  const currentVariant = variants[variant]

  return (
    <div className={cn("relative group", disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer", className)}>
      <motion.button
        type={type}
        disabled={disabled}
        whileHover={disabled ? undefined : { y: -3 }}
        whileTap={disabled ? undefined : { y: 2 }}
        transition={{ type: "spring", stiffness: 450, damping: 18 }}
        onClick={onClick}
        className="relative z-10 block w-full disabled:cursor-not-allowed"
        {...props}
      >
        {/* Button Front */}
        <span
          className={cn(
            "flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-base tracking-wide relative z-10 border-t border-white/25 transition-colors",
            currentVariant.front
          )}
        >
          {children}
        </span>

        {/* 3D Edge/Depth */}
        <span
          className={cn(
            "absolute inset-0 rounded-xl translate-y-[5px] z-0 transition-transform duration-150 ease-out group-hover:translate-y-[8px] group-active:translate-y-[2px]",
            currentVariant.edge
          )}
        />
      </motion.button>

      {/* Shadow */}
      <div
        className={cn(
          "absolute inset-0 rounded-xl translate-y-[10px] blur-md transition-all duration-300 group-hover:translate-y-[14px] group-hover:blur-lg opacity-60 z-0 pointer-events-none",
          currentVariant.shadow
        )}
      />
    </div>
  )
}
