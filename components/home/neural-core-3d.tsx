"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useTheme } from "next-themes";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react";
import * as THREE from "three";
import type { GlobeArticleNode } from "@/types";

interface NeuralSphereProps {
  reducedMotion: boolean;
  compact?: boolean;
  isDark?: boolean;
  articles: GlobeArticleNode[];
  selectedIdx: number | null;
  hoveredBeacon: number | null;
  onHoverBeacon: (idx: number | null) => void;
  onSelectBeacon: (idx: number) => void;
  dragRotation: React.MutableRefObject<{ x: number; y: number }>;
}

const UP_VEC = new THREE.Vector3(0, 1, 0);
const Z_VEC = new THREE.Vector3(0, 0, 1);

function NeuralSphere({
  reducedMotion,
  compact,
  isDark = true,
  articles,
  selectedIdx,
  hoveredBeacon,
  onHoverBeacon,
  onSelectBeacon,
  dragRotation,
}: NeuralSphereProps) {
  const groupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const haloRefs = useRef<(THREE.Mesh | null)[]>([]);
  const pointerTarget = useRef({ x: 0, y: 0 });
  const autoYaw = useRef(0);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const nodeCount = compact ? 95 : 150;
  const orbitCount = compact ? 110 : 180;

  const { nodePositions, linePositions, orbitPositions, pins } = useMemo(() => {
    const nodes: THREE.Vector3[] = [];
    const phi = Math.PI * (3 - Math.sqrt(5));
    const radius = 1.68;

    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = phi * i;
      const jitter = 0.94 + ((i * 37) % 13) * 0.01;
      nodes.push(
        new THREE.Vector3(
          Math.cos(theta) * rAtY * radius * jitter,
          y * radius * jitter,
          Math.sin(theta) * rAtY * radius * jitter
        )
      );
    }

    const nPos = new Float32Array(nodeCount * 3);
    nodes.forEach((v, idx) => {
      nPos[idx * 3] = v.x;
      nPos[idx * 3 + 1] = v.y;
      nPos[idx * 3 + 2] = v.z;
    });

    const segments: number[] = [];
    const threshold = compact ? 0.78 : 0.68;
    for (let i = 0; i < nodes.length; i++) {
      let connections = 0;
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[i].distanceTo(nodes[j]) < threshold && connections < 4) {
          segments.push(
            nodes[i].x,
            nodes[i].y,
            nodes[i].z,
            nodes[j].x,
            nodes[j].y,
            nodes[j].z
          );
          connections++;
        }
      }
    }

    const oPos = new Float32Array(orbitCount * 3);
    for (let i = 0; i < orbitCount; i++) {
      const a = (i / orbitCount) * Math.PI * 2;
      const tilt = ((i % 7) - 3) * 0.22;
      const dist = 2.05 + ((i * 19) % 11) * 0.06;
      oPos[i * 3] = Math.cos(a) * dist;
      oPos[i * 3 + 1] = Math.sin(a * 2) * 0.55 + tilt;
      oPos[i * 3 + 2] = Math.sin(a) * dist;
    }

    // Evenly distributed Fibonacci points across hemispheres so pointy dots stay visible around the globe
    const candidateIndices = compact
      ? [12, 26, 42, 58, 72, 84]
      : [16, 38, 60, 86, 110, 132];
    const count = Math.min(Math.max(articles.length, 4), candidateIndices.length);
    const pinData = candidateIndices.slice(0, count).map((nodeIdx) => {
      const base = nodes[Math.min(nodeIdx, nodes.length - 1)];
      const dir = base.clone().normalize();
      const stemQuat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, dir);
      const ringQuat = new THREE.Quaternion().setFromUnitVectors(Z_VEC, dir);
      return { base, dir, stemQuat, ringQuat };
    });

    return {
      nodePositions: nPos,
      linePositions: new Float32Array(segments),
      orbitPositions: oPos,
      pins: pinData,
    };
  }, [nodeCount, orbitCount, compact, articles.length]);

  useFrame((state, delta) => {
    if (!groupRef.current || !tabVisible) return;

    const pauseAuto = hoveredBeacon !== null || selectedIdx !== null;

    pointerTarget.current.x = THREE.MathUtils.lerp(
      pointerTarget.current.x,
      pauseAuto ? 0 : state.pointer.y * 0.18,
      0.05
    );
    pointerTarget.current.y = THREE.MathUtils.lerp(
      pointerTarget.current.y,
      pauseAuto ? 0 : state.pointer.x * 0.22,
      0.05
    );

    if (!reducedMotion && !pauseAuto) {
      autoYaw.current += delta * 0.16;
    }

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      autoYaw.current + dragRotation.current.y,
      0.12
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      pointerTarget.current.x + dragRotation.current.x,
      0.08
    );
    groupRef.current.rotation.z = THREE.MathUtils.lerp(
      groupRef.current.rotation.z,
      -pointerTarget.current.y * 0.3,
      0.08
    );

    if (!reducedMotion && particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.08;
      particlesRef.current.rotation.x =
        Math.sin(state.clock.elapsedTime * 0.35) * 0.12;
    }

    // Gentle pulse on pointy pin halos
    if (!reducedMotion) {
      const t = state.clock.elapsedTime;
      haloRefs.current.forEach((mesh, i) => {
        if (!mesh) return;
        const active = selectedIdx === i || hoveredBeacon === i;
        const pulse = active ? 1.35 + Math.sin(t * 4.5 + i) * 0.2 : 1 + Math.sin(t * 2.4 + i) * 0.14;
        mesh.scale.set(pulse, pulse, pulse);
      });
    }
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.52 : 0.74} />
      <pointLight
        position={[3.5, 3.5, 4]}
        intensity={1.9}
        color={isDark ? "#38BDF8" : "#0284C7"}
      />
      <pointLight position={[-4, -2, -3]} intensity={0.95} color="#6366F1" />
      <pointLight position={[0, 4, -4]} intensity={0.65} color="#818CF8" />

      <group ref={groupRef}>
        {/* Translucent Neural Core */}
        <mesh>
          <sphereGeometry args={[1.05, 32, 32]} />
          <meshStandardMaterial
            color={isDark ? "#111D30" : "#E0F2FE"}
            emissive={isDark ? "#38BDF8" : "#0284C7"}
            emissiveIntensity={isDark ? 0.14 : 0.22}
            transparent
            opacity={isDark ? 0.46 : 0.55}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>

        {/* Wireframe Geodesic Cage */}
        <mesh>
          <icosahedronGeometry args={[1.38, 1]} />
          <meshBasicMaterial
            color="#6366F1"
            wireframe
            transparent
            opacity={isDark ? 0.2 : 0.28}
          />
        </mesh>

        {/* Glowing Interconnected Connections */}
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[linePositions, 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial
            color={isDark ? "#38BDF8" : "#0284C7"}
            transparent
            opacity={isDark ? 0.36 : 0.44}
          />
        </lineSegments>

        {/* Spherical Neural Nodes */}
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[nodePositions, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            size={0.052}
            color={isDark ? "#F8FAFC" : "#101B2D"}
            transparent
            opacity={isDark ? 0.92 : 0.85}
            sizeAttenuation
          />
        </points>

        {/* Clickable Pointy Pin Dots linked to Latest Articles */}
        {pins.map((pin, idx) => {
          const hovered = hoveredBeacon === idx;
          const selected = selectedIdx === idx;
          const active = hovered || selected;
          const stemLen = active ? 0.52 : 0.38;
          const baseRadius = pin.base.length();
          const stemCenter = pin.dir
            .clone()
            .multiplyScalar(baseRadius + stemLen * 0.5);
          const tipPos = pin.dir
            .clone()
            .multiplyScalar(baseRadius + stemLen);
          const pinColor = selected
            ? "#34D399"
            : hovered
              ? "#67E8F9"
              : isDark
                ? "#38BDF8"
                : "#0284C7";

          return (
            <group key={idx}>
              {/* Tapered needle/spike protruding from sphere */}
              <mesh
                position={[stemCenter.x, stemCenter.y, stemCenter.z]}
                quaternion={pin.stemQuat}
              >
                <cylinderGeometry args={[0.01, 0.028, stemLen, 10]} />
                <meshStandardMaterial
                  color={pinColor}
                  emissive={pinColor}
                  emissiveIntensity={active ? 1.8 : 0.85}
                />
              </mesh>

              {/* Glowing pinhead orb at tip */}
              <mesh position={[tipPos.x, tipPos.y, tipPos.z]}>
                <sphereGeometry args={[active ? 0.115 : 0.082, 18, 18]} />
                <meshStandardMaterial
                  color={pinColor}
                  emissive={pinColor}
                  emissiveIntensity={active ? 2.6 : 1.4}
                />
              </mesh>

              {/* Pulsing halo ring at pin tip */}
              <mesh
                ref={(el) => {
                  haloRefs.current[idx] = el;
                }}
                position={[tipPos.x, tipPos.y, tipPos.z]}
                quaternion={pin.ringQuat}
              >
                <ringGeometry args={[0.11, 0.15, 24]} />
                <meshBasicMaterial
                  color={pinColor}
                  side={THREE.DoubleSide}
                  transparent
                  opacity={active ? 0.85 : 0.45}
                />
              </mesh>

              {/* Generous invisible hit collider for effortless clicking/tapping */}
              <mesh
                position={[tipPos.x, tipPos.y, tipPos.z]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverBeacon(idx);
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  onHoverBeacon(null);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (e.delta > 6) return;
                  onSelectBeacon(idx);
                }}
              >
                <sphereGeometry args={[0.28, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          );
        })}

        {/* Orbiting Ambient Particles */}
        <points ref={particlesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[orbitPositions, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            size={0.036}
            color={isDark ? "#818CF8" : "#6366F1"}
            transparent
            opacity={isDark ? 0.62 : 0.72}
            sizeAttenuation
          />
        </points>
      </group>
    </>
  );
}

export function NeuralCore3D({
  reducedMotion = false,
  compact = false,
  articles = [],
  onSelectionChange,
}: {
  reducedMotion?: boolean;
  compact?: boolean;
  articles?: GlobeArticleNode[];
  onSelectionChange?: (hasSelection: boolean) => void;
}) {
  const [webglOk, setWebglOk] = useState(true);
  const [hoveredBeacon, setHoveredBeacon] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragRotation = useRef({ x: 0, y: 0 });
  const dragStart = useRef<{ x: number; y: number; rotX: number; rotY: number } | null>(
    null
  );

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) setWebglOk(false);
    } catch {
      setWebglOk(false);
    }
  }, []);

  useEffect(() => {
    onSelectionChange?.(selectedIdx !== null);
  }, [selectedIdx, onSelectionChange]);

  useEffect(() => {
    if (hoveredBeacon !== null) {
      document.body.style.cursor = "pointer";
    } else if (isDragging) {
      document.body.style.cursor = "grabbing";
    } else {
      document.body.style.cursor = "";
    }
    return () => {
      document.body.style.cursor = "";
    };
  }, [hoveredBeacon, isDragging]);

  const handleSelectBeacon = useCallback(
    (idx: number) => {
      if (articles.length === 0) return;
      const mapped = idx % articles.length;
      setSelectedIdx((curr) => (curr === mapped ? null : mapped));
    },
    [articles.length]
  );

  const hoveredArticle =
    hoveredBeacon !== null && articles.length > 0
      ? articles[hoveredBeacon % articles.length]
      : null;

  const selectedArticle =
    selectedIdx !== null && articles.length > 0
      ? articles[selectedIdx % articles.length]
      : null;

  const stepArticle = (dir: -1 | 1) => {
    if (articles.length === 0) return;
    setSelectedIdx((curr) => {
      const base = curr === null ? 0 : curr;
      return (base + dir + articles.length) % articles.length;
    });
  };

  if (!webglOk) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-border bg-card/70 p-6 text-center">
        <div className="mx-auto mb-3 h-20 w-20 rounded-full border border-primary/50 bg-primary/10 shadow-[0_0_50px_rgba(56,189,248,0.22)]" />
        <p className="font-mono text-xs uppercase tracking-widest text-primary">
          Latest Engineering Nodes
        </p>
        {articles.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {articles.slice(0, 4).map((article) => (
              <Link
                key={article.href}
                href={article.href}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {article.title}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full select-none"
      onPointerDown={(e) => {
        dragStart.current = {
          x: e.clientX,
          y: e.clientY,
          rotX: dragRotation.current.x,
          rotY: dragRotation.current.y,
        };
        setIsDragging(true);
      }}
      onPointerMove={(e) => {
        if (!dragStart.current) return;
        const dx = e.clientX - dragStart.current.x;
        const dy = e.clientY - dragStart.current.y;
        dragRotation.current.y = dragStart.current.rotY + dx * 0.008;
        dragRotation.current.x = THREE.MathUtils.clamp(
          dragStart.current.rotX + dy * 0.006,
          -0.8,
          0.8
        );
      }}
      onPointerUp={() => {
        dragStart.current = null;
        setIsDragging(false);
      }}
      onPointerLeave={() => {
        dragStart.current = null;
        setIsDragging(false);
      }}
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 5.35], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        aria-label="Interactive 3D AI Neural Core visualization with clickable article pins"
        className="h-full w-full cursor-grab active:cursor-grabbing"
      >
        <NeuralSphere
          reducedMotion={reducedMotion}
          compact={compact}
          isDark={isDark}
          articles={articles}
          selectedIdx={selectedIdx}
          hoveredBeacon={hoveredBeacon}
          onHoverBeacon={setHoveredBeacon}
          onSelectBeacon={handleSelectBeacon}
          dragRotation={dragRotation}
        />
      </Canvas>

      {/* Hover preview pill before clicking */}
      {hoveredArticle && !selectedArticle && (
        <div className="pointer-events-none absolute top-2 left-1/2 z-20 flex max-w-[300px] -translate-x-1/2 items-center gap-2 rounded-full border border-primary/40 bg-card/95 px-3 py-1.5 text-xs shadow-md backdrop-blur-md dark:bg-[#111D30]/95">
          <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
          <span className="truncate font-medium text-foreground">
            {hoveredArticle.title}
          </span>
        </div>
      )}

      {/* Prompt pill when no pin is selected */}
      {articles.length > 0 && !selectedArticle && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedIdx(0);
          }}
          className="absolute bottom-2 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-border/90 bg-card/90 px-3.5 py-1.5 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-md transition-colors hover:border-primary/50 hover:text-foreground dark:border-white/15 dark:bg-[#17243A]/90"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          Click any glowing pin to preview latest articles
        </button>
      )}

      {/* Selected Pin Article Preview Popover */}
      {selectedArticle && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          className="absolute inset-x-2 bottom-2 z-30 mx-auto max-w-[350px] rounded-2xl border border-primary/40 bg-card/95 p-4 shadow-[0_18px_48px_rgba(2,132,199,0.22)] backdrop-blur-xl dark:border-primary/35 dark:bg-[#111D30]/95 dark:shadow-[0_18px_48px_rgba(0,0,0,0.55)] sm:inset-x-auto sm:left-1/2 sm:w-[350px] sm:-translate-x-1/2"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-3 w-3" />
              {selectedArticle.category}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-muted-foreground">
                {selectedArticle.readingTime}
              </span>
              <button
                type="button"
                aria-label="Close article preview"
                onClick={() => setSelectedIdx(null)}
                className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <Link
            href={selectedArticle.href}
            className="group block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
              {selectedArticle.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {selectedArticle.excerpt}
            </p>
          </Link>

          <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5">
            <Link
              href={selectedArticle.href}
              className="group inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-[var(--primary-hover)]"
            >
              Open article
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous pinned article"
                onClick={() => stepArticle(-1)}
                className="rounded-md border border-border p-1 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[34px] text-center font-mono text-[10px] text-muted-foreground">
                {(selectedIdx ?? 0) + 1}/{articles.length}
              </span>
              <button
                type="button"
                aria-label="Next pinned article"
                onClick={() => stepArticle(1)}
                className="rounded-md border border-border p-1 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
