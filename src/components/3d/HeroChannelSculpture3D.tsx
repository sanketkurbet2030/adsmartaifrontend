import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Line } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useWebGLCapabilities } from './WebGLUtils';

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

const CHANNEL_NODES: Array<{
  label: string;
  position: [number, number, number];
  color: string;
}> = [
  { label: 'Google Ads', position: [1.85, 0.92, 0.45], color: '#D5B77A' },
  { label: 'Instagram Ads', position: [-1.72, 0.78, 0.72], color: '#10B981' },
  { label: 'Facebook Ads', position: [-1.45, -1.05, -0.55], color: '#34D399' },
  { label: 'YouTube Ads', position: [1.55, -0.95, -0.62], color: '#D5B77A' },
];

const _dummy = new THREE.Object3D();

function ChannelSculptureGroup({
  isSoftwareGl,
  reducedMotion,
}: {
  isSoftwareGl: boolean;
  reducedMotion: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const instancedRef = useRef<THREE.InstancedMesh>(null);

  const particleCount = 44;
  const particleSeeds = useMemo(() => {
    return Array.from({ length: particleCount }, (_, i) => ({
      radius: 2.1 + (i % 5) * 0.24,
      angle: (i / particleCount) * Math.PI * 2,
      speed: 0.14 + (i % 4) * 0.04,
      yAmp: ((i % 7) - 3) * 0.34,
      scale: 0.025 + (i % 3) * 0.012,
    }));
  }, []);

  useEffect(() => {
    if (!instancedRef.current) return;
    particleSeeds.forEach((p, idx) => {
      _dummy.position.set(
        Math.cos(p.angle) * p.radius,
        p.yAmp,
        Math.sin(p.angle) * p.radius,
      );
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      instancedRef.current?.setMatrixAt(idx, _dummy.matrix);
    });
    instancedRef.current.instanceMatrix.needsUpdate = true;
    instancedRef.current.computeBoundingSphere();
  }, [particleSeeds]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const clampedDelta = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (rootRef.current) {
      const targetRotY = state.pointer.x * 0.38 + t * 0.12;
      const targetRotX = -state.pointer.y * 0.22 + Math.sin(t * 0.4) * 0.06;
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        targetRotY,
        3.5,
        clampedDelta,
      );
      rootRef.current.rotation.x = THREE.MathUtils.damp(
        rootRef.current.rotation.x,
        targetRotX,
        3.5,
        clampedDelta,
      );
    }

    if (ring1Ref.current) ring1Ref.current.rotation.z += clampedDelta * 0.22;
    if (ring2Ref.current) ring2Ref.current.rotation.x -= clampedDelta * 0.16;
    if (ring3Ref.current) ring3Ref.current.rotation.y += clampedDelta * 0.19;

    if (instancedRef.current && !isSoftwareGl) {
      particleSeeds.forEach((p, idx) => {
        const a = p.angle + t * p.speed;
        _dummy.position.set(
          Math.cos(a) * p.radius,
          p.yAmp + Math.sin(t * 0.7 + idx) * 0.08,
          Math.sin(a) * p.radius,
        );
        _dummy.rotation.set(t * 0.5, a, 0);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        instancedRef.current?.setMatrixAt(idx, _dummy.matrix);
      });
      instancedRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={rootRef}>
      <Float speed={reducedMotion ? 0 : 1.4} rotationIntensity={0.12} floatIntensity={0.25}>
        {/* 1. Primary Faceted Champagne Gold Frame */}
        <mesh castShadow={!isSoftwareGl}>
          <icosahedronGeometry args={[0.88, 0]} />
          <meshPhysicalMaterial
            color="#D5B77A"
            metalness={0.92}
            roughness={0.18}
            clearcoat={0.6}
            wireframe
          />
        </mesh>

        {/* 2. Inner Emerald Optical Core */}
        <mesh>
          <octahedronGeometry args={[0.56, 0]} />
          <meshPhysicalMaterial
            color="#10B981"
            emissive="#064E3B"
            emissiveIntensity={0.45}
            metalness={0.2}
            roughness={0.12}
            clearcoat={1}
            transmission={isSoftwareGl ? 0 : 0.65}
            transparent
            opacity={isSoftwareGl ? 0.72 : 0.94}
            ior={1.6}
            thickness={1.2}
          />
        </mesh>

        {/* 3. Precision Core Collar */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.72, 0.025, 16, 64]} />
          <meshStandardMaterial color="#E2CBA0" metalness={0.95} roughness={0.14} />
        </mesh>

        {/* 4-6. Three Gyroscope Orbital Rings */}
        <mesh ref={ring1Ref} rotation={[Math.PI / 3.2, 0.4, 0]}>
          <torusGeometry args={[1.45, 0.02, 16, 96]} />
          <meshStandardMaterial color="#D5B77A" metalness={0.88} roughness={0.24} />
        </mesh>

        <mesh ref={ring2Ref} rotation={[-Math.PI / 4, 0.85, 0.2]}>
          <torusGeometry args={[1.76, 0.016, 16, 96]} />
          <meshStandardMaterial color="#34D399" metalness={0.65} roughness={0.35} />
        </mesh>

        <mesh ref={ring3Ref} rotation={[0.25, -Math.PI / 3, 0.6]}>
          <torusGeometry args={[2.04, 0.012, 12, 96]} />
          <meshStandardMaterial color="#556B5E" metalness={0.8} roughness={0.4} />
        </mesh>

        {/* 7-10. Connected Channel Satellites & Struts */}
        {CHANNEL_NODES.map((node) => (
          <group key={node.label}>
            <Line
              points={[
                [0, 0, 0],
                node.position,
              ]}
              color="#3A5446"
              lineWidth={1.2}
              transparent
              opacity={0.75}
            />
            <group position={node.position}>
              {/* Outer Metallic Collar */}
              <mesh>
                <dodecahedronGeometry args={[0.17, 0]} />
                <meshStandardMaterial
                  color="#1E3027"
                  metalness={0.85}
                  roughness={0.28}
                />
              </mesh>
              {/* Inner Accent Beacon */}
              <mesh>
                <octahedronGeometry args={[0.09, 0]} />
                <meshStandardMaterial
                  color={node.color}
                  emissive={node.color}
                  emissiveIntensity={0.35}
                  metalness={0.75}
                  roughness={0.2}
                />
              </mesh>
            </group>
          </group>
        ))}
      </Float>

      {/* Instanced Orbital Data Nodes */}
      <instancedMesh ref={instancedRef} args={[undefined, undefined, particleCount]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#D5B77A" metalness={0.9} roughness={0.22} />
      </instancedMesh>
    </group>
  );
}

function ArchitecturalSvgFallback() {
  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#101713] rounded-xl border border-[#24362C] overflow-hidden">
      <svg
        viewBox="0 0 420 420"
        className="w-72 h-72 opacity-90"
        aria-label="ADSMART AI Connected Channels Architecture"
      >
        <defs>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#101713" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="210" cy="210" r="175" fill="url(#coreGlow)" />
        <circle cx="210" cy="210" r="145" fill="none" stroke="#2D4538" strokeWidth="1.2" />
        <circle cx="210" cy="210" r="108" fill="none" stroke="#D5B77A" strokeWidth="1" strokeDasharray="4 6" />
        <polygon
          points="210,120 288,210 210,300 132,210"
          fill="#17231D"
          stroke="#D5B77A"
          strokeWidth="1.5"
        />
        <polygon
          points="210,155 256,210 210,265 164,210"
          fill="#10B981"
          fillOpacity="0.25"
          stroke="#10B981"
          strokeWidth="1.5"
        />
        {[
          { x: 325, y: 120, label: 'Google Ads' },
          { x: 95, y: 120, label: 'Instagram' },
          { x: 95, y: 300, label: 'Facebook' },
          { x: 325, y: 300, label: 'YouTube' },
        ].map((n) => (
          <g key={n.label}>
            <line x1="210" y1="210" x2={n.x} y2={n.y} stroke="#365344" strokeWidth="1" />
            <circle cx={n.x} cy={n.y} r="7" fill="#17231D" stroke="#D5B77A" strokeWidth="1.5" />
            <text
              x={n.x}
              y={n.y + 22}
              textAnchor="middle"
              fill="#A5B0A8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {n.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function HeroChannelSculpture3D() {
  const { supported, isSoftwareGl, prefersReducedMotion } = useWebGLCapabilities();
  const [contextLost, setContextLost] = useState(false);

  if (!supported || contextLost) {
    return <ArchitecturalSvgFallback />;
  }

  return (
    <div className="relative w-full h-full min-h-[380px] rounded-xl overflow-hidden bg-[#101713] border border-[#24362C]">
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ position: [0, 0.25, 5.1], fov: 42 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          dom.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          dom.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <color attach="background" args={['#101713']} />
        <fog attach="fog" args={['#101713', 6, 13]} />
        <StudioEnvironment />
        <hemisphereLight args={['#9FCDB5', '#0D1410', 0.65]} />
        <directionalLight position={[4, 5, 4]} intensity={1.8} color="#FFE9C4" />
        <directionalLight position={[-4, -2, -3]} intensity={0.9} color="#10B981" />
        <ChannelSculptureGroup
          isSoftwareGl={isSoftwareGl}
          reducedMotion={prefersReducedMotion}
        />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-[#A5B0A8]">
        <span>Connected Channel Topology</span>
        <span>Interactive · Move Cursor</span>
      </div>
    </div>
  );
}
