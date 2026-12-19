import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './SceneLabel';

// Jaws straddle x = 0 with a central slot so the saw blade passes cleanly through
const JAW_OPEN_Z = 0.62;
const JAW_CLOSED_Z = 0.315;

export function HydraulicPress({ simRef, labelMode }) {
  const frontJawRef = useRef();
  const rearJawRef = useRef();
  const frontRodRef = useRef();
  const rearRodRef = useRef();

  useFrame(() => {
    const clampPos = simRef.current?.clampPos ?? 0;
    const zOffset = JAW_OPEN_Z - (JAW_OPEN_Z - JAW_CLOSED_Z) * clampPos;

    if (frontJawRef.current) frontJawRef.current.position.z = zOffset;
    if (rearJawRef.current) rearJawRef.current.position.z = -zOffset;

    // Chrome rods extend from cylinder housing (|z| = 1.05) to jaw back
    const rodMid = (1.05 + zOffset) / 2;
    const rodLen = Math.max(0.15, 1.05 - zOffset + 0.25);
    if (frontRodRef.current) {
      frontRodRef.current.position.z = rodMid;
      frontRodRef.current.scale.y = rodLen;
    }
    if (rearRodRef.current) {
      rearRodRef.current.position.z = -rodMid;
      rearRodRef.current.scale.y = rodLen;
    }
  });

  return (
    <group name="HydraulicPress" position={[0, 0, 0]}>
      {/* Front (+Z) & Rear (-Z) Fixed Hydraulic Cylinder Towers */}
      {[1, -1].map((dir) => (
        <group key={`press-side-${dir}`} position={[0, 0, dir * 1.18]}>
          {/* Floor mounting pedestal */}
          <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 1.12, 0.44]} />
            <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.45} />
          </mesh>
          {/* Yellow safety collar */}
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[1.1, 0.1, 0.48]} />
            <meshStandardMaterial color="#eab308" metalness={0.35} roughness={0.4} />
          </mesh>

          {/* Dual Hydraulic Cylinder Barrels straddling blade slot */}
          {[-0.32, 0.32].map((xOff, idx) => (
            <group key={`cyl-${idx}`} position={[xOff, 1.32, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.13, 0.13, 0.56, 20]} />
                <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.35} />
              </mesh>
              {/* Black end caps */}
              <mesh position={[0, 0, dir * 0.28]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.145, 0.145, 0.06, 20]} />
                <meshStandardMaterial color="#09090b" metalness={0.75} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0, -dir * 0.28]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.145, 0.145, 0.06, 20]} />
                <meshStandardMaterial color="#09090b" metalness={0.75} roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Hydraulic Manifold Block on Front Cylinder for Presostato (I5) */}
      <group position={[0.42, 1.48, 1.24]}>
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.16, 0.22]} />
          <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* Moving Chrome Piston Rods (Front & Rear) */}
      <group ref={frontRodRef} position={[0, 1.32, 0.85]}>
        {[-0.32, 0.32].map((xOff, idx) => (
          <mesh key={`frod-${idx}`} position={[xOff, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 1, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.12} />
          </mesh>
        ))}
      </group>

      <group ref={rearRodRef} position={[0, 1.32, -0.85]}>
        {[-0.32, 0.32].map((xOff, idx) => (
          <mesh key={`rrod-${idx}`} position={[xOff, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 1, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.12} />
          </mesh>
        ))}
      </group>

      {/* Moving Front Jaw Assembly (+Z) with central kerf clearance */}
      <group ref={frontJawRef} position={[0, 1.31, JAW_OPEN_Z]}>
        {[-0.32, 0.32].map((xOff, idx) => (
          <group key={`fjaw-${idx}`} position={[xOff, 0, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.34, 0.46, 0.1]} />
              <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, -0.055]} castShadow>
              <boxGeometry args={[0.3, 0.4, 0.03]} />
              <meshStandardMaterial color="#eab308" metalness={0.45} roughness={0.4} />
            </mesh>
          </group>
        ))}
        {/* Connecting yoke behind blade gap */}
        <mesh position={[0, -0.26, 0.08]} castShadow>
          <boxGeometry args={[0.98, 0.08, 0.16]} />
          <meshStandardMaterial color="#27272a" metalness={0.75} roughness={0.35} />
        </mesh>
      </group>

      {/* Moving Rear Jaw Assembly (-Z) with central kerf clearance */}
      <group ref={rearJawRef} position={[0, 1.31, -JAW_OPEN_Z]}>
        {[-0.32, 0.32].map((xOff, idx) => (
          <group key={`rjaw-${idx}`} position={[xOff, 0, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.34, 0.46, 0.1]} />
              <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.055]} castShadow>
              <boxGeometry args={[0.3, 0.4, 0.03]} />
              <meshStandardMaterial color="#eab308" metalness={0.45} roughness={0.4} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.26, -0.08]} castShadow>
          <boxGeometry args={[0.98, 0.08, 0.16]} />
          <meshStandardMaterial color="#27272a" metalness={0.75} roughness={0.35} />
        </mesh>
      </group>

      <SceneLabel
        anchor={[0, 1.15, 1.38]}
        position={[-0.25, 0.38, 1.88]}
        shortTitle="Prensa"
        title="Prensa Hidráulica"
        badge="Q2/Q7"
        labelMode={labelMode}
      />
    </group>
  );
}
