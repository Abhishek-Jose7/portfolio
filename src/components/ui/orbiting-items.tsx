"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface OrbitSkillItem {
  id: string;
  icon: React.ReactNode;
  name: string;
  level: number;
  years: number;
  category: string;
}

interface OrbitingItemsProps {
  items: OrbitSkillItem[];
  outerItems?: OrbitSkillItem[];
  selectedId?: string | null;
  highlightedIds?: Set<string>;
  isPaused?: boolean;
  speed?: "slow" | "normal" | "fast";
  centerContent?: React.ReactNode;
  onItemSelect?: (item: OrbitSkillItem) => void;
  onItemHover?: (item: OrbitSkillItem | null) => void;
}

const calculateItemStyle = ({
  index,
  radius,
  totalItems,
}: {
  radius: number;
  index: number;
  totalItems: number;
}) => {
  const angle = (index / totalItems) * 360;
  const radians = (angle * Math.PI) / 180;
  const x = radius * Math.cos(radians);
  const y = radius * Math.sin(radians);
  return {
    left: `${50 + x}%`,
    top: `${50 + y}%`,
  };
};

export default function OrbitingItems({
  items,
  outerItems,
  selectedId,
  highlightedIds,
  isPaused = false,
  speed = "normal",
  centerContent,
  onItemSelect,
  onItemHover,
}: OrbitingItemsProps) {
  const [hoveredRing, setHoveredRing] = useState<"inner" | "outer" | null>(null);

  const innerDuration = speed === "slow" ? "65s" : speed === "fast" ? "20s" : "40s";
  const outerDuration = speed === "slow" ? "80s" : speed === "fast" ? "26s" : "52s";

  const renderPlanet = (
    item: OrbitSkillItem,
    index: number,
    totalItems: number,
    radius: number,
    ring: "inner" | "outer",
    duration: string
  ) => {
    const isSelected = selectedId === item.id;
    const isDimmed = highlightedIds && highlightedIds.size > 0 && !highlightedIds.has(item.id);
    const ringPaused = isPaused || hoveredRing === ring;

    return (
      <div
        key={item.id}
        className="absolute pointer-events-auto"
        style={{
          ...calculateItemStyle({ index, radius, totalItems }),
          transform: "translate(-50%, -50%)",
        }}
      >
        <button
          type="button"
          onClick={() => onItemSelect?.(item)}
          onMouseEnter={() => {
            setHoveredRing(ring);
            onItemHover?.(item);
          }}
          onMouseLeave={() => {
            setHoveredRing(null);
            onItemHover?.(null);
          }}
          style={{
            animation: `${ring === "inner" ? "spin" : "spin"} ${duration} linear infinite ${
              ring === "inner" ? "reverse" : "normal"
            }`,
            animationPlayState: ringPaused ? "paused" : "running",
          }}
          title={`${item.name} — ${item.level}%`}
          aria-label={`${item.name} (${item.level}%)`}
          className={cn(
            "flex h-9 w-9 sm:h-11 sm:w-11 md:h-12 md:w-12 items-center justify-center rounded-full backdrop-blur-xl border transition-all duration-300 cursor-pointer relative group",
            isSelected
              ? "bg-violet-500/30 border-violet-300 scale-125 shadow-[0_0_24px_rgba(139,92,246,0.75)] z-20"
              : "bg-zinc-950/85 border-white/15 hover:scale-115 hover:border-violet-400/60 hover:bg-zinc-900",
            isDimmed && "opacity-25 scale-90"
          )}
        >
          {item.icon}
          <span className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/90 border border-white/15 px-2 py-0.5 text-[10px] font-mono-tech text-white opacity-0 group-hover:opacity-100 transition-opacity">
            {item.name}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div className="flex items-center justify-center w-full py-4">
      <div className="relative w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] md:w-[460px] md:h-[460px] my-2">
        {/* Ambient Reactor Glow */}
        <div className="absolute inset-[18%] rounded-full bg-violet-600/15 blur-3xl pointer-events-none" />

        {/* Inner orbit ring */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[62%] h-[62%] rounded-full border border-dashed border-violet-400/25" />
        </div>

        {/* Outer orbit ring */}
        {outerItems && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-[92%] h-[92%] rounded-full border border-white/15" />
          </div>
        )}

        {/* Inner rotating container */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            animation: `spin ${innerDuration} linear infinite`,
            animationPlayState: isPaused || hoveredRing === "inner" ? "paused" : "running",
          }}
        >
          {items.map((item, idx) =>
            renderPlanet(item, idx, items.length, 31, "inner", innerDuration)
          )}
        </div>

        {/* Outer rotating container */}
        {outerItems && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              animation: `spin ${outerDuration} linear infinite reverse`,
              animationPlayState: isPaused || hoveredRing === "outer" ? "paused" : "running",
            }}
          >
            {outerItems.map((item, idx) =>
              renderPlanet(item, idx, outerItems.length, 44, "outer", outerDuration)
            )}
          </div>
        )}

        {/* Live Central Reactor Core */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto relative z-10 w-[122px] h-[122px] sm:w-[164px] sm:h-[164px] rounded-full border border-white/15 bg-zinc-950/90 backdrop-blur-2xl shadow-[0_0_50px_rgba(139,92,246,0.25)] flex items-center justify-center p-2.5 sm:p-3 text-center">
            {centerContent}
          </div>
        </div>
      </div>
    </div>
  );
}
