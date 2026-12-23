"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float, Html } from "@react-three/drei";
import * as THREE from "three";
import { ISLAND_LESSONS, type IslandLesson } from "./lesson-data";

interface IslandSceneProps {
  autoRotate: boolean;
  topView: boolean;
  isCelebrating: boolean;
  jumpTrigger: number;
  reducedMotion: boolean;
  onHoverLesson: (lesson: IslandLesson | null) => void;
  onSelectLesson: (lesson: IslandLesson) => void;
}

function PandaCharacter({
  jumpTrigger,
  isCelebrating,
  reducedMotion,
}: {
  jumpTrigger: number;
  isCelebrating: boolean;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const jumpVelocity = useRef(0);
  const jumpY = useRef(0);
  const lastTrigger = useRef(jumpTrigger);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (jumpTrigger !== lastTrigger.current) {
      lastTrigger.current = jumpTrigger;
      jumpVelocity.current = 5.5;
    }

    if (jumpY.current > 0 || jumpVelocity.current > 0) {
      jumpY.current += jumpVelocity.current * delta;
      jumpVelocity.current -= 16 * delta;
      if (jumpY.current <= 0) {
        jumpY.current = 0;
        jumpVelocity.current = 0;
      }
    }

    const t = state.clock.elapsedTime;
    const idleBob = reducedMotion ? 0 : Math.sin(t * 2.2) * 0.03;
    const celebrateY = isCelebrating && !reducedMotion ? Math.abs(Math.sin(t * 8)) * 0.28 : 0;

    groupRef.current.position.y = 0.55 + jumpY.current + idleBob + celebrateY;
    const squash = jumpY.current > 0 ? 1.08 : 1;
    groupRef.current.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
  });

  return (
    <group ref={groupRef} position={[0, 0.55, 0.15]}>
      {/* Body */}
      <mesh position={[0, 0, 0]} castShadow>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshStandardMaterial color="#FAF9F6" roughness={0.6} />
      </mesh>
      {/* Scarf */}
      <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.07, 12, 24]} />
        <meshStandardMaterial color="#7A9B76" roughness={0.5} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.56, 0.04]} castShadow>
        <sphereGeometry args={[0.34, 24, 24]} />
        <meshStandardMaterial color="#FAF9F6" roughness={0.55} />
      </mesh>
      {/* Ears */}
      <mesh position={[-0.25, 0.84, 0.02]}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshStandardMaterial color="#1E293B" roughness={0.7} />
      </mesh>
      <mesh position={[0.25, 0.84, 0.02]}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshStandardMaterial color="#1E293B" roughness={0.7} />
      </mesh>
      {/* Headphones Band */}
      <mesh position={[0, 0.62, 0.04]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.35, 0.035, 10, 24, Math.PI]} />
        <meshStandardMaterial color="#4A6572" metalness={0.3} roughness={0.4} />
      </mesh>
      {/* Headphone Cups */}
      <mesh position={[-0.36, 0.58, 0.04]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 0.07, 16]} />
        <meshStandardMaterial color="#7A9B76" roughness={0.4} />
      </mesh>
      <mesh position={[0.36, 0.58, 0.04]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 0.07, 16]} />
        <meshStandardMaterial color="#7A9B76" roughness={0.4} />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.12, 0.6, 0.31]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
      <mesh position={[0.12, 0.6, 0.31]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
    </group>
  );
}

