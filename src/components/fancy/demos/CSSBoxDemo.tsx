"use client";

import { useRef, useState } from "react";
import CSSBox, { CSSBoxRef } from "@/components/fancy/blocks/css-box";
import { Pause, Play } from "lucide-react";

const FACE_PRESETS = [
  { label: "01", x: -15, y: 0 },
  { label: "02", x: -15, y: -90 },
  { label: "03", x: -15, y: 180 },
  { label: "04", x: -15, y: 90 },
];

function ArchitecturalFace({
  code,
  lines,
  accent,
}: {
  code: string;
  lines: string[];
  accent: string;
}) {
  return (
    <div className="w-full h-full border border-white/25 bg-[#070709]/65 backdrop-blur-sm p-5 flex flex-col justify-between select-none">
      <div className="flex items-center justify-between text-[10px] font-mono-tech tracking-[0.2em] text-neutral-400">
        <span>{code}</span>
        <span className={`h-2 w-2 ${accent}`} />
      </div>
      <div className="my-auto space-y-0.5 text-center">
        {lines.map((line, i) => (
          <div
            key={i}
            className="font-display font-bold tracking-tight text-xl md:text-2xl leading-none uppercase text-[#f4f1ea]"
          >
            {line}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between text-[9px] font-mono-tech text-neutral-500">
        <span>ABHISHEK // 26</span>
        <span>3D.AXIS</span>
      </div>
    </div>
  );
}

export default function CSSBoxDemo() {
  const boxRef = useRef<CSSBoxRef>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const handlePreset = (preset: { label: string; x: number; y: number }) => {
    setAutoSpin(false);
    setActivePreset(preset.label);
    boxRef.current?.rotateTo(preset.x, preset.y);
  };

  return (
    <div className="flex flex-col items-center justify-center gap-6">
      <div className="relative flex items-center justify-center">
        <CSSBox
          ref={boxRef}
          width={215}
          height={215}
          depth={215}
          perspective={780}
          stiffness={120}
          damping={24}
          autoSpin={autoSpin}
          draggable={true}
          faces={{
            front: (
              <ArchitecturalFace
                code="F // 01"
                lines={["YOU CAN", "JUST DO", "THINGS"]}
                accent="bg-[#ff4d2e]"
              />
            ),
            right: (
              <ArchitecturalFace
                code="R // 02"
                lines={["BUILD WHAT", "YOU WISH", "EXISTED"]}
                accent="bg-[#c8ff00]"
              />
            ),
            back: (
              <ArchitecturalFace
                code="B // 03"
                lines={["SHIP FAST", "LEARN", "IN PUBLIC"]}
                accent="bg-[#38bdf8]"
              />
            ),
            left: (
              <ArchitecturalFace
                code="L // 04"
                lines={["SIMPLICITY", "OVER", "CLUTTER"]}
                accent="bg-[#f4f1ea]"
              />
            ),
            top: (
              <ArchitecturalFace
                code="T // 05"
                lines={["CODE IS", "LIVING", "POETRY"]}
                accent="bg-[#ff4d2e]"
              />
            ),
            bottom: (
              <ArchitecturalFace
                code="D // 06"
                lines={["BANDRA", "MUMBAI", "19°N"]}
                accent="bg-[#c8ff00]"
              />
            ),
          }}
        />
      </div>

      {/* Minimal Architectural Face Bar */}
      <div className="flex items-center border border-white/15 bg-black/70 backdrop-blur-md">
        {FACE_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => handlePreset(preset)}
            className={`px-3 py-1.5 text-[10px] font-mono-tech tracking-widest border-r border-white/15 transition-colors cursor-pointer ${
              !autoSpin && activePreset === preset.label
                ? "bg-[#f4f1ea] text-black font-semibold"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setAutoSpin((p) => !p);
            setActivePreset(null);
          }}
          className="px-3 py-1.5 text-[10px] font-mono-tech uppercase tracking-widest text-neutral-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          {autoSpin ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {autoSpin ? "FREEZE" : "ORBIT"}
        </button>
      </div>
    </div>
  );
}
