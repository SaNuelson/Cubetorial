import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, OrbitControls } from '@react-three/drei';
import { useRef } from 'react';
import type { Mesh } from 'three';

function RotatingCube() {
  const meshRef = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.x += delta * 0.35;
    meshRef.current.rotation.y += delta * 0.55;
  });

  return (
    <Float speed={1.8} rotationIntensity={0.3} floatIntensity={0.45}>
      <mesh ref={meshRef} castShadow position={[-0.9, 0.2, 0]}>
        <boxGeometry args={[1.25, 1.25, 1.25]} />
        <meshStandardMaterial color="#3fb6ff" roughness={0.45} metalness={0.1} />
      </mesh>
    </Float>
  );
}

function CompanionShape() {
  return (
    <mesh castShadow position={[1.05, -0.1, 0.1]} rotation={[0.25, 0.35, 0]}>
      <icosahedronGeometry args={[0.72, 1]} />
      <meshStandardMaterial color="#ffcf5a" roughness={0.5} />
    </mesh>
  );
}

function StackTestScene() {
  return (
    <Canvas camera={{ position: [0, 1.4, 4.6], fov: 45 }} shadows>
      <color attach="background" args={['#10131a']} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 4, 5]} intensity={2.1} castShadow />
      <group position={[0, 0.1, 0]}>
        <RotatingCube />
        <CompanionShape />
      </group>
      <ContactShadows position={[0, -1.05, 0]} opacity={0.45} scale={5} blur={2.2} />
      <OrbitControls enablePan={false} minDistance={3} maxDistance={7} />
    </Canvas>
  );
}

export function App() {
  return (
    <main className="app-shell">
      <section className="intro">
        <p className="eyebrow">Vite + React + Three.js</p>
        <h1>Stack proof is alive.</h1>
        <p>
          A tiny React app is rendering a real-time 3D scene through React Three Fiber.
          Drag the scene to orbit the camera.
        </p>
      </section>
      <section className="scene-panel" aria-label="Interactive 3D stack test">
        <StackTestScene />
      </section>
    </main>
  );
}