function IslandScene({
  autoRotate,
  topView,
  isCelebrating,
  jumpTrigger,
  reducedMotion,
  onHoverLesson,
  onSelectLesson,
}: IslandSceneProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const islandRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!islandRef.current || reducedMotion) return;
    if (topView) {
      islandRef.current.rotation.x = THREE.MathUtils.lerp(islandRef.current.rotation.x, 0.35, 0.08);
    } else {
      islandRef.current.rotation.x = THREE.MathUtils.lerp(islandRef.current.rotation.x, 0, 0.08);
    }
    if (autoRotate) {
      islandRef.current.rotation.y = state.clock.elapsedTime * 0.18;
    }
  });

  const handleHover = (key: string | null) => {
    setHoveredKey(key);
    onHoverLesson(key ? ISLAND_LESSONS[key] : null);
  };

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[6, 10, 6]} intensity={1.15} castShadow />
      <pointLight position={[-4, 4, -2]} intensity={0.6} color="#86EFAC" />

      <group ref={islandRef} position={[0, -0.35, 0]}>
        {/* Floating Island Base */}
        <mesh position={[0, 0, 0]} receiveShadow>
          <cylinderGeometry args={[2.6, 2.1, 0.45, 32]} />
          <meshStandardMaterial color="#7A9B76" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.35, 0]}>
          <cylinderGeometry args={[2.05, 1.35, 0.35, 32]} />
          <meshStandardMaterial color="#D6C7B2" roughness={0.85} />
        </mesh>

        {/* Wooden Laptop Desk */}
        <group
          position={[0, 0.35, 0.85]}
          onPointerOver={(e) => {
            e.stopPropagation();
            handleHover("laptop");
          }}
          onPointerOut={() => handleHover(null)}
          onClick={(e) => {
            e.stopPropagation();
            onSelectLesson(ISLAND_LESSONS.laptop);
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[1.25, 0.1, 0.65]} />
            <meshStandardMaterial color="#B08968" roughness={0.7} />
          </mesh>
          {/* Laptop */}
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[0.56, 0.04, 0.38]} />
            <meshStandardMaterial color="#2F4858" metalness={0.4} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.3, -0.17]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.56, 0.36, 0.03]} />
            <meshStandardMaterial
              color="#1E293B"
              emissive={hoveredKey === "laptop" || isCelebrating ? "#4ADE80" : "#7A9B76"}
              emissiveIntensity={hoveredKey === "laptop" || isCelebrating ? 0.9 : 0.35}
            />
          </mesh>
          {/* Bamboo Mug */}
          <mesh position={[0.42, 0.14, 0.12]}>
            <cylinderGeometry args={[0.07, 0.06, 0.14, 16]} />
            <meshStandardMaterial color="#6E8F6B" roughness={0.5} />
          </mesh>
        </group>

        {/* Panda */}
        <PandaCharacter
          jumpTrigger={jumpTrigger}
          isCelebrating={isCelebrating}
          reducedMotion={reducedMotion}
        />

        {/* Interactive Bamboo Stalks */}
        {[
          [-1.55, 0.9, -0.75],
          [-1.25, 1.15, -1.05],
          [-1.75, 0.75, -0.45],
        ].map(([x, h, z], idx) => (
          <mesh
            key={idx}
            position={[x, h / 2 + 0.2, z]}
            onPointerOver={(e) => {
              e.stopPropagation();
              handleHover("bamboo");
            }}
            onPointerOut={() => handleHover(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectLesson(ISLAND_LESSONS.bamboo);
            }}
          >
            <cylinderGeometry args={[0.09, 0.11, h, 12]} />
            <meshStandardMaterial
              color={hoveredKey === "bamboo" ? "#4ADE80" : "#52796F"}
              emissive={hoveredKey === "bamboo" ? "#4ADE80" : "#000000"}
              emissiveIntensity={hoveredKey === "bamboo" ? 0.4 : 0}
            />
          </mesh>
        ))}

        {/* Glowing Floor Circuit Nodes */}
        {[
          [1.15, 0.24, 0.75],
          [1.55, 0.24, 0.2],
          [1.35, 0.24, -0.45],
        ].map(([x, y, z], idx) => (
          <mesh
            key={idx}
            position={[x, y, z]}
            onPointerOver={(e) => {
              e.stopPropagation();
              handleHover("node");
            }}
            onPointerOut={() => handleHover(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectLesson(ISLAND_LESSONS.node);
            }}
          >
            <cylinderGeometry args={[0.2, 0.22, 0.06, 20]} />
            <meshStandardMaterial
              color={isCelebrating || hoveredKey === "node" ? "#4ADE80" : "#86EFAC"}
              emissive="#4ADE80"
              emissiveIntensity={isCelebrating ? 1.2 : hoveredKey === "node" ? 0.9 : 0.35}
            />
          </mesh>
        ))}

        {/* Floating Code Block */}
        <Float speed={reducedMotion ? 0 : 2.2} rotationIntensity={0.15} floatIntensity={0.35}>
          <group
            position={[1.45, 1.35, -0.8]}
            onPointerOver={(e) => {
              e.stopPropagation();
              handleHover("codeblock");
            }}
            onPointerOut={() => handleHover(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectLesson(ISLAND_LESSONS.codeblock);
            }}
          >
            <mesh>
              <boxGeometry args={[0.95, 0.55, 0.14]} />
              <meshStandardMaterial
                color="#1E293B"
                emissive={hoveredKey === "codeblock" ? "#4ADE80" : "#2F4858"}
                emissiveIntensity={hoveredKey === "codeblock" ? 0.45 : 0.15}
              />
            </mesh>
            <Html center distanceFactor={6} position={[0, 0, 0.1]}>
              <div className="pointer-events-none select-none whitespace-nowrap rounded-md bg-[#1E293B]/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#86EFAC] shadow-sm">
                def learn():
              </div>
            </Html>
          </group>
        </Float>
      </group>

      <OrbitControls
        enablePan={false}
        minDistance={4.2}
        maxDistance={8.5}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.2}
        enableDamping
        dampingFactor={0.07}
      />
    </>
  );
}

export function IslandCanvas(props: IslandSceneProps) {
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) setWebglOk(false);
    } catch {
      setWebglOk(false);
    }
  }, []);

  if (!webglOk) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-[#1E293B]/10 bg-white/80 p-8 text-center shadow-sm">
        <div className="mb-3 text-4xl">🐼</div>
        <p className="font-semibold text-[#1E293B]">Interactive Panda Island</p>
        <p className="mt-1 text-sm text-[#4A6572]">
          WebGL is unavailable in this browser. Open the Code Editor below to run lessons!
        </p>
      </div>
    );
  }

  return (
    <Canvas
      shadows
      camera={{ position: [4.2, 3.2, 5.2], fov: 42 }}
      className="h-full w-full cursor-grab active:cursor-grabbing"
    >
      <IslandScene {...props} />
    </Canvas>
  );
}
