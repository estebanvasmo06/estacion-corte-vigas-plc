import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneLabel } from './SceneLabel';

const DROPLET_COUNT = 110;

export function CoolantSystem({ simRef, labelMode }) {
  const dropletsRef = useRef();
  const nozzleLedRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const seeds = useMemo(
    () =>
      Array.from({ length: DROPLET_COUNT }, (_, i) => ({
        offset: (i / DROPLET_COUNT),
        speed: 1.45 + (i % 5) * 0.18,
        spreadX: ((i % 7) - 3) * 0.025,
        spreadZ: (((i * 3) % 7) - 3) * 0.028,
        splashPhase: (i % 11) / 11,
      })),
    []
  );

  useFrame((state) => {
    const q4Active = Boolean(simRef.current?.outputs?.Q4);

    if (nozzleLedRef.current) {
      nozzleLedRef.current.emissive.setHex(q4Active ? 0x06b6d4 : 0x1e293b);
      nozzleLedRef.current.emissiveIntensity = q4Active ? 2.5 : 0.2;
    }

    if (dropletsRef.current) {
      dropletsRef.current.visible = q4Active;
      if (q4Active) {
        const t = state.clock.elapsedTime;
        const start = new THREE.Vector3(-0.46, 2.02, 0.56);
        const target = new THREE.Vector3(-0.02, 1.32, 0.02);

        for (let i = 0; i < DROPLET_COUNT; i += 1) {
          const seed = seeds[i];
          const p = (t * seed.speed + seed.offset) % 1;

          if (p < 0.72) {
            // Jet stream from nozzle to cutting kerf
            const u = p / 0.72;
            const x = THREE.MathUtils.lerp(start.x, target.x, u) + seed.spreadX * u;
            const y = THREE.MathUtils.lerp(start.y, target.y, u) - 0.12 * u * u;
            const z = THREE.MathUtils.lerp(start.z, target.z, u) + seed.spreadZ * u;
            dummy.position.set(x, y, z);
            dummy.scale.set(0.022, 0.055, 0.022);
            dummy.rotation.set(0.6, 0, -0.5);
          } else {
            // Mist & splash at the kerf
            const u = (p - 0.72) / 0.28;
            const angle = seed.splashPhase * Math.PI * 2;
            const rad = u * 0.34;
            dummy.position.set(
              target.x + Math.cos(angle) * rad * 0.65,
              target.y - u * 0.35 + Math.sin(u * Math.PI) * 0.1,
              target.z + Math.sin(angle) * rad
            );
            const sc = Math.max(0.008, (1 - u) * 0.032);
            dummy.scale.set(sc, sc, sc);
            dummy.rotation.set(0, 0, 0);
          }

          dummy.updateMatrix();
          dropletsRef.current.setMatrixAt(i, dummy.matrix);
        }
        dropletsRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group name="CoolantSystem">
      {/* Coolant Tank & Pump Skid behind left side */}
      <group position={[-1.45, 0.35, -1.65]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.7, 0.56]} />
          <meshStandardMaterial color="#0e7490" metalness={0.55} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <boxGeometry args={[0.76, 0.06, 0.6]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>

      {/* Supply Arm & Articulated Nozzle pointing at cut zone */}
      <group position={[-0.62, 2.08, 0.72]}>
        {/* Mounting bracket */}
        <mesh position={[-0.22, 0.08, -0.15]} castShadow>
          <boxGeometry args={[0.45, 0.08, 0.08]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.35} />
        </mesh>
        {/* Brass/Cyan Nozzle Body angled toward [0, 1.32, 0] */}
        <group position={[0.1, -0.02, -0.12]} rotation={[0.55, 0.25, -0.75]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.045, 0.03, 0.26, 14]} />
            <meshStandardMaterial color="#0284c7" metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.16, 0]}>
            <cylinderGeometry args={[0.022, 0.015, 0.09, 12]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
        {/* Valve status LED */}
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial
            ref={nozzleLedRef}
            color="#22d3ee"
            emissive="#1e293b"
            emissiveIntensity={0.2}
          />
        </mesh>
      </group>

      {/* Animated Cyan Coolant Spray Particles */}
      <instancedMesh ref={dropletsRef} args={[null, null, DROPLET_COUNT]} visible={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.82} />
      </instancedMesh>

      <SceneLabel
        anchor={[-0.62, 2.08, 0.72]}
        position={[-1.62, 2.78, 0.82]}
        shortTitle="Refrigerante"
        title="Lubricación / Refrigerante"
        badge="Q4"
        labelMode={labelMode}
      />
    </group>
  );
}
