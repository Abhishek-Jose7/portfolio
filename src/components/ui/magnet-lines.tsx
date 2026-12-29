"use client";
import React, { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface MagnetLinesProps {
  rows?: number;
  columns?: number;
  containerClassName?: string;
  lineClassName?: string;
  lineStyle?: React.CSSProperties;
}

export const MagnetLines = ({
  rows = 8,
  columns = 14,
  containerClassName,
  lineClassName,
  lineStyle,
}: MagnetLinesProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const items = Array.from(container.querySelectorAll<HTMLElement>(".magnet-line"));

    const updateAngles = (clientX: number, clientY: number) => {
      items.forEach((item) => {
        const rect = item.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        const closeness = Math.max(0, 1 - dist / 260);

        item.style.transform = `rotate(${angle}deg) scaleX(${1 + closeness * 0.65})`;
        item.style.opacity = `${0.12 + closeness * 0.65}`;
        item.style.backgroundColor =
          closeness > 0.45
            ? "#ff4d2e"
            : closeness > 0.2
              ? "#c8ff00"
              : "rgba(255, 255, 255, 0.22)";
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      updateAngles(e.clientX, e.clientY);
    };

    const handlePointerLeave = () => {
      items.forEach((item) => {
        item.style.transform = "rotate(-18deg) scaleX(1)";
        item.style.opacity = "0.14";
        item.style.backgroundColor = "rgba(255, 255, 255, 0.22)";
      });
    };

    window.addEventListener("pointermove", handlePointerMove);
    document.addEventListener("mouseleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, [rows, columns]);

  const totalItems = rows * columns;

  return (
    <div
      ref={containerRef}
      className={cn("grid gap-3 w-full h-full", containerClassName)}
      style={{
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
      }}
    >
      {Array.from({ length: totalItems }).map((_, i) => (
        <div key={i} className="flex items-center justify-center w-full h-full">
          <div
            className={cn(
              "magnet-line w-6 h-[1.5px] bg-white/20 transition-transform duration-100 ease-out will-change-transform",
              lineClassName
            )}
            style={{ transform: "rotate(-18deg)", opacity: 0.14, ...lineStyle }}
          />
        </div>
      ))}
    </div>
  );
};
