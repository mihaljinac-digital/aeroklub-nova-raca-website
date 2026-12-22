import type { ComponentProps, RefObject } from "react";
import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { Scene } from "./Scene";

export default function Stage({ root, paused, ...scene }: ComponentProps<typeof Scene> & { root: RefObject<HTMLElement>; paused: boolean }) {
  const [dpr, setDpr] = useState(1.5);
  return (
    <Canvas frameloop={paused ? "never" : "always"} dpr={dpr} shadows="soft" eventSource={root} eventPrefix="client" camera={{ fov: 32, near: 0.05, far: 900, position: [-7.6, 1.35, 9.8] }}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
      <PerformanceMonitor onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))} onDecline={() => setDpr(1)} flipflops={2} onFallback={() => setDpr(1)} />
      <Suspense fallback={null}><Scene {...scene} /></Suspense>
    </Canvas>
  );
}
