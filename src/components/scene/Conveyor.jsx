import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './SceneLabel';

// Leave a clear central kerf gap around x = 0 so the saw blade clears all rollers
const ROLLER_X_POSITIONS = [
  -4.95, -4.4, -3.85, -3.3, -2.75, -2.2, -1.65, -1.1, -0.55,
  0.55, 1.1, 1.65, 2.2, 2.75, 3.3, 3.85, 4.4, 4.95,
];

const LEG_X_POSITIONS = [-4.6, -1.8, 1.8, 4.6];

export function Conveyor({ simRef, labelMode }) {
  const rollerRefs = useRef([]);
  const motorLedRef = useRef();

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const q1Active = Boolean(simRef.current?.outputs?.Q1);

    if (q1Active) {
      for (let i = 0; i < rollerRefs.current.length; i += 1) {
        const roller = rollerRefs.current[i];
        if (roller) {
          // Moving beam toward +X requires clockwise rotation around +Z (negative rotation.y before outer rotation)
          roller.rotation.y -= dt * 7.5;
        }
      }
    }

    if (motorLedRef.current) {
      motorLedRef.current.emissive.setHex(q1Active ? 0x22c55e : 0x334155);
      motorLedRef.current.emissiveIntensity = q1Active ? 2.4 : 0.25;
    }
  });

  return (
    <group name="Conveyor">
      {/* Main longitudinal steel side rails */}
      {[-0.72, 0.72].map((zPos, idx) => (
        <group key={`rail-${idx}`} position={[0, 0.86, zPos]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[10.8, 0.22, 0.12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.38} />
          </mesh>
          {/* Top yellow safety stripe */}
          <mesh position={[0, 0.115, 0]}>
            <boxGeometry args={[10.8, 0.02, 0.125]} />
            <meshStandardMaterial color="#ca8a04" metalness={0.3} roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Cross-braces under rollers (avoiding x = 0 kerf zone) */}
      {[-4.6, -3.0, -1.5, 1.5, 3.0, 4.6].map((xPos, idx) => (
        <mesh key={`brace-${idx}`} position={[xPos, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.1, 1.34]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.45} />
        </mesh>
      ))}

      {/* Floor support legs with bolted footplates */}
      {LEG_X_POSITIONS.map((xPos) =>
        [-0.72, 0.72].map((zPos) => (
          <group key={`leg-${xPos}-${zPos}`} position={[xPos, 0, zPos]}>
            <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.16, 0.76, 0.12]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.02, 0]} receiveShadow>
              <boxGeometry args={[0.28, 0.04, 0.24]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.35} />
            </mesh>
          </group>
        ))
      )}

      {/* Side guide rails (split left & right to leave center clear for hydraulic press) */}
      {[-3.1, 3.1].map((xCenter, sideIdx) =>
        [-0.56, 0.56].map((zGuide, gIdx) => (
          <mesh
            key={`guide-${sideIdx}-${gIdx}`}
            position={[xCenter, 1.04, zGuide]}
            castShadow
          >
            <boxGeometry args={[4.4, 0.06, 0.04]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
        ))
      )}

      {/* 18 rotating steel rollers */}
      {ROLLER_X_POSITIONS.map((xPos, i) => (
        <group
          key={`roller-${i}`}
          position={[xPos, 0.89, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          ref={(el) => {
            rollerRefs.current[i] = el;
          }}
        >
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.11, 0.11, 1.32, 20]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.28} />
          </mesh>
          {/* Visual rotation marker rib along roller */}
          <mesh position={[0.095, 0, 0]}>
            <boxGeometry args={[0.025, 1.3, 0.035]} />
            <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.45} />
          </mesh>
          {/* End bearings */}
          <mesh position={[0, 0.67, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.06, 12]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.67, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.06, 12]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Drive Motor & Gearbox Assembly (mounted front-left) */}
      <group position={[-2.6, 0.72, 1.05]}>
        {/* Gearbox */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.34, 0.38]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.45} />
        </mesh>
        {/* Electric Motor Body */}
        <mesh position={[-0.42, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.52, 20]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.65} roughness={0.35} />
        </mesh>
        {/* Motor End Cap */}
        <mesh position={[-0.7, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 0.08, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
        </mesh>
        {/* Motor Status LED (Q1) */}
        <mesh position={[0, 0.19, 0.12]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial
            ref={motorLedRef}
            color="#22c55e"
            emissive="#334155"
            emissiveIntensity={0.25}
          />
        </mesh>
      </group>

      <SceneLabel
        anchor={[-2.6, 0.72, 1.05]}
        position={[-2.6, 0.28, 1.68]}
        shortTitle="Banda"
        title="Banda Transportadora"
        badge="Q1"
        labelMode={labelMode}
      />
    </group>
  );
}
