import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useWebGLCapabilities } from './WebGLUtils';

function MiniEnvironment() {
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

function EmblemMesh({
  roasScore,
  reducedMotion,
}: {
  roasScore: number;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.35;
  });

  const ringTilt = Math.min(1.2, Math.max(0.35, roasScore * 0.18));

  return (
    <group ref={groupRef}>
      <mesh>
        <octahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial
          color="#10B981"
          emissive="#064E3B"
          emissiveIntensity={0.4}
          metalness={0.45}
          roughness={0.22}
        />
      </mesh>
      <mesh rotation={[ringTilt, 0.3, 0]}>
        <torusGeometry args={[1.05, 0.035, 16, 64]} />
        <meshStandardMaterial color="#D5B77A" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh rotation={[-ringTilt, -0.5, 0.4]}>
        <torusGeometry args={[1.28, 0.02, 12, 64]} />
        <meshStandardMaterial color="#5E7B6B" metalness={0.8} roughness={0.32} />
      </mesh>
    </group>
  );
}

export default function DashboardEmblem3D({ roasScore = 3.2 }: { roasScore?: number }) {
  const { supported, isSoftwareGl, prefersReducedMotion } = useWebGLCapabilities();
  const [lost, setLost] = useState(false);

  if (!supported || lost) {
    return (
      <div className="h-36 w-full rounded-lg bg-[#101713] border border-[#24362C] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 mx-auto mb-2 rounded-lg border border-[#D5B77A]/50 bg-[#17231D] flex items-center justify-center text-[#D5B77A] font-mono text-xs">
            3D
          </div>
          <p className="text-xs text-[#A5B0A8] font-mono tabular-nums">
            Blended ROAS {roasScore.toFixed(2)}x
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-36 w-full rounded-lg overflow-hidden bg-[#101713] border border-[#24362C]">
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        camera={{ position: [0, 0.4, 3.4], fov: 38 }}
        gl={{ antialias: !isSoftwareGl, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setLost(true);
          });
        }}
      >
        <color attach="background" args={['#101713']} />
        <MiniEnvironment />
        <hemisphereLight args={['#A7D7BE', '#0E1511', 0.7]} />
        <directionalLight position={[3, 4, 3]} intensity={1.6} color="#FFE9C4" />
        <EmblemMesh roasScore={roasScore} reducedMotion={prefersReducedMotion} />
        <OrbitControls enableZoom={false} enablePan={false} enableDamping={!isSoftwareGl} />
      </Canvas>
    </div>
  );
}
