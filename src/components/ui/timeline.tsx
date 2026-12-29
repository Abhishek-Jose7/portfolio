"use client";

import { useScroll, useTransform, motion } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";

interface TimelineEntry {
  id: string;
  title: string;
  subtitle?: string;
  content: React.ReactNode;
}

export const Timeline = ({
  data,
  scrollContainerRef,
}: {
  data: TimelineEntry[];
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const updateHeight = () => {
      if (ref.current) {
        setHeight(ref.current.scrollHeight);
      }
    };
    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [data]);

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: containerRef,
    offset: ["start 65%", "end end"],
  });

  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, Math.max(height, 100)]);
  const opacityTransform = useTransform(scrollYProgress, [0, 0.08], [0.25, 1]);

  return (
    <div className="w-full font-sans" ref={containerRef}>
      <div ref={ref} className="relative mx-auto pb-16">
        {data.map((item, index) => (
          <div
            key={item.id}
            id={`timeline-item-${item.id}`}
            className="flex justify-start pt-8 md:pt-14 md:gap-8"
          >
            <div className="sticky flex flex-col md:flex-row z-20 items-start top-10 self-start max-w-[140px] md:max-w-[200px] md:w-full">
              <div className="h-9 absolute left-2 md:left-3 w-9 rounded-full bg-zinc-950 border border-violet-500/40 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.3)]">
                <div className="h-3 w-3 rounded-full bg-gradient-to-br from-violet-400 to-cyan-400" />
              </div>
              <div className="hidden md:block pl-16">
                <h3 className="text-3xl lg:text-4xl font-bold font-display text-white/90 tracking-tight">
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className="text-[11px] font-mono-tech uppercase tracking-wider text-violet-300/80 mt-1">
                    {item.subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="relative pl-14 md:pl-2 w-full">
              <div className="md:hidden mb-4">
                <h3 className="text-2xl font-bold font-display text-white">{item.title}</h3>
                {item.subtitle && (
                  <p className="text-[11px] font-mono-tech uppercase tracking-wider text-violet-300/80">
                    {item.subtitle}
                  </p>
                )}
              </div>
              {item.content}
            </div>
          </div>
        ))}

        {/* Vertical Scroll Beam */}
        <div
          style={{ height: `${height}px` }}
          className="absolute left-6 md:left-7 top-0 overflow-hidden w-[2px] bg-gradient-to-b from-transparent via-white/15 to-transparent"
        >
          <motion.div
            style={{
              height: heightTransform,
              opacity: opacityTransform,
            }}
            className="absolute inset-x-0 top-0 w-[2px] bg-gradient-to-b from-violet-500 via-cyan-400 to-violet-500 rounded-full z-10 shadow-[0_0_12px_rgba(139,92,246,0.8)]"
          />
        </div>
      </div>
    </div>
  );
};
