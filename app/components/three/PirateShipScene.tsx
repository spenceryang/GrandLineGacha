"use client";

import * as React from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, Sky } from "@react-three/drei";
import type { BarrelData } from "@/app/lib/barrels";
import { PACK_INFO } from "@/app/lib/barrels";

// ---------------------------------------------------------------------------
// Materials (shared, created once)
// ---------------------------------------------------------------------------

const WOOD_DARK = "#5b3a1e";
const WOOD_MID = "#7a4f28";
const WOOD_LIGHT = "#9c6b3c";
const SAIL_COLOR = "#f3e9d4";

// ---------------------------------------------------------------------------
// Ocean — low-poly animated waves
// ---------------------------------------------------------------------------

function Ocean() {
  const meshRef = React.useRef<THREE.Mesh>(null);
  const geometry = React.useMemo(() => {
    const geo = new THREE.PlaneGeometry(260, 260, 72, 72);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y =
        Math.sin(x * 0.18 + t * 0.9) * 0.45 +
        Math.cos(z * 0.22 + t * 0.7) * 0.35 +
        Math.sin((x + z) * 0.1 + t * 0.5) * 0.25;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={[0, -0.6, 0]}>
      <meshStandardMaterial
        color="#1565a8"
        roughness={0.55}
        metalness={0.15}
        flatShading
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Jolly Roger flag texture (drawn once on a canvas)
// ---------------------------------------------------------------------------

function useJollyRogerTexture() {
  return React.useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#111111";
    ctx.fillRect(0, 0, 256, 192);

    // crossbones
    ctx.strokeStyle = "#f5f0e6";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(58, 64);
    ctx.lineTo(198, 150);
    ctx.moveTo(198, 64);
    ctx.lineTo(58, 150);
    ctx.stroke();

    // skull
    ctx.fillStyle = "#f5f0e6";
    ctx.beginPath();
    ctx.arc(128, 86, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(112, 110, 32, 16);

    // eyes + nose
    ctx.fillStyle = "#111111";
    ctx.beginPath();
    ctx.arc(114, 84, 8, 0, Math.PI * 2);
    ctx.arc(142, 84, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(128, 96);
    ctx.lineTo(122, 106);
    ctx.lineTo(134, 106);
    ctx.closePath();
    ctx.fill();

    // straw hat
    ctx.fillStyle = "#e8b830";
    ctx.beginPath();
    ctx.ellipse(128, 56, 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(128, 52, 28, Math.PI, 0);
    ctx.fill();
    // hat band
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(100, 46, 56, 8);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

function Flag({ position }: { position: [number, number, number] }) {
  const texture = useJollyRogerTexture();
  const ref = React.useRef<THREE.Mesh>(null);
  const geometry = React.useMemo(
    () => new THREE.PlaneGeometry(1.7, 1.2, 16, 8),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      // pin the flag at its left edge (x = -0.85), ripple toward the free end
      const ripple = (x + 0.85) / 1.7;
      pos.setZ(i, Math.sin(x * 4 + t * 6) * 0.12 * ripple);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  });

  return (
    <mesh ref={ref} geometry={geometry} position={[position[0] - 0.85 - 0.02, position[1], position[2]]}>
      <meshStandardMaterial map={texture} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Sail
// ---------------------------------------------------------------------------

function Sail({
  position,
  width,
  height,
}: {
  position: [number, number, number];
  width: number;
  height: number;
}) {
  const geometry = React.useMemo(() => {
    const geo = new THREE.PlaneGeometry(width, height, 12, 8);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    // billow the sail forward
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const bulge =
        Math.cos((x / width) * Math.PI) * Math.cos((y / height) * Math.PI);
      pos.setZ(i, bulge * 0.45);
    }
    geo.computeVertexNormals();
    return geo;
  }, [width, height]);

  return (
    <mesh geometry={geometry} position={position} rotation={[0, -Math.PI / 2, 0]}>
      <meshStandardMaterial color={SAIL_COLOR} side={THREE.DoubleSide} roughness={0.9} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Mast with yardarm, sail and optional crow's nest / flag
// ---------------------------------------------------------------------------

function Mast({
  position,
  height,
  sailWidth,
  crowsNest = false,
  flag = false,
}: {
  position: [number, number, number];
  height: number;
  sailWidth: number;
  crowsNest?: boolean;
  flag?: boolean;
}) {
  const sailHeight = height * 0.48;
  return (
    <group position={position}>
      {/* mast pole */}
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.13, height, 8]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
      </mesh>
      {/* yardarm */}
      <mesh position={[0, height * 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, sailWidth + 0.5, 8]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
      </mesh>
      <Sail
        position={[0.12, height * 0.78 - sailHeight / 2 - 0.1, 0]}
        width={sailWidth}
        height={sailHeight}
      />
      {crowsNest && (
        <mesh position={[0, height * 0.88, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.26, 0.35, 10, 1, true]} />
          <meshStandardMaterial color={WOOD_MID} side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      )}
      {flag && <Flag position={[0, height + 0.55, 0]} />}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Hull and decks
// ---------------------------------------------------------------------------

function Hull() {
  return (
    <group>
      {/* hull bottom (tapered) */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[10.5, 1.3, 3.2]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.9} />
      </mesh>
      {/* hull mid band */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[11.4, 0.5, 3.6]} />
        <meshStandardMaterial color={WOOD_MID} roughness={0.9} />
      </mesh>
      {/* gold trim stripe */}
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[11.5, 0.12, 3.65]} />
        <meshStandardMaterial color="#d9a72e" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* main deck */}
      <mesh position={[-0.2, 1.55, 0]} receiveShadow>
        <boxGeometry args={[7.6, 0.14, 3.4]} />
        <meshStandardMaterial color={WOOD_LIGHT} roughness={0.95} />
      </mesh>

      {/* bow (pointed front) */}
      <mesh position={[5.95, 0.85, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <coneGeometry args={[1.62, 2.4, 4]} />
        <meshStandardMaterial color={WOOD_MID} roughness={0.9} flatShading />
      </mesh>
      {/* bowsprit */}
      <mesh position={[6.7, 1.9, 0]} rotation={[0, 0, -0.42]} castShadow>
        <cylinderGeometry args={[0.05, 0.09, 2.6, 8]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
      </mesh>

      {/* forecastle (raised bow deck) */}
      <mesh position={[4.3, 1.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.75, 3.3]} />
        <meshStandardMaterial color={WOOD_MID} roughness={0.9} />
      </mesh>

      {/* quarterdeck (raised stern deck) */}
      <mesh position={[-4.35, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 1.05, 3.5]} />
        <meshStandardMaterial color={WOOD_MID} roughness={0.9} />
      </mesh>
      {/* stern cabin back wall */}
      <mesh position={[-5.62, 2.4, 0]} castShadow>
        <boxGeometry args={[0.25, 1.9, 3.5]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.9} />
      </mesh>
      {/* stern lantern on a post */}
      <mesh position={[-5.62, 3.5, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.05, 0.5, 6]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
      </mesh>
      <mesh position={[-5.62, 3.82, 0]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial
          color="#ffd97a"
          emissive="#ffb340"
          emissiveIntensity={1.6}
        />
      </mesh>
      <pointLight position={[-5.62, 3.82, 0]} color="#ffc873" intensity={2.5} distance={7} />

      {/* railings along main deck */}
      {[1.78, -1.78].map((z) => (
        <mesh key={z} position={[-0.2, 1.95, z]} castShadow>
          <boxGeometry args={[7.6, 0.55, 0.1]} />
          <meshStandardMaterial color={WOOD_MID} roughness={0.9} />
        </mesh>
      ))}

      {/* quarterdeck railing */}
      {[1.66, -1.66].map((z) => (
        <mesh key={`q${z}`} position={[-4.35, 2.85, z]} castShadow>
          <boxGeometry args={[2.7, 0.45, 0.1]} />
          <meshStandardMaterial color={WOOD_MID} roughness={0.9} />
        </mesh>
      ))}

      {/* stairs from main deck up to quarterdeck */}
      <mesh position={[-2.85, 1.95, 0]} rotation={[0, 0, 0.55]} castShadow>
        <boxGeometry args={[1.4, 0.12, 1.2]} />
        <meshStandardMaterial color={WOOD_LIGHT} roughness={0.95} />
      </mesh>

      {/* ship's wheel on the quarterdeck */}
      <group position={[-3.9, 3.0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.4, 0.05, 8, 16]} />
          <meshStandardMaterial color={WOOD_DARK} roughness={0.8} />
        </mesh>
        {[0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].map((rot) => (
          <mesh key={rot} rotation={[rot, Math.PI / 2, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 1.05, 6]} />
            <meshStandardMaterial color={WOOD_DARK} roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, -0.55, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.7, 8]} />
          <meshStandardMaterial color={WOOD_DARK} roughness={0.8} />
        </mesh>
      </group>

      {/* cannons peeking out the sides */}
      {[
        [1.5, 1.85],
        [-1.0, 1.85],
        [1.5, -1.85],
        [-1.0, -1.85],
      ].map(([x, z], i) => (
        <mesh
          key={i}
          position={[x, 1.05, z]}
          rotation={[z > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.12, 0.16, 0.8, 10]} />
          <meshStandardMaterial color="#2b2b2b" metalness={0.6} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Barrel
// ---------------------------------------------------------------------------

export type BarrelSceneState = "idle" | "opening";

function Barrel({
  barrel,
  state,
  disabled,
  onClick,
}: {
  barrel: BarrelData;
  state: BarrelSceneState;
  disabled: boolean;
  onClick: (barrel: BarrelData) => void;
}) {
  const groupRef = React.useRef<THREE.Group>(null);
  const [hovered, setHovered] = React.useState(false);
  const golden = barrel.kind === "golden";
  const info = PACK_INFO[barrel.kind];

  React.useEffect(() => {
    document.body.style.cursor = hovered && !disabled ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered, disabled]);

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) return;
    const t = clock.getElapsedTime();
    if (state === "opening") {
      // shake while the pack is being opened
      group.rotation.z = Math.sin(t * 30) * 0.08;
      group.rotation.x = Math.cos(t * 26) * 0.06;
      group.position.y = barrel.position[1] + Math.abs(Math.sin(t * 18)) * 0.08;
    } else {
      group.rotation.x = 0;
      group.rotation.z = 0;
      const targetY = barrel.position[1] + (hovered && !disabled ? 0.12 : 0);
      group.position.y += (targetY - group.position.y) * 0.2;
    }
  });

  const bodyColor = golden ? "#d9a72e" : "#8a5a2b";
  const ringColor = golden ? "#8a6310" : "#3e2a14";
  const emissive = hovered && !disabled ? (golden ? "#ffcf40" : "#ff9d45") : "#000000";

  return (
    <group
      ref={groupRef}
      position={barrel.position}
      rotation={[0, barrel.rotationY, 0]}
      scale={hovered && !disabled ? 1.07 : 1}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onClick(barrel);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* body */}
      <mesh castShadow position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.68, 12]} />
        <meshStandardMaterial
          color={bodyColor}
          roughness={golden ? 0.35 : 0.85}
          metalness={golden ? 0.55 : 0}
          emissive={emissive}
          emissiveIntensity={0.35}
        />
      </mesh>
      {/* bulge */}
      <mesh castShadow position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.3, 12]} />
        <meshStandardMaterial
          color={bodyColor}
          roughness={golden ? 0.35 : 0.85}
          metalness={golden ? 0.55 : 0}
          emissive={emissive}
          emissiveIntensity={0.35}
        />
      </mesh>
      {/* hoops */}
      {[0.12, 0.56].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.315, 0.315, 0.05, 12]} />
          <meshStandardMaterial color={ringColor} metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      {/* lid */}
      <mesh position={[0, 0.69, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.04, 12]} />
        <meshStandardMaterial color={golden ? "#e8bd4a" : WOOD_LIGHT} roughness={0.8} />
      </mesh>

      {golden && (
        <pointLight position={[0, 0.9, 0]} color="#ffd24a" intensity={1.2} distance={2.5} />
      )}

      {hovered && !disabled && (
        <Html position={[0, 1.15, 0]} center distanceFactor={10} zIndexRange={[10, 0]}>
          <div className="barrel-tooltip">
            <div className="barrel-tooltip-title">
              {golden ? "✨ " : ""}
              {info.label}
            </div>
            <div className="barrel-tooltip-price">${info.price} USDC</div>
            <div className="barrel-tooltip-hint">Click to open</div>
          </div>
        </Html>
      )}

      {state === "opening" && (
        <Html position={[0, 1.15, 0]} center distanceFactor={10} zIndexRange={[10, 0]}>
          <div className="barrel-tooltip barrel-tooltip-opening">Opening…</div>
        </Html>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// The ship: hull + masts + barrels, bobbing on the waves
// ---------------------------------------------------------------------------

function Ship({
  barrels,
  openingBarrelId,
  busy,
  onBarrelClick,
}: {
  barrels: BarrelData[];
  openingBarrelId: string | null;
  busy: boolean;
  onBarrelClick: (barrel: BarrelData) => void;
}) {
  const shipRef = React.useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const ship = shipRef.current;
    if (!ship) return;
    const t = clock.getElapsedTime();
    ship.position.y = Math.sin(t * 0.6) * 0.18;
    ship.rotation.z = Math.sin(t * 0.5) * 0.022;
    ship.rotation.x = Math.cos(t * 0.42) * 0.014;
  });

  return (
    <group ref={shipRef}>
      <Hull />
      <Mast position={[1.6, 1.6, 0]} height={6.4} sailWidth={3.4} crowsNest flag />
      <Mast position={[-1.6, 1.6, 0]} height={5.2} sailWidth={2.8} />
      {barrels.map((barrel) => (
        <Barrel
          key={barrel.id}
          barrel={barrel}
          state={openingBarrelId === barrel.id ? "opening" : "idle"}
          disabled={busy && openingBarrelId !== barrel.id}
          onClick={onBarrelClick}
        />
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Scene root
// ---------------------------------------------------------------------------

export default function PirateShipScene({
  barrels,
  openingBarrelId,
  busy,
  onBarrelClick,
}: {
  barrels: BarrelData[];
  openingBarrelId: string | null;
  busy: boolean;
  onBarrelClick: (barrel: BarrelData) => void;
}) {
  return (
    <Canvas
      shadows
      camera={{ position: [9, 7, 12], fov: 48 }}
      dpr={[1, 2]}
      style={{ position: "absolute", inset: 0 }}
    >
      <Sky
        distance={450000}
        sunPosition={[40, 18, -60]}
        inclination={0.52}
        azimuth={0.25}
        turbidity={6}
        rayleigh={2.2}
      />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#bfe3ff", "#1a3a5c", 0.5]} />
      <directionalLight
        position={[24, 26, -18]}
        intensity={1.6}
        color="#fff2d9"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      <Ocean />
      <Ship
        barrels={barrels}
        openingBarrelId={openingBarrelId}
        busy={busy}
        onBarrelClick={onBarrelClick}
      />

      <fog attach="fog" args={["#9cc4e0", 55, 180]} />

      <OrbitControls
        target={[0, 2.2, 0]}
        minDistance={7}
        maxDistance={26}
        maxPolarAngle={Math.PI / 2.12}
        minPolarAngle={Math.PI / 6}
        enablePan={false}
      />
    </Canvas>
  );
}
