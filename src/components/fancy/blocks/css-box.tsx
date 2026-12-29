"use client";

import React, { forwardRef, useImperativeHandle, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useAnimationFrame,
} from "framer-motion";

export interface CSSBoxProps {
  width?: number;
  height?: number;
  depth?: number;
  perspective?: number;
  stiffness?: number;
  damping?: number;
  faces: {
    front?: React.ReactNode;
    back?: React.ReactNode;
    right?: React.ReactNode;
    left?: React.ReactNode;
    top?: React.ReactNode;
    bottom?: React.ReactNode;
  };
  className?: string;
  draggable?: boolean;
  autoSpin?: boolean;
}

export interface CSSBoxRef {
  rotateTo: (x: number, y: number) => void;
}

const CSSBox = forwardRef<CSSBoxRef, CSSBoxProps>(
  (
    {
      width = 200,
      height = 200,
      depth = 200,
      perspective = 700,
      stiffness = 110,
      damping = 26,
      faces,
      className,
      draggable = true,
      autoSpin = true,
    },
    ref
  ) => {
    const [isDragging, setIsDragging] = useState(false);
    const rotateX = useMotionValue(-18);
    const rotateY = useMotionValue(24);
    const prevPointer = useRef({ x: 0, y: 0 });
    const targetSnap = useRef<{ x: number; y: number } | null>(null);

    useImperativeHandle(ref, () => ({
      rotateTo: (x: number, y: number) => {
        targetSnap.current = { x, y };
        rotateX.set(x);
        rotateY.set(y);
      },
    }));

    const handlePointerDown = (e: React.PointerEvent) => {
      if (!draggable) return;
      targetSnap.current = null;
      setIsDragging(true);
      prevPointer.current = { x: e.clientX, y: e.clientY };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
      if (!draggable || !isDragging) return;
      const deltaX = e.clientX - prevPointer.current.x;
      const deltaY = e.clientY - prevPointer.current.y;
      prevPointer.current = { x: e.clientX, y: e.clientY };

      const sensitivity = 0.75;
      rotateY.set(rotateY.get() + deltaX * sensitivity);
      rotateX.set(rotateX.get() - deltaY * sensitivity);
    };

    const handlePointerUp = (e: React.PointerEvent) => {
      if (!draggable) return;
      setIsDragging(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore if pointer capture already released
      }
    };

    useAnimationFrame(() => {
      if (!draggable || isDragging || !autoSpin) return;
      rotateY.set(rotateY.get() + 0.35);
      const targetX = -18;
      const currentX = rotateX.get();
      rotateX.set(currentX + (targetX - currentX) * 0.04);
    });

    const smoothRotateX = useSpring(rotateX, { stiffness, damping });
    const smoothRotateY = useSpring(rotateY, { stiffness, damping });

    const halfDepth = depth / 2;
    const halfWidth = width / 2;
    const halfHeight = height / 2;

    const faceStyle: React.CSSProperties = {
      position: "absolute",
      backfaceVisibility: "visible",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    };

    return (
      <div
        style={{
          perspective: `${perspective}px`,
          width,
          height,
          touchAction: draggable ? "none" : "auto",
        }}
        className={`relative select-none ${className || ""} ${
          draggable ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <motion.div
          style={{
            width: "100%",
            height: "100%",
            position: "relative",
            transformStyle: "preserve-3d",
            rotateX: smoothRotateX,
            rotateY: smoothRotateY,
          }}
        >
          <div
            style={{
              ...faceStyle,
              width,
              height,
              transform: `translateZ(${halfDepth}px)`,
            }}
          >
            {faces.front}
          </div>

          <div
            style={{
              ...faceStyle,
              width,
              height,
              transform: `rotateY(180deg) translateZ(${halfDepth}px)`,
            }}
          >
            {faces.back}
          </div>

          <div
            style={{
              ...faceStyle,
              width: depth,
              height,
              left: width / 2 - depth / 2,
              transform: `rotateY(90deg) translateZ(${halfWidth}px)`,
            }}
          >
            {faces.right}
          </div>

          <div
            style={{
              ...faceStyle,
              width: depth,
              height,
              left: width / 2 - depth / 2,
              transform: `rotateY(-90deg) translateZ(${halfWidth}px)`,
            }}
          >
            {faces.left}
          </div>

          <div
            style={{
              ...faceStyle,
              width,
              height: depth,
              top: height / 2 - depth / 2,
              transform: `rotateX(90deg) translateZ(${halfHeight}px)`,
            }}
          >
            {faces.top}
          </div>

          <div
            style={{
              ...faceStyle,
              width,
              height: depth,
              top: height / 2 - depth / 2,
              transform: `rotateX(-90deg) translateZ(${halfHeight}px)`,
            }}
          >
            {faces.bottom}
          </div>
        </motion.div>
      </div>
    );
  }
);

CSSBox.displayName = "CSSBox";

export default CSSBox;
