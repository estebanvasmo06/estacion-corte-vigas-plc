import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './SceneLabel';

export function StackLightAndCabinet({ simRef, labelMode }) {
  const redTierRef = useRef();
  const amberTierRef = useRef();
  const greenTierRef = useRef();

  useFrame((state) => {
    const s = simRef.current;
    if (!s) return;

    const isEstop = Boolean(s.inputs.I2);
    const isRunning = s.step !== 'E0';
    const isStandby = !isEstop && !isRunning;
    const blink = Math.sin(state.clock.elapsedTime * 8) > 0;

    if (redTierRef.current) {
      const active = isEstop && blink;
      redTierRef.current.emissive.setHex(active ? 0xef4444 : 0x450a0a);
      redTierRef.current.emissiveIntensity = active ? 3.2 : 0.25;
    }

    if (amberTierRef.current) {
      amberTierRef.current.emissive.setHex(isStandby ? 0xf59e0b : 0x451a03);
      amberTierRef.current.emissiveIntensity = isStandby ? 2.0 : 0.2;
    }

    if (greenTierRef.current) {
      greenTierRef.current.emissive.setHex(isRunning ? 0x22c55e : 0x052e16);
      greenTierRef.current.emissiveIntensity = isRunning ? 2.6 : 0.2;
    }
  });

  return (
    <group name="CabinetAndAndon">
      {/* Zelio Logic PLC Control Cabinet beside entry zone */}
      <group position={[-4.2, 0, -2.05]}>
        {/* Pedestal */}
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.4, 0.52]} />
          <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Main Enclosure */}
        <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 1.5, 0.54]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.38} />
        </mesh>
        {/* Zelio PLC Door Screen Accent */}
        <mesh position={[0, 1.38, 0.275]}>
          <boxGeometry args={[0.42, 0.28, 0.02]} />
          <meshStandardMaterial color="#0284c7" emissive="#0369a1" emissiveIntensity={0.6} />
        </mesh>
        {/* Cabinet Door Handle */}
        <mesh position={[0.35, 1.1, 0.285]}>
          <boxGeometry args={[0.04, 0.22, 0.03]} />
          <meshStandardMaterial color="#090d14" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Main Isolator Switch */}
        <mesh position={[-0.28, 0.95, 0.28]}>
          <boxGeometry args={[0.14, 0.14, 0.04]} />
          <meshStandardMaterial color="#eab308" metalness={0.35} roughness={0.45} />
        </mesh>
        <mesh position={[-0.28, 0.95, 0.305]}>
          <boxGeometry args={[0.07, 0.07, 0.03]} />
          <meshStandardMaterial color="#dc2626" metalness={0.3} roughness={0.4} />
        </mesh>

        <SceneLabel
          anchor={[0, 1.9, 0]}
          position={[0, 2.42, 0]}
          shortTitle="PLC Zelio"
          title="Tablero PLC Zelio Logic"
          labelMode={labelMode}
        />
      </group>

      {/* Industrial 3-Tier Andon Stack Light on Top of Gantry */}
      <group position={[0.42, 4.55, -2.0]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.3, 12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.35} />
        </mesh>
        {/* Green (bottom) */}
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.12, 16]} />
          <meshStandardMaterial
            ref={greenTierRef}
            color="#22c55e"
            emissive="#052e16"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Amber (middle) */}
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.12, 16]} />
          <meshStandardMaterial
            ref={amberTierRef}
            color="#f59e0b"
            emissive="#451a03"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Red (top) */}
        <mesh position={[0, 0.61, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.12, 16]} />
          <meshStandardMaterial
            ref={redTierRef}
            color="#ef4444"
            emissive="#450a0a"
            emissiveIntensity={0.25}
          />
        </mesh>
        {/* Top cap */}
        <mesh position={[0, 0.69, 0]}>
          <cylinderGeometry args={[0.078, 0.078, 0.03, 16]} />
          <meshStandardMaterial color="#090d14" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}
