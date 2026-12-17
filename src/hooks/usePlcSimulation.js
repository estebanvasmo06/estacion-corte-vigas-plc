import { useCallback, useEffect, useRef, useState } from 'react';

export const PLC_STATES = {
  E0: {
    code: 'E0',
    name: 'Reposo',
    description: 'Sistema en espera. Todas las salidas en 0 y sierra en tope superior (I6=1).',
    badgeClass: 'bg-slate-700/80 text-slate-200 border-slate-600',
    accentColor: '#94a3b8',
  },
  E1: {
    code: 'E1',
    name: 'Transporte a Corte',
    description: 'Banda activa (Q1=1). Trasladando viga hasta el final de carrera de corte (I4=1).',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50',
    accentColor: '#22d3ee',
  },
  E2: {
    code: 'E2',
    name: 'Prensado Hidráulico',
    description: 'Cerrando mordazas laterales (Q2=1) hasta activar presostato hidráulico (I5=1).',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
    accentColor: '#f59e0b',
  },
  E3: {
    code: 'E3',
    name: 'Corte y Lubricación',
    description: 'Sierra girando (Q3=1), refrigerante activo (Q4=1) y bajada de cremallera (Q5=1) durante T1.',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
    accentColor: '#fb923c',
  },
  E4: {
    code: 'E4',
    name: 'Subida de Sierra',
    description: 'Prensa reteniendo viga (Q2=1) y elevando cabezal de corte (Q6=1) hasta I6=1.',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/50',
    accentColor: '#38bdf8',
  },
  E5: {
    code: 'E5',
    name: 'Liberación de Prensa',
    description: 'Abriendo mordazas hidráulicas (Q7=1) durante temporizador T2 (3s) hasta I5=0.',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50',
    accentColor: '#818cf8',
  },
  E6: {
    code: 'E6',
    name: 'Evacuación',
    description: 'Banda activa (Q1=1). Evacuando viga cortada hacia sensor de salida (I7=1).',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
    accentColor: '#34d399',
  },
};

export const INPUT_DEFS = [
  { id: 'I1', label: 'Inicio de Ciclo' },
  { id: 'I2', label: 'Paro Emergencia' },
  { id: 'I3', label: 'Sensor Entrada' },
  { id: 'I4', label: 'Final Carrera Corte' },
  { id: 'I5', label: 'Presostato Prensa' },
  { id: 'I6', label: 'Final Carrera Sup.' },
  { id: 'I7', label: 'Sensor Salida' },
];

export const OUTPUT_DEFS = [
  { id: 'Q1', label: 'Banda Transportadora' },
  { id: 'Q2', label: 'Cerrar Prensa' },
  { id: 'Q3', label: 'Motor Sierra' },
  { id: 'Q4', label: 'Bomba Refrigerante' },
  { id: 'Q5', label: 'Bajar Cremallera' },
  { id: 'Q6', label: 'Subir Cremallera' },
  { id: 'Q7', label: 'Abrir Prensa' },
];

export const ENTRY_X = -3.6;
export const CUT_X = 0.0;
export const EXIT_X = 3.6;

const CONVEYOR_SPEED = 1.45;
const CLAMP_SPEED = 0.65;
const SAW_RETURN_SPEED = 0.52;
const T2_DURATION = 3.0;
const EXIT_ANIM_DURATION = 0.85;

function createZeroOutputs() {
  return {
    Q1: false,
    Q2: false,
    Q3: false,
    Q4: false,
    Q5: false,
    Q6: false,
    Q7: false,
  };
}

function createInitialSimState() {
  return {
    step: 'E0',
    speedMode: '6x',
    inputs: {
      I1: false,
      I2: false,
      I3: false,
      I4: false,
      I5: false,
      I6: true,
      I7: false,
    },
    outputs: createZeroOutputs(),
    t1Progress: 0, // normalized 0..1
    t1Elapsed: 0,
    t1Target: 10,
    t2Elapsed: 0,
    t2Target: T2_DURATION,
    // Mechanical state read at 60fps by 3D scene components
    beamPresent: false,
    beamX: ENTRY_X,
    cutDepth: 0, // 0..1
    cutSeparation: 0, // 0..0.44
    isCutComplete: false,
    exitingBeam: null, // { x, separation, timer }
    clampPos: 0, // 0 = open, 1 = clamped
    sawPos: 0, // 0 = top (I6=1), 1 = bottom cut
    // Internal timers & flags
    i1PulseRemaining: 0,
    i7PulseRemaining: 0,
    isResetting: false,
    completedCycles: 0,
  };
}

