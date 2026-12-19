import { useCallback, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Grid, Lightformer, OrbitControls } from '@react-three/drei';
import { Camera, RotateCcw, Tag } from 'lucide-react';
import { Conveyor } from './Conveyor';
import { SteelBeam } from './SteelBeam';
import { HydraulicPress } from './HydraulicPress';
import { CuttingHead } from './CuttingHead';
import { CoolantSystem } from './CoolantSystem';
import { Sensors } from './Sensors';
import { StackLightAndCabinet } from './StackLightAndCabinet';
import { PLC_STATES } from '../../hooks/usePlcSimulation';

const CAMERA_PRESETS = {
  iso: { label: 'Isométrica', position: [7.4, 5.1, 8.2], target: [0, 1.35, 0] },
  cut: { label: 'Zona Corte', position: [2.6, 2.7, 3.8], target: [0, 1.45, 0] },
  top: { label: 'Superior', position: [0.01, 9.8, 2.4], target: [0, 1.0, 0] },
};

const LABEL_MODES = [
  { key: 'compact', label: 'Compactas' },
  { key: 'full', label: 'Completas' },
  { key: 'hidden', label: 'Ocultas' },
];

function SafetyPerimeter() {
  return (
    <group position={[0, 0.004, -0.35]}>
      {/* Front & back yellow perimeter lines */}
      <mesh position={[0, 0, 2.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12.2, 0.08]} />
        <meshBasicMaterial color="#ca8a04" transparent opacity={0.65} />
      </mesh>
      <mesh position={[0, 0, -2.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12.2, 0.08]} />
        <meshBasicMaterial color="#ca8a04" transparent opacity={0.65} />
      </mesh>
      {/* Left & right perimeter lines */}
      <mesh position={[-6.06, 0, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.08, 4.88]} />
        <meshBasicMaterial color="#ca8a04" transparent opacity={0.65} />
      </mesh>
      <mesh position={[6.06, 0, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.08, 4.88]} />
        <meshBasicMaterial color="#ca8a04" transparent opacity={0.65} />
      </mesh>
    </group>
  );
}

export function StationScene({ simRef, uiState, labelMode, onChangeLabelMode }) {
  const controlsRef = useRef();
  const activeState = PLC_STATES[uiState.step] || PLC_STATES.E0;

  const setCameraPreset = useCallback((presetKey) => {
    const controls = controlsRef.current;
    const preset = CAMERA_PRESETS[presetKey];
    if (!controls || !preset) return;
    controls.object.position.set(...preset.position);
    controls.target.set(...preset.target);
    controls.update();
  }, []);

  return (
    <div className="relative h-full w-full select-none bg-[#090d14]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_PRESETS.iso.position, fov: 42, near: 0.1, far: 80 }}
      >
        <color attach="background" args={['#090d14']} />
        <fog attach="fog" args={['#090d14', 18, 38]} />

        {/* Industrial Workshop Lighting */}
        <ambientLight intensity={0.35} />
        <hemisphereLight args={['#bae6fd', '#0f172a', 0.45]} />
        <directionalLight
          position={[8, 12, 7]}
          intensity={1.7}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={30}
          shadow-camera-left={-8}
          shadow-camera-right={8}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-7, 6, -5]} intensity={0.65} color="#38bdf8" />
        <pointLight position={[0, 2.8, 1.4]} intensity={0.9} distance={7} color="#fef08a" />

        {/* Procedural Studio/Workshop Reflections without external network HDRI */}
        <Environment resolution={256}>
          <group rotation={[-Math.PI / 3, 0, 0]}>
            <Lightformer form="rect" intensity={2.2} position={[0, 5, -5]} scale={[12, 4, 1]} color="#e0f2fe" />
            <Lightformer form="rect" intensity={1.4} position={[-6, 3, 4]} scale={[6, 3, 1]} color="#38bdf8" />
            <Lightformer form="rect" intensity={1.1} position={[6, 2, 4]} scale={[6, 3, 1]} color="#fde68a" />
          </group>
        </Environment>

        {/* Workshop Floor & Technical Grid */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
          <planeGeometry args={[50, 50]} />
          <meshStandardMaterial color="#0b1018" metalness={0.2} roughness={0.88} />
        </mesh>

        <Grid
          position={[0, 0.001, 0]}
          args={[36, 36]}
          cellSize={0.5}
          cellThickness={0.55}
          cellColor="#1e293b"
          sectionSize={2.5}
          sectionThickness={1.1}
          sectionColor="#0e7490"
          fadeDistance={24}
          fadeStrength={1.2}
          infiniteGrid
        />

        <SafetyPerimeter />

        {/* Automated Beam Cutting Station Assemblies */}
        <Conveyor simRef={simRef} labelMode={labelMode} />
        <SteelBeam simRef={simRef} />
        <HydraulicPress simRef={simRef} labelMode={labelMode} />
        <CuttingHead simRef={simRef} labelMode={labelMode} />
        <CoolantSystem simRef={simRef} labelMode={labelMode} />
        <Sensors simRef={simRef} inputs={uiState.inputs} labelMode={labelMode} />
        <StackLightAndCabinet simRef={simRef} labelMode={labelMode} />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          target={CAMERA_PRESETS.iso.target}
          enableDamping
          dampingFactor={0.06}
          minDistance={3.0}
          maxDistance={22}
          maxPolarAngle={Math.PI / 2 - 0.04}
        />
      </Canvas>

      {/* Top-left 3D Viewport Title Overlay */}
      <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1.5">
        <div className="flex items-center gap-2.5 rounded-lg border border-slate-700/80 bg-slate-950/85 px-3 py-2 shadow-xl backdrop-blur-md">
          <div className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          <div>
            <h1 className="text-xs font-bold uppercase tracking-wider text-slate-100">
              Gemelo Digital 3D · Estación de Corte de Vigas
            </h1>
            <p className="text-[11px] text-slate-400">
              Controlador PLC Zelio Logic (Zelio Soft 2) · Estado:{' '}
              <span className="font-mono font-semibold text-cyan-300">
                {activeState.code} — {activeState.name}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Top-right Viewport Controls (Labels + Camera Presets) */}
      <div className="absolute right-4 top-4 flex flex-wrap items-center justify-end gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/85 p-1 shadow-xl backdrop-blur-md">
          <Camera className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
          {Object.entries(CAMERA_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCameraPreset(key)}
              className="rounded px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-cyan-300"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCameraPreset('iso')}
            title="Restablecer cámara"
            className="rounded p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/85 p-1 shadow-xl backdrop-blur-md">
          <Tag className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
          {LABEL_MODES.map((mode) => {
            const active = labelMode === mode.key;
            return (
              <button
                key={mode.key}
                type="button"
                onClick={() => onChangeLabelMode(mode.key)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-cyan-600/80 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-cyan-300'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-left Orbit Controls Hint */}
      <div className="pointer-events-none absolute bottom-3 left-4 rounded-md border border-slate-800/80 bg-slate-950/75 px-2.5 py-1 text-[11px] text-slate-400 backdrop-blur-sm">
        Click Izq.: Rotar · Rueda: Zoom · Click Der.: Mover
      </div>

      {/* Bottom-right Completed Beams Counter */}
      <div className="pointer-events-none absolute bottom-3 right-4 rounded-md border border-slate-800/80 bg-slate-950/80 px-3 py-1.5 font-mono text-xs text-slate-300 backdrop-blur-sm">
        Vigas cortadas: <span className="font-bold text-emerald-400">{uiState.completedCycles}</span>
      </div>
    </div>
  );
}
