import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

const HALF_LEN = 1.35;
const BEAM_HEIGHT = 0.6;
const FLANGE_THICK = 0.085;
const FLANGE_WIDTH = 0.58;
const WEB_THICK = 0.09;
const WEB_HEIGHT = BEAM_HEIGHT - FLANGE_THICK * 2;
const BEAM_BASE_Y = 1.0; // Rests flush on top of rollers (y = 1.0)

function HBeamHalf({ length, xCenter, showFreshCutSide, opacity = 1 }) {
  const transparent = opacity < 1;
  const freshCutX = showFreshCutSide === 'right' ? length / 2 + 0.002 : -length / 2 - 0.002;

  return (
    <group position={[xCenter, 0, 0]}>
      {/* Bottom flange */}
      <mesh position={[0, BEAM_BASE_Y + FLANGE_THICK / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, FLANGE_THICK, FLANGE_WIDTH]} />
        <meshStandardMaterial
          color="#94a3b8"
          metalness={0.82}
          roughness={0.3}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      {/* Top flange */}
      <mesh position={[0, BEAM_BASE_Y + BEAM_HEIGHT - FLANGE_THICK / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, FLANGE_THICK, FLANGE_WIDTH]} />
        <meshStandardMaterial
          color="#94a3b8"
          metalness={0.82}
          roughness={0.3}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      {/* Central Web */}
      <mesh position={[0, BEAM_BASE_Y + BEAM_HEIGHT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, WEB_HEIGHT, WEB_THICK]} />
        <meshStandardMaterial
          color="#64748b"
          metalness={0.82}
          roughness={0.36}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      {/* Bright machined face on the freshly cut end */}
      {showFreshCutSide && (
        <group position={[freshCutX, 0, 0]}>
          <mesh position={[0, BEAM_BASE_Y + FLANGE_THICK / 2, 0]}>
            <boxGeometry args={[0.006, FLANGE_THICK * 0.96, FLANGE_WIDTH * 0.98]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
          </mesh>
          <mesh position={[0, BEAM_BASE_Y + BEAM_HEIGHT - FLANGE_THICK / 2, 0]}>
            <boxGeometry args={[0.006, FLANGE_THICK * 0.96, FLANGE_WIDTH * 0.98]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
          </mesh>
          <mesh position={[0, BEAM_BASE_Y + BEAM_HEIGHT / 2, 0]}>
            <boxGeometry args={[0.006, WEB_HEIGHT, WEB_THICK * 0.96]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.16} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function SteelBeam({ simRef }) {
  const activeGroupRef = useRef();
  const leftHalfRef = useRef();
  const rightHalfRef = useRef();
  const kerfMeshRef = useRef();
  const exitingGroupRef = useRef();
  const exitingLeftRef = useRef();
  const exitingRightRef = useRef();

  useFrame(() => {
    const s = simRef.current;
    if (!s) return;

    if (activeGroupRef.current) {
      activeGroupRef.current.visible = s.beamPresent;
      if (s.beamPresent) {
        activeGroupRef.current.position.x = s.beamX;

        const sep = s.isCutComplete ? s.cutSeparation : 0;
        if (leftHalfRef.current) {
          leftHalfRef.current.position.x = -sep / 2;
        }
        if (rightHalfRef.current) {
          rightHalfRef.current.position.x = sep / 2;
        }

        // Progressive dark kerf groove during E3 cut before separation
        if (kerfMeshRef.current) {
          const showKerf = s.cutDepth > 0.01 && !s.isCutComplete;
          kerfMeshRef.current.visible = showKerf;
          if (showKerf) {
            const h = Math.max(0.01, s.cutDepth * BEAM_HEIGHT);
            kerfMeshRef.current.scale.y = h;
            kerfMeshRef.current.position.y = BEAM_BASE_Y + BEAM_HEIGHT - h / 2;
          }
        }
      }
    }

    if (exitingGroupRef.current) {
      const eb = s.exitingBeam;
      exitingGroupRef.current.visible = Boolean(eb);
      if (eb) {
        exitingGroupRef.current.position.x = eb.x;
        const fadeScale = Math.max(0.05, 1 - Math.max(0, eb.timer - 0.35) / 0.5);
        exitingGroupRef.current.scale.setScalar(fadeScale);
        if (exitingLeftRef.current) {
          exitingLeftRef.current.position.x = -eb.separation / 2;
        }
        if (exitingRightRef.current) {
          exitingRightRef.current.position.x = eb.separation / 2;
        }
      }
    }
  });

  return (
    <group name="SteelBeamSystem">
      {/* Main active beam on conveyor */}
      <group ref={activeGroupRef} visible={false}>
        <group ref={leftHalfRef}>
          <HBeamHalf length={HALF_LEN} xCenter={-HALF_LEN / 2} showFreshCutSide="right" />
        </group>
        <group ref={rightHalfRef}>
          <HBeamHalf length={HALF_LEN} xCenter={HALF_LEN / 2} showFreshCutSide="left" />
        </group>

        {/* Active cut kerf indicator during E3 */}
        <mesh ref={kerfMeshRef} position={[0, BEAM_BASE_Y + BEAM_HEIGHT / 2, 0]} visible={false}>
          <boxGeometry args={[0.048, 1, FLANGE_WIDTH + 0.01]} />
          <meshStandardMaterial color="#090d14" emissive="#ea580c" emissiveIntensity={0.75} />
        </mesh>
      </group>

      {/* Evacuating cut beam sliding off exit end after I7 */}
      <group ref={exitingGroupRef} visible={false}>
        <group ref={exitingLeftRef}>
          <HBeamHalf length={HALF_LEN} xCenter={-HALF_LEN / 2} showFreshCutSide="right" />
        </group>
        <group ref={exitingRightRef}>
          <HBeamHalf length={HALF_LEN} xCenter={HALF_LEN / 2} showFreshCutSide="left" />
        </group>
      </group>
    </group>
  );
}