function computeNeedsMechanicalReset(s) {
  if (s.step !== 'E0' || s.isResetting) return false;
  const sawOutOfHome = s.sawPos > 0.01;
  const clampOutOfHome = s.clampPos > 0.01;
  const beamOutOfHome =
    s.beamPresent &&
    (Math.abs(s.beamX - ENTRY_X) > 0.08 || s.cutDepth > 0.01 || s.isCutComplete);
  return sawOutOfHome || clampOutOfHome || beamOutOfHome;
}

function buildUiSnapshot(s) {
  return {
    step: s.step,
    speedMode: s.speedMode,
    inputs: { ...s.inputs },
    outputs: { ...s.outputs },
    t1Elapsed: s.t1Elapsed,
    t1Target: s.t1Target,
    t2Elapsed: s.t2Elapsed,
    t2Target: s.t2Target,
    beamPresent: s.beamPresent,
    isCutComplete: s.isCutComplete,
    isResetting: s.isResetting,
    needsMechanicalReset: computeNeedsMechanicalReset(s),
    completedCycles: s.completedCycles,
    sawPos: s.sawPos,
    clampPos: s.clampPos,
  };
}

export function usePlcSimulation() {
  const simRef = useRef(createInitialSimState());
  const [uiState, setUiState] = useState(() => buildUiSnapshot(simRef.current));
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const feedbackTimerRef = useRef(null);

  const showFeedback = useCallback((text, tone = 'info') => {
    setFeedbackMessage({ text, tone });
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setFeedbackMessage(null);
    }, 3600);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const s = simRef.current;
      const prevStep = s.step;
      const prevOutputsKey = `${s.outputs.Q1}${s.outputs.Q2}${s.outputs.Q3}${s.outputs.Q4}${s.outputs.Q5}${s.outputs.Q6}${s.outputs.Q7}`;
      const prevInputsKey = `${s.inputs.I1}${s.inputs.I2}${s.inputs.I3}${s.inputs.I4}${s.inputs.I5}${s.inputs.I6}${s.inputs.I7}`;

      // Momentary pulse timers for I1 (start button) and I7 (exit sensor)
      if (s.i1PulseRemaining > 0) {
        s.i1PulseRemaining = Math.max(0, s.i1PulseRemaining - dt);
        s.inputs.I1 = s.i1PulseRemaining > 0;
      }

      if (s.i7PulseRemaining > 0) {
        s.i7PulseRemaining = Math.max(0, s.i7PulseRemaining - dt);
        s.inputs.I7 = s.i7PulseRemaining > 0;
      }

      // Slide-off animation for evacuated beam after hitting I7
      if (s.exitingBeam) {
        s.exitingBeam.timer += dt;
        s.exitingBeam.x += CONVEYOR_SPEED * 1.15 * dt;
        if (s.exitingBeam.timer >= EXIT_ANIM_DURATION) {
          s.exitingBeam = null;
        }
      }

      // Keep t1Target aligned with speedMode
      s.t1Target = s.speedMode === '1x' ? 60 : 10;
      s.t1Elapsed = s.t1Progress * s.t1Target;

      // Emergency stop guard (I2 = 1): immediate halt in any state
      if (s.inputs.I2) {
        s.outputs = createZeroOutputs();
        s.t1Progress = 0;
        s.t1Elapsed = 0;
        s.t2Elapsed = 0;
        s.isResetting = false;
        s.step = 'E0';
      } else if (s.isResetting && s.step === 'E0') {
        // Mechanical Reset sequence (non-PLC manual homing after E-stop)
        s.outputs = createZeroOutputs();
        if (s.sawPos > 0) {
          s.sawPos = Math.max(0, s.sawPos - SAW_RETURN_SPEED * 1.4 * dt);
        }
        if (s.clampPos > 0) {
          s.clampPos = Math.max(0, s.clampPos - CLAMP_SPEED * 1.4 * dt);
        }
        s.inputs.I6 = s.sawPos <= 0.01;
        s.inputs.I5 = s.clampPos >= 0.99;

        if (s.sawPos <= 0.01 && s.clampPos <= 0.01) {
          s.sawPos = 0;
          s.clampPos = 0;
          s.inputs.I6 = true;
          s.inputs.I5 = false;
          s.inputs.I4 = false;
          s.inputs.I3 = false;
          s.beamPresent = false;
          s.beamX = ENTRY_X;
          s.cutDepth = 0;
          s.cutSeparation = 0;
          s.isCutComplete = false;
          s.isResetting = false;
        }
      } else {
        // Exact PLC State Machine E0 -> E6
        switch (s.step) {
          case 'E0': {
            s.outputs = createZeroOutputs();
            s.inputs.I6 = s.sawPos <= 0.01;
            s.inputs.I3 = s.beamPresent && s.beamX >= ENTRY_X - 0.6 && s.beamX <= -2.85;
            s.inputs.I4 = s.beamPresent && Math.abs(s.beamX - CUT_X) <= 0.08;
            break;
          }

          case 'E1': {
            // Transporte a corte: Q1=1
            s.outputs = {
              Q1: true,
              Q2: false,
              Q3: false,
              Q4: false,
              Q5: false,
              Q6: false,
              Q7: false,
            };
            s.beamX = Math.min(CUT_X, s.beamX + CONVEYOR_SPEED * dt);
            s.inputs.I3 = s.beamX <= -2.85;
            s.inputs.I4 = Math.abs(s.beamX - CUT_X) <= 0.06;

            if (s.beamX >= CUT_X - 0.001) {
              s.beamX = CUT_X;
              s.inputs.I3 = false;
              s.inputs.I4 = true;
              // Transition E1 -> E2
              s.step = 'E2';
              s.outputs = {
                Q1: false,
                Q2: true,
                Q3: false,
                Q4: false,
                Q5: false,
                Q6: false,
                Q7: false,
              };
            }
            break;
          }

          case 'E2': {
            // Prensado hidráulico: Q1=0, Q2=1
            s.outputs = {
              Q1: false,
              Q2: true,
              Q3: false,
              Q4: false,
              Q5: false,
              Q6: false,
              Q7: false,
            };
            s.clampPos = Math.min(1, s.clampPos + CLAMP_SPEED * dt);
            if (s.clampPos >= 0.999) {
              s.clampPos = 1;
              s.inputs.I5 = true;
              // Transition E2 -> E3
              s.step = 'E3';
              s.t1Progress = 0;
              s.t1Elapsed = 0;
              s.outputs = {
                Q1: false,
                Q2: true,
                Q3: true,
                Q4: true,
                Q5: true,
                Q6: false,
                Q7: false,
              };
            }
            break;
          }

          case 'E3': {
            // Corte y lubricación: Q2=1, Q3=1, Q4=1, Q5=1
            s.outputs = {
              Q1: false,
              Q2: true,
              Q3: true,
              Q4: true,
              Q5: true,
              Q6: false,
              Q7: false,
            };
            s.t1Progress = Math.min(1, s.t1Progress + dt / s.t1Target);
            s.t1Elapsed = s.t1Progress * s.t1Target;
            s.sawPos = s.t1Progress;
            // As soon as rack begins lowering, I6 deactivates
            if (s.sawPos > 0.01) {
              s.inputs.I6 = false;
            }
            s.cutDepth = Math.min(1, Math.max(0, (s.sawPos - 0.16) / 0.74));

            if (s.t1Progress >= 1) {
              s.t1Progress = 1;
              s.t1Elapsed = s.t1Target;
              s.sawPos = 1;
              s.cutDepth = 1;
              s.isCutComplete = true;
              // Transition E3 -> E4
              s.step = 'E4';
              s.outputs = {
                Q1: false,
                Q2: true,
                Q3: false,
                Q4: false,
                Q5: false,
                Q6: true,
                Q7: false,
              };
            }
            break;
          }

          case 'E4': {
            // Subida de sierra: Q3=0, Q4=0, Q5=0, Q2=1, Q6=1
            s.outputs = {
              Q1: false,
              Q2: true,
              Q3: false,
              Q4: false,
              Q5: false,
              Q6: true,
              Q7: false,
            };
            s.sawPos = Math.max(0, s.sawPos - SAW_RETURN_SPEED * dt);
            if (s.sawPos <= 0.01) {
              s.sawPos = 0;
              s.inputs.I6 = true;
              // Transition E4 -> E5
              s.step = 'E5';
              s.t2Elapsed = 0;
              s.outputs = {
                Q1: false,
                Q2: false,
                Q3: false,
                Q4: false,
                Q5: false,
                Q6: false,
                Q7: true,
              };
            }
            break;
          }

          case 'E5': {
            // Liberación de prensa: Q6=0, Q2=0, Q7=1, T2=3s
            s.outputs = {
              Q1: false,
              Q2: false,
              Q3: false,
              Q4: false,
              Q5: false,
              Q6: false,
              Q7: true,
            };
            s.t2Elapsed = Math.min(T2_DURATION, s.t2Elapsed + dt);
            s.clampPos = Math.max(0, 1 - s.t2Elapsed / T2_DURATION);

            if (s.t2Elapsed >= T2_DURATION) {
              s.t2Elapsed = T2_DURATION;
              s.clampPos = 0;
              s.inputs.I5 = false;
              // Transition E5 -> E6
              s.step = 'E6';
              s.outputs = {
                Q1: true,
                Q2: false,
                Q3: false,
                Q4: false,
                Q5: false,
                Q6: false,
                Q7: false,
              };
            }
            break;
          }

          case 'E6': {
            // Evacuación: Q7=0, Q1=1
            s.outputs = {
              Q1: true,
              Q2: false,
              Q3: false,
              Q4: false,
              Q5: false,
              Q6: false,
              Q7: false,
            };
            s.beamX = Math.min(EXIT_X, s.beamX + CONVEYOR_SPEED * dt);
            s.cutSeparation = Math.min(0.46, Math.max(0, (s.beamX - 0.15) * 0.22));
            s.inputs.I4 = Math.abs(s.beamX - CUT_X) <= 0.08;

            if (s.beamX >= EXIT_X - 0.001) {
              s.inputs.I4 = false;
              s.inputs.I7 = true;
              s.i7PulseRemaining = EXIT_ANIM_DURATION;
              // Hand off beam to exit slide-off animation so scene clears cleanly
              s.exitingBeam = {
                x: EXIT_X,
                separation: s.cutSeparation,
                timer: 0,
              };
              s.beamPresent = false;
              s.beamX = ENTRY_X;
              s.cutDepth = 0;
              s.cutSeparation = 0;
              s.isCutComplete = false;
              s.t1Progress = 0;
              s.t1Elapsed = 0;
              s.t2Elapsed = 0;
              s.completedCycles += 1;
              // Turn off Q1 and return to E0
              s.outputs = createZeroOutputs();
              s.step = 'E0';
            }
            break;
          }

          default:
            break;
        }
      }

      const nextOutputsKey = `${s.outputs.Q1}${s.outputs.Q2}${s.outputs.Q3}${s.outputs.Q4}${s.outputs.Q5}${s.outputs.Q6}${s.outputs.Q7}`;
      const nextInputsKey = `${s.inputs.I1}${s.inputs.I2}${s.inputs.I3}${s.inputs.I4}${s.inputs.I5}${s.inputs.I6}${s.inputs.I7}`;

      const stateChanged =
        prevStep !== s.step ||
        prevOutputsKey !== nextOutputsKey ||
        prevInputsKey !== nextInputsKey;

      // Sync React HMI state on transitions or ~20fps during active timers/resets
      if (stateChanged || now - lastUiSync >= 50) {
        lastUiSync = now;
        setUiState(buildUiSnapshot(s));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const loadBeam = useCallback(() => {
    const s = simRef.current;
    if (s.inputs.I2) {
      showFeedback('Libere el Paro de Emergencia (I2) antes de cargar una viga.', 'error');
      return;
    }
    if (s.step !== 'E0') {
      showFeedback('Espere a que termine el ciclo actual (E0) para cargar otra viga.', 'warning');
      return;
    }
    if (s.isResetting || computeNeedsMechanicalReset(s)) {
      showFeedback('Ejecute Reset Mecánico para llevar sierra y prensa a reposo.', 'warning');
      return;
    }
    if (s.beamPresent) {
      showFeedback('Ya hay una viga cargada en la zona de entrada (I3=1).', 'info');
      return;
    }

    s.beamPresent = true;
    s.beamX = ENTRY_X;
    s.cutDepth = 0;
    s.cutSeparation = 0;
    s.isCutComplete = false;
    s.inputs.I3 = true;
    s.inputs.I4 = false;
    setUiState(buildUiSnapshot(s));
    showFeedback('Viga H cargada en entrada (I3=1). Pulse Inicio de Ciclo (I1).', 'success');
  }, [showFeedback]);

  const startCycle = useCallback(() => {
    const s = simRef.current;
    s.inputs.I1 = true;
    s.i1PulseRemaining = 0.35;

    if (s.inputs.I2) {
      setUiState(buildUiSnapshot(s));
      showFeedback('Paro de Emergencia activo (I2=1). Desenclave antes de iniciar.', 'error');
      return;
    }
    if (s.step !== 'E0') {
      setUiState(buildUiSnapshot(s));
      showFeedback(`Ciclo ya en ejecución (${s.step}).`, 'info');
      return;
    }
    if (s.isResetting || computeNeedsMechanicalReset(s)) {
      setUiState(buildUiSnapshot(s));
      showFeedback('Sierra o prensa fuera de reposo. Pulse Reset Mecánico primero.', 'warning');
      return;
    }

    // Exact E0 -> E1 permissive check: I1=1, I3=1, I4=0, I6=1, I2=0
    const canStart =
      s.inputs.I1 &&
      s.inputs.I3 &&
      !s.inputs.I4 &&
      s.inputs.I6 &&
      !s.inputs.I2;

    if (!canStart) {
      setUiState(buildUiSnapshot(s));
      if (!s.inputs.I3) {
        showFeedback('Falta viga en entrada (I3=0). Pulse "Cargar Viga (I3)".', 'warning');
      } else if (!s.inputs.I6) {
        showFeedback('Sierra no está en tope superior (I6=0). Ejecute Reset Mecánico.', 'warning');
      } else if (s.inputs.I4) {
        showFeedback('Zona de corte ocupada (I4=1). Ejecute Reset Mecánico.', 'warning');
      }
      return;
    }

    s.step = 'E1';
    s.outputs = {
      Q1: true,
      Q2: false,
      Q3: false,
      Q4: false,
      Q5: false,
      Q6: false,
      Q7: false,
    };
    setUiState(buildUiSnapshot(s));
    showFeedback('Ciclo automático iniciado: E1 Transporte a Corte.', 'success');
  }, [showFeedback]);

  const toggleEmergencyStop = useCallback(() => {
    const s = simRef.current;
    const nextEStop = !s.inputs.I2;
    s.inputs.I2 = nextEStop;

    if (nextEStop) {
      s.outputs = createZeroOutputs();
      s.t1Progress = 0;
      s.t1Elapsed = 0;
      s.t2Elapsed = 0;
      s.isResetting = false;
      s.step = 'E0';
      setUiState(buildUiSnapshot(s));
      showFeedback('PARO DE EMERGENCIA (I2=1): Salidas Q1–Q7 apagadas y temporizadores reiniciados.', 'error');
    } else {
      setUiState(buildUiSnapshot(s));
      if (computeNeedsMechanicalReset(s)) {
        showFeedback('Paro liberado (I2=0). Ejecute Reset Mecánico antes de reiniciar.', 'warning');
      } else {
        showFeedback('Paro liberado (I2=0). Sistema en E0 listo para iniciar con I1.', 'info');
      }
    }
  }, [showFeedback]);

  const triggerMechanicalReset = useCallback(() => {
    const s = simRef.current;
    if (s.inputs.I2) {
      showFeedback('Desenclave el Paro de Emergencia (I2) antes del Reset Mecánico.', 'error');
      return;
    }
    if (s.step !== 'E0') {
      showFeedback('Reset Mecánico solo disponible en estado E0.', 'warning');
      return;
    }
    if (!computeNeedsMechanicalReset(s)) {
      showFeedback('La estación ya se encuentra en posición inicial (I6=1).', 'info');
      return;
    }
    s.isResetting = true;
    setUiState(buildUiSnapshot(s));
    showFeedback('Ejecutando Reset Mecánico: subiendo sierra (I6=1) y liberando estación...', 'info');
  }, [showFeedback]);

  const setSpeedMode = useCallback((mode) => {
    const s = simRef.current;
    s.speedMode = mode === '1x' ? '1x' : '6x';
    s.t1Target = s.speedMode === '1x' ? 60 : 10;
    s.t1Elapsed = s.t1Progress * s.t1Target;
    setUiState(buildUiSnapshot(s));
  }, []);

  return {
    simRef,
    uiState,
    feedbackMessage,
    loadBeam,
    startCycle,
    toggleEmergencyStop,
    triggerMechanicalReset,
    setSpeedMode,
  };
}
