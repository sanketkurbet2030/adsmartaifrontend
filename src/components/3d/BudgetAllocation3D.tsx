import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useWebGLCapabilities } from './WebGLUtils';
import type { ChannelAllocationProposal } from '../../types';

const SEGMENT_COLORS = ['#10B981', '#D5B77A', '#34D399', '#8DA596', '#C29B56'];

function BudgetEnv() {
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

function AllocationColumns({
  allocations,
  testingReservePct,
  reducedMotion,
}: {
  allocations: ChannelAllocationProposal[];
  testingReservePct: number;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.16;
  });

  const bars = useMemo(() => {
    const items = [
      ...allocations.map((a, idx) => ({
        label: a.channel,
        pct: a.proposedSharePct,
        color: SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
      })),
      ...(testingReservePct > 0
        ? [{ label: 'Reserve', pct: testingReservePct, color: '#64748B' }]
        : []),
    ];
    const radius = 1.25;
    return items.map((item, idx) => {
      const angle = (idx / Math.max(1, items.length)) * Math.PI * 2;
      const height = Math.max(0.22, (item.pct / 100) * 2.8);
      return {
        ...item,
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        height,
      };
    });
  }, [allocations, testingReservePct]);

  return (
    <group ref={groupRef} position={[0, -0.45, 0]}>
      {/* Ground Datum Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <ringGeometry args={[0.9, 1.65, 64]} />
        <meshStandardMaterial color="#1E3027" metalness={0.7} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      {/* Center Reserve Pedestal */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.42, 0.48, 0.2, 24]} />
        <meshStandardMaterial color="#D5B77A" metalness={0.88} roughness={0.22} />
      </mesh>
      {bars.map((bar) => (
        <mesh key={bar.label} position={[bar.x, bar.height / 2, bar.z]}>
          <cylinderGeometry args={[0.2, 0.24, bar.height, 20]} />
          <meshStandardMaterial color={bar.color} metalness={0.55} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

export default function BudgetAllocation3D({
  allocations,
  testingReservePct,
}: {
  allocations: ChannelAllocationProposal[];
  testingReservePct: number;
}) {
  const { supported, isSoftwareGl, prefersReducedMotion } = useWebGLCapabilities();
  const [lost, setLost] = useState(false);

  if (!supported || lost) {
    return (
      <div className="h-56 w-full rounded-xl bg-[#101713] border border-[#24362C] flex items-center justify-center p-4">
        <div className="w-full space-y-2">
          {allocations.map((a) => (
            <div key={a.channel} className="space-y-1">
              <div className="flex justify-between text-xs text-[#A5B0A8]">
                <span>{a.channel}</span>
                <span className="font-mono tabular-nums">{a.proposedSharePct.toFixed(1)}%</span>
              </div>
              <div className="h-1.5 bg-[#17231D] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#10B981]"
                  style={{ width: `${Math.min(100, a.proposedSharePct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-56 w-full rounded-xl overflow-hidden bg-[#101713] border border-[#24362C]">
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        camera={{ position: [2.8, 2.2, 3.1], fov: 38 }}
        gl={{ antialias: !isSoftwareGl, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setLost(true);
          });
        }}
      >
        <color attach="background" args={['#101713']} />
        <BudgetEnv />
        <hemisphereLight args={['#A7D7BE', '#0E1511', 0.7]} />
        <directionalLight position={[4, 5, 3]} intensity={1.7} color="#FFE9C4" />
        <AllocationColumns
          allocations={allocations}
          testingReservePct={testingReservePct}
          reducedMotion={prefersReducedMotion}
        />
        <OrbitControls enableZoom={false} enablePan={false} enableDamping={!isSoftwareGl} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-2 left-3 text-[11px] font-mono text-[#A5B0A8]">
        3D Channel Allocation Geometry · Drag to Inspect
      </div>
    </div>
  );
}
