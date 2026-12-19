import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './SceneLabel';

const SENSOR_CONFIGS = [
  {
    id: 'I3',
    shortTitle: 'I3 · Entrada',
    title: 'I3: Sensor Entrada',
    position: [-3.6, 1.25, 0.88],
    labelOffset: [0, 0.72, 0.18],
    hasBeam: true,
    mountHeight: 1.25,
  },
  {
    id: 'I4',
    shortTitle: 'I4 · Corte',
    title: 'I4: Final Carrera Corte',
    position: [0.36, 1.15, 0.84],
    labelOffset: [0.95, -0.08, 0.32],
    hasBeam: false,
    mountHeight: 1.15,
  },
  {
    id: 'I5',
    shortTitle: 'I5 · Presostato',
    title: 'I5: Presostato Prensa',
    position: [0.42, 1.62, 1.24],
    labelOffset: [0.98, 0.42, 0.34],
    hasBeam: false,
    mountHeight: 0,
  },
  {
    id: 'I6',
    shortTitle: 'I6 · Tope Sup.',
    title: 'I6: Final Carrera Sup.',
    position: [-0.52, 3.62, -1.78],
    labelOffset: [-1.15, 0.14, 0.0],
    hasBeam: false,
    mountHeight: 0,
  },
  {
    id: 'I7',
    shortTitle: 'I7 · Salida',
    title: 'I7: Sensor Salida',
    position: [3.6, 1.25, 0.88],
    labelOffset: [0, 0.72, 0.18],
    hasBeam: true,
    mountHeight: 1.25,
  },
];

function IndustrialSensor({ config, simRef, active, labelMode }) {
  const ledMatRef = useRef();
  const beamMatRef = useRef();

  useFrame(() => {
    const isOn = Boolean(simRef.current?.inputs?.[config.id]);
    if (ledMatRef.current) {
      ledMatRef.current.color.setHex(isOn ? 0x22c55e : 0xef4444);
      ledMatRef.current.emissive.setHex(isOn ? 0x22c55e : 0xef4444);
      ledMatRef.current.emissiveIntensity = isOn ? 2.6 : 1.1;
    }
    if (beamMatRef.current) {
      beamMatRef.current.color.setHex(isOn ? 0x22c55e : 0xf43f5e);
      beamMatRef.current.opacity = isOn ? 0.55 : 0.25;
    }
  });

  const [x, y, z] = config.position;
  const [lx, ly, lz] = config.labelOffset;

  return (
    <group position={[x, y, z]}>
      {/* Post down to floor for rail-side optical sensors */}
      {config.mountHeight > 0 && (
        <mesh position={[0, -config.mountHeight / 2, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.032, config.mountHeight, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.35} />
        </mesh>
      )}

      {/* Sensor Housing */}
      <mesh castShadow>
        <boxGeometry args={[0.14, 0.14, 0.14]} />
        <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.35} />
      </mesh>

      {/* Industrial yellow sensor collar */}
      <mesh position={[0, 0, -0.05]}>
        <boxGeometry args={[0.11, 0.11, 0.08]} />
        <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.4} />
      </mesh>

      {/* Bright Indicator LED Dome */}
      <mesh position={[0, 0.09, 0]}>
        <sphereGeometry args={[0.058, 14, 14]} />
        <meshStandardMaterial
          ref={ledMatRef}
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={1.1}
        />
      </mesh>

      {/* Subtle Optical Laser Line across Conveyor for I3 / I7 */}
      {config.hasBeam && (
        <mesh position={[0, 0, -0.88]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 1.65, 8]} />
          <meshBasicMaterial ref={beamMatRef} color="#f43f5e" transparent opacity={0.25} />
        </mesh>
      )}

      <SceneLabel
        anchor={[0, 0.12, 0]}
        position={[lx, ly, lz]}
        shortTitle={config.shortTitle}
        title={config.title}
        badge={active ? '1' : '0'}
        active={active}
        labelMode={labelMode}
      />
    </group>
  );
}

export function Sensors({ simRef, inputs, labelMode }) {
  return (
    <group name="Sensors">
      {SENSOR_CONFIGS.map((cfg) => (
        <IndustrialSensor
          key={cfg.id}
          config={cfg}
          simRef={simRef}
          active={Boolean(inputs?.[cfg.id])}
          labelMode={labelMode}
        />
      ))}
    </group>
  );
}
