"use client";

import { Canvas } from "@react-three/fiber";
import { Float, Text } from "@react-three/drei";
import { useTheme } from "@/components/ThemeProvider";
import { useMemo } from "react";

const technologies = [
    "React", "Next.js", "TypeScript", "Node.js",
    "Python", "AI/ML", "Three.js", "Tailwind"
];

function FloatingWord({ word, position, color }: { word: string; position: [number, number, number]; color: string }) {
    return (
        <Float floatIntensity={2} rotationIntensity={1} speed={1.5}>
            <Text
                position={position}
                fontSize={0.5}
                color={color}
                anchorX="center"
                anchorY="middle"
            >
                {word}
            </Text>
        </Float>
    );
}

function Scene() {
    const { theme } = useTheme();
    const isDark = theme === "dark";
    const color = isDark ? "#ffffff" : "#000000";
    const accent = "#3b82f6";

    const words = useMemo(() => {
        return technologies.map((tech, i) => {
            const angle = (i / technologies.length) * Math.PI * 2;
            const radius = 2.6 + (i % 2) * 0.8;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle * 1.3) * 1.8;
            const z = ((i % 3) - 1) * 1.2;
            return {
                text: tech,
                position: [x, y, z] as [number, number, number],
                color: i % 2 === 0 ? color : accent
            };
        });
    }, [color]);

    return (
        <>
            <ambientLight intensity={0.8} />
            <pointLight position={[10, 10, 10]} intensity={1.2} />
            {words.map((word, i) => (
                <FloatingWord key={i} word={word.text} position={word.position} color={word.color} />
            ))}
        </>
    );
}

export function TechFloatingIcons() {
    return (
        <div className="w-full h-full absolute inset-0">
            <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
                <Scene />
            </Canvas>
        </div>
    );
}
