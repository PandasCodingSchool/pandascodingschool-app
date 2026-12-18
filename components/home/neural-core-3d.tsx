"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface NeuralCoreProps {
  reducedMotion: boolean;
  compact?: boolean;
}

function NeuralSphere({ reducedMotion, compact }: NeuralCoreProps) {
  const groupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const pointerTarget = useRef({ x: 0, y: 0 });
  const [hoveredBeacon, setHoveredBeacon] = useState<number | null>(null);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const nodeCount = compact ? 95 : 150;
  const orbitCount = compact ? 110 : 180;

  const { nodePositions, linePositions, orbitPositions, beacons } = useMemo(() => {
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

    const beaconIdx = [12, 38, 64, 88].filter((i) => i < nodes.length);
    const beaconVecs = beaconIdx.map((i) => nodes[i]);

    return {
      nodePositions: nPos,
      linePositions: new Float32Array(segments),
      orbitPositions: oPos,
      beacons: beaconVecs,
    };
  }, [nodeCount, orbitCount, compact]);

  useFrame((state, delta) => {
    if (!groupRef.current || !tabVisible) return;

    pointerTarget.current.x = THREE.MathUtils.lerp(
      pointerTarget.current.x,
      state.pointer.y * 0.22,
      0.05
    );
    pointerTarget.current.y = THREE.MathUtils.lerp(
      pointerTarget.current.y,
      state.pointer.x * 0.28,
      0.05
    );

    if (!reducedMotion) {
      groupRef.current.rotation.y += delta * 0.16;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        pointerTarget.current.x,
        0.08
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        -pointerTarget.current.y * 0.35,
        0.08
      );

      if (particlesRef.current) {
        particlesRef.current.rotation.y -= delta * 0.09;
        particlesRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.12;
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight position={[3.5, 3.5, 4]} intensity={1.8} color="#B8FF45" />
      <pointLight position={[-4, -2, -3]} intensity={0.7} color="#6EE7B7" />

      <group ref={groupRef}>
        {/* Translucent Neural Core */}
        <mesh>
          <sphereGeometry args={[1.05, 32, 32]} />
          <meshStandardMaterial
            color="#171717"
            emissive="#B8FF45"
            emissiveIntensity={0.12}
            transparent
            opacity={0.42}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>

        {/* Wireframe Geodesic Cage */}
        <mesh>
          <icosahedronGeometry args={[1.38, 1]} />
          <meshBasicMaterial
            color="#B8FF45"
            wireframe
            transparent
            opacity={0.14}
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
          <lineBasicMaterial color="#B8FF45" transparent opacity={0.34} />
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
            color="#F5F5F0"
            transparent
            opacity={0.9}
            sizeAttenuation
          />
        </points>

        {/* Interactive Highlight Beacon Nodes */}
        {beacons.map((pos, idx) => {
          const active = hoveredBeacon === idx;
          return (
            <mesh
              key={idx}
              position={[pos.x, pos.y, pos.z]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredBeacon(idx);
              }}
              onPointerOut={() => setHoveredBeacon(null)}
            >
              <sphereGeometry args={[active ? 0.11 : 0.072, 16, 16]} />
              <meshStandardMaterial
                color="#B8FF45"
                emissive="#B8FF45"
                emissiveIntensity={active ? 2.4 : 1.1}
              />
            </mesh>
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
            color="#B8FF45"
            transparent
            opacity={0.58}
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
}: {
  reducedMotion?: boolean;
  compact?: boolean;
}) {
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) setWebglOk(false);
    } catch {
      setWebglOk(false);
    }
  }, []);

  if (!webglOk) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-3xl border border-border bg-card/70 p-8 text-center">
        <div>
          <div className="mx-auto mb-4 h-24 w-24 rounded-full border border-primary/50 bg-primary/10 shadow-[0_0_50px_rgba(184,255,69,0.22)]" />
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            AI Neural Core
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Interactive 3D view requires WebGL support.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5.2], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-label="Interactive 3D AI Neural Core visualization"
      className="h-full w-full"
    >
      <NeuralSphere reducedMotion={reducedMotion} compact={compact} />
    </Canvas>
  );
}
