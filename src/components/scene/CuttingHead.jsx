import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneLabel } from './SceneLabel';

const SAW_TOP_Y = 2.66;
const SAW_BOTTOM_Y = 1.54;
const BLADE_RADIUS = 0.66;
const SPARK_COUNT = 34;

function createSawBladeGeometry() {
  const teeth = 28;
  const innerR = BLADE_RADIUS - 0.055;
  const outerR = BLADE_RADIUS;
  const shape = new THREE.Shape();

  for (let i = 0; i < teeth; i += 1) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.55) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.78) / teeth) * Math.PI * 2;
    const x0 = Math.cos(a0) * innerR;
    const y0 = Math.sin(a0) * innerR;
    const x1 = Math.cos(a1) * outerR;
    const y1 = Math.sin(a1) * outerR;
    const x2 = Math.cos(a2) * innerR;
    const y2 = Math.sin(a2) * innerR;

    if (i === 0) {
      shape.moveTo(x0, y0);
    } else {
      shape.lineTo(x0, y0);
    }
    shape.lineTo(x1, y1);
    shape.lineTo(x2, y2);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.09, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geom.translate(0, 0, -0.016);
  return geom;
}

export function CuttingHead({ simRef, labelMode }) {
  const carriageRef = useRef();
  const bladeMeshRef = useRef();
  const pinionRef = useRef();
  const sparksRef = useRef();
  const spinVelocityRef = useRef(0);

  const bladeGeom = useMemo(() => createSawBladeGeometry(), []);

  const sparkSeeds = useMemo(
    () =>
      Array.from({ length: SPARK_COUNT }, (_, i) => ({
        phase: (i / SPARK_COUNT) * Math.PI * 2,
        speed: 1.8 + (i % 7) * 0.45,
        vx: ((i % 5) - 2) * 0.42,
        vy: 0.6 + (i % 4) * 0.55,
        vz: 1.3 + (i % 6) * 0.45,
      })),
    []
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = simRef.current;
    if (!s) return;

    const sawY = SAW_TOP_Y - (SAW_TOP_Y - SAW_BOTTOM_Y) * s.sawPos;
    if (carriageRef.current) {
      carriageRef.current.position.y = sawY;
    }

    if (pinionRef.current) {
      pinionRef.current.rotation.z = s.sawPos * Math.PI * 4.5;
    }

    // Saw motor rotation (Q3) with brief realistic inertia
    const targetSpeed = s.outputs.Q3 ? 28 : 0;
    spinVelocityRef.current += (targetSpeed - spinVelocityRef.current) * Math.min(1, dt * 8);
    if (bladeMeshRef.current && spinVelocityRef.current > 0.02) {
      bladeMeshRef.current.rotation.z -= spinVelocityRef.current * dt;
    }

    // Sparks during active cutting contact
    if (sparksRef.current) {
      const cuttingActive = s.outputs.Q3 && s.outputs.Q5 && s.cutDepth > 0.02 && s.cutDepth < 0.98;
      sparksRef.current.visible = cuttingActive;
      if (cuttingActive) {
        const t = state.clock.elapsedTime;
        const contactY = 1.6 - s.cutDepth * 0.58;
        for (let i = 0; i < SPARK_COUNT; i += 1) {
          const seed = sparkSeeds[i];
          const life = ((t * seed.speed + seed.phase) % 1);
          const px = seed.vx * life * 0.7;
          const py = contactY + seed.vy * life - 1.8 * life * life * 0.45;
          const pz = seed.vz * life * 0.85;
          dummy.position.set(px, py, pz);
          const sc = Math.max(0.01, (1 - life) * 0.036);
          dummy.scale.set(sc * 0.6, sc * 0.6, sc * 2.1);
          dummy.rotation.set(life * 2, 0, seed.vx);
          dummy.updateMatrix();
          sparksRef.current.setMatrixAt(i, dummy.matrix);
        }
        sparksRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  // Procedural rack teeth along gantry vertical track
  const rackTeeth = useMemo(() => Array.from({ length: 24 }, (_, i) => 1.45 + i * 0.115), []);

  return (
    <group name="CuttingHead">
      {/* Fixed Heavy Gantry Column behind conveyor (z = -2.02) */}
      <group position={[0, 0, -2.02]}>
        {/* Bolted baseplate */}
        <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
          <boxGeometry args={[1.35, 0.08, 0.85]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.35} />
        </mesh>

        {/* Main vertical steel tower */}
        <mesh position={[0, 2.25, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 4.4, 0.44]} />
          <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.42} />
        </mesh>

        {/* Top gantry cap */}
        <mesh position={[0, 4.48, 0.06]} castShadow>
          <boxGeometry args={[1.05, 0.14, 0.68]} />
          <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.4} />
        </mesh>

        {/* Twin Chrome Linear Guide Rods */}
        {[-0.3, 0.3].map((xPos, idx) => (
          <mesh key={`guide-rod-${idx}`} position={[xPos, 2.35, 0.23]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 3.8, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.12} />
          </mesh>
        ))}

        {/* Vertical Toothed Rack (Cremallera) */}
        <group position={[0, 0, 0.22]}>
          <mesh position={[0, 2.75, -0.03]} castShadow>
            <boxGeometry args={[0.14, 3.0, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.3} />
          </mesh>
          {rackTeeth.map((yPos, idx) => (
            <mesh key={`tooth-${idx}`} position={[0, yPos, 0.02]}>
              <boxGeometry args={[0.14, 0.05, 0.05]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Moving Vertical Carriage + Cantilever Saw Head */}
      <group ref={carriageRef} position={[0, SAW_TOP_Y, 0]}>
        {/* Rear sliding carriage block on gantry guides */}
        <mesh position={[0, 0.28, -1.72]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.72, 0.34]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
        </mesh>

        {/* Pinion gear engaging vertical rack */}
        <mesh ref={pinionRef} position={[0, 0.28, -1.55]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.16, 14]} />
          <meshStandardMaterial color="#eab308" metalness={0.5} roughness={0.35} />
        </mesh>

        {/* Forward Cantilever Arm reaching cutting plane at z = 0 */}
        <mesh position={[0, 0.32, -0.82]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.36, 1.65]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.38} />
        </mesh>

        {/* Saw Spindle Motor Housing */}
        <group position={[0.36, 0.04, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.48, 24]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.35} />
          </mesh>
          {/* Cooling fins / yellow stripe */}
          <mesh position={[0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.08, 24]} />
            <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>

        {/* Protective Upper Blade Guard (Safety Yellow) */}
        <mesh position={[0, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.72, 0.72, 0.13, 28, 1, false, -Math.PI * 0.1, Math.PI * 1.2]} />
          <meshStandardMaterial color="#eab308" metalness={0.35} roughness={0.42} side={THREE.DoubleSide} />
        </mesh>

        {/* Circular Toothed Saw Blade aligned in Y-Z plane (cuts across X) */}
        <group rotation={[0, Math.PI / 2, 0]}>
          <mesh ref={bladeMeshRef} geometry={bladeGeom} castShadow receiveShadow>
            <meshStandardMaterial color="#cbd5e1" metalness={0.94} roughness={0.16} />
          </mesh>
          {/* Central arbor flange */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.06, 20]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* Cutting Sparks InstancedMesh */}
      <instancedMesh ref={sparksRef} args={[null, null, SPARK_COUNT]} visible={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#fb923c" />
      </instancedMesh>

      <SceneLabel
        anchor={[0, 4.48, -1.96]}
        position={[0.85, 4.98, -1.96]}
        shortTitle="Sierra"
        title="Sierra y Cremallera"
        badge="Q3/Q5/Q6"
        labelMode={labelMode}
      />
    </group>
  );
}
