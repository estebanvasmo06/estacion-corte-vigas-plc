import {
  AlertTriangle,
  Cpu,
  Gauge,
  PackagePlus,
  Play,
  RotateCcw,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import {
  INPUT_DEFS,
  OUTPUT_DEFS,
  PLC_STATES,
} from '../../hooks/usePlcSimulation';

const STATE_ORDER = ['E0', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6'];

function LedRow({ channel, label, active, isEstopChannel = false }) {
  const ledClass = active
    ? isEstopChannel
      ? 'bg-red-500 led-red border-red-300'
      : 'bg-emerald-400 led-green border-emerald-200'
    : 'bg-slate-700 border-slate-600';

  return (
    <div
      className={`flex items-center justify-between rounded border px-2 py-1 text-xs transition-colors ${
        active
          ? isEstopChannel
            ? 'border-red-500/40 bg-red-950/30 text-red-200'
            : 'border-emerald-500/35 bg-emerald-950/25 text-slate-100'
          : 'border-slate-800 bg-slate-900/60 text-slate-400'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full border ${ledClass}`} />
        <span className="font-mono font-bold text-slate-200">{channel}</span>
        <span className="truncate text-[11px]">{label}</span>
      </div>
      <span
        className={`ml-1.5 font-mono text-[10px] font-bold ${
          active ? (isEstopChannel ? 'text-red-400' : 'text-emerald-400') : 'text-slate-600'
        }`}
      >
        {active ? '1' : '0'}
      </span>
    </div>
  );
}

export function HmiPanel({
  uiState,
  feedbackMessage,
  onLoadBeam,
  onStartCycle,
  onToggleEmergencyStop,
  onMechanicalReset,
  onSetSpeedMode,
}) {
  const currentState = PLC_STATES[uiState.step] || PLC_STATES.E0;
  const isEstop = Boolean(uiState.inputs.I2);
  const isRunning = uiState.step !== 'E0';
  const t1Percent = uiState.t1Target > 0 ? Math.min(100, (uiState.t1Elapsed / uiState.t1Target) * 100) : 0;
  const t2Percent = uiState.t2Target > 0 ? Math.min(100, (uiState.t2Elapsed / uiState.t2Target) * 100) : 0;

  const plcModeBadge = isEstop
    ? { label: 'E-STOP', cls: 'border-red-500/60 bg-red-500/20 text-red-300 animate-pulse' }
    : isRunning
      ? { label: 'RUN', cls: 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300' }
      : { label: 'STOP / READY', cls: 'border-amber-500/50 bg-amber-500/15 text-amber-300' };

  return (
    <aside className="flex h-full w-full flex-col gap-3 overflow-y-auto border-t border-slate-800 bg-[#0f141e] p-3.5 text-slate-100 lg:border-l lg:border-t-0">
      {/* HMI Header */}
      <header className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#141b28] px-3 py-2.5 shadow-inner">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-cyan-500/40 bg-cyan-950/50 text-cyan-300">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-100">
              HMI · Zelio Logic SR3
            </div>
            <div className="text-[11px] text-slate-400">Zelio Soft 2 · Grafcet E0–E6</div>
          </div>
        </div>
        <span className={`rounded border px-2 py-0.5 font-mono text-[11px] font-bold ${plcModeBadge.cls}`}>
          {plcModeBadge.label}
        </span>
      </header>

      {/* Large Current PLC State Card */}
      <section className="rounded-lg border border-slate-800 bg-[#141b28] p-3 shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Estado Actual del PLC
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Ciclos: <strong className="text-emerald-400">{uiState.completedCycles}</strong>
          </span>
        </div>

        <div className="mt-2 flex items-center gap-3">
          <div
            className={`flex h-14 w-16 shrink-0 items-center justify-center rounded-lg border font-mono text-2xl font-extrabold tracking-tight shadow-inner ${currentState.badgeClass}`}
          >
            {currentState.code}
          </div>
          <div className="min-w-0">
            <div className="truncate text-base font-bold text-white">{currentState.name}</div>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
              {currentState.description}
            </p>
          </div>
        </div>

        {/* Step Sequence Bar E0..E6 */}
        <div className="mt-3 grid grid-cols-7 gap-1">
          {STATE_ORDER.map((code) => {
            const active = uiState.step === code;
            return (
              <div
                key={code}
                className={`rounded border py-1 text-center font-mono text-[10px] font-bold transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.25)]'
                    : 'border-slate-800 bg-slate-900/70 text-slate-500'
                }`}
              >
                {code}
              </div>
            );
          })}
        </div>

        {/* Safety / Reset Alerts */}
        {isEstop && (
          <div className="mt-2.5 flex items-start gap-2 rounded-md border border-red-500/60 bg-red-950/60 px-2.5 py-2 text-[11px] text-red-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>
              <strong>PARO DE EMERGENCIA ENCLAVADO (I2=1):</strong> Salidas Q1–Q7 en 0 y
              temporizadores reiniciados. Desenclave I2 para continuar.
            </span>
          </div>
        )}

        {!isEstop && uiState.needsMechanicalReset && (
          <div className="mt-2.5 flex items-start gap-2 rounded-md border border-amber-500/50 bg-amber-950/50 px-2.5 py-2 text-[11px] text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Estación detenida fuera de posición inicial. Pulse{' '}
              <strong>Reset Mecánico</strong> para subir sierra (I6=1) y despejar.
            </span>
          </div>
        )}

        {feedbackMessage && !isEstop && (
          <div
            className={`mt-2 rounded border px-2.5 py-1.5 text-[11px] ${
              feedbackMessage.tone === 'error'
                ? 'border-red-500/40 bg-red-950/40 text-red-200'
                : feedbackMessage.tone === 'warning'
                  ? 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                  : feedbackMessage.tone === 'success'
                    ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                    : 'border-cyan-500/40 bg-cyan-950/40 text-cyan-200'
            }`}
          >
            {feedbackMessage.text}
          </div>
        )}
      </section>

      {/* Operator Controls */}
      <section className="rounded-lg border border-slate-800 bg-[#141b28] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Consola de Operador
          </span>
          <span className="font-mono text-[10px] text-slate-500">MODO MANUAL / AUTO</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onLoadBeam}
            disabled={isEstop || isRunning || uiState.beamPresent || uiState.needsMechanicalReset || uiState.isResetting}
            className="flex items-center justify-center gap-1.5 rounded-md border border-sky-500/50 bg-sky-600/20 px-2.5 py-2.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-600/35 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900/50 disabled:text-slate-500"
          >
            <PackagePlus className="h-4 w-4 shrink-0" />
            <span>{uiState.beamPresent ? 'Viga Cargada' : 'Cargar Viga (I3)'}</span>
          </button>

          <button
            type="button"
            onClick={onStartCycle}
            disabled={isEstop || isRunning || uiState.isResetting}
            className="flex items-center justify-center gap-1.5 rounded-md border border-emerald-500/60 bg-emerald-600/25 px-2.5 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-600/40 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900/50 disabled:text-slate-500"
          >
            <Play className="h-4 w-4 shrink-0" />
            <span>Inicio de Ciclo (I1)</span>
          </button>
        </div>

        {/* Emergency Stop Mushroom Pushbutton (I2) */}
        <button
          type="button"
          onClick={onToggleEmergencyStop}
          className={`mt-2.5 flex w-full items-center justify-between rounded-lg border-2 px-3 py-2.5 transition ${
            isEstop
              ? 'border-red-400 bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.55)]'
              : 'border-red-700/80 bg-gradient-to-b from-red-700 to-red-800 text-red-50 hover:from-red-600 hover:to-red-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-inner ${
                isEstop
                  ? 'border-yellow-300 bg-red-800 ring-2 ring-yellow-400/70'
                  : 'border-yellow-400/80 bg-red-600'
              }`}
            >
              <span className="h-3.5 w-3.5 rounded-full bg-red-300/90" />
            </span>
            <div className="text-left">
              <div className="text-xs font-extrabold uppercase tracking-wide">
                PARO DE EMERGENCIA (I2)
              </div>
              <div className="font-mono text-[10px] opacity-90">
                {isEstop ? 'ENCLAVADO (I2=1) · Click para liberar' : 'Normal (I2=0) · Click para enclavar'}
              </div>
            </div>
          </div>
          <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[11px] font-bold">
            I2={isEstop ? '1' : '0'}
          </span>
        </button>

        {/* Mechanical Reset + Speed Mode */}
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <button
            type="button"
            onClick={onMechanicalReset}
            disabled={isEstop || isRunning || uiState.isResetting || !uiState.needsMechanicalReset}
            className={`flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-semibold transition ${
              uiState.needsMechanicalReset && !isEstop
                ? 'border-amber-400 bg-amber-500/25 text-amber-200 hover:bg-amber-500/35 animate-pulse'
                : 'border-slate-800 bg-slate-900/60 text-slate-500 disabled:cursor-not-allowed'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{uiState.isResetting ? 'Reacomodando...' : 'Reset Mecánico'}</span>
          </button>

          <div className="flex items-center rounded-md border border-slate-800 bg-slate-900/80 p-0.5">
            <Gauge className="mx-1.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <button
              type="button"
              onClick={() => onSetSpeedMode('1x')}
              className={`flex-1 rounded py-1.5 text-[11px] font-semibold transition ${
                uiState.speedMode === '1x'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1x Real (60s)
            </button>
            <button
              type="button"
              onClick={() => onSetSpeedMode('6x')}
              className={`flex-1 rounded py-1.5 text-[11px] font-semibold transition ${
                uiState.speedMode === '6x'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              6x Demo (10s)
            </button>
          </div>
        </div>
      </section>

      {/* Timers T1 & T2 */}
      <section className="rounded-lg border border-slate-800 bg-[#141b28] p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          <Timer className="h-3.5 w-3.5 text-cyan-400" />
          <span>Temporizadores PLC</span>
        </div>

        <div className="space-y-2.5">
          {/* T1 Cutting Timer */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">
                <span className="font-mono font-bold text-orange-300">T1</span> Corte y Lubricación
              </span>
              <span className="font-mono text-[11px] text-slate-300">
                {uiState.t1Elapsed.toFixed(1)}s / {uiState.t1Target.toFixed(0)}s
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-950">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-[width] duration-75"
                style={{ width: `${t1Percent}%` }}
              />
            </div>
          </div>

          {/* T2 Release Timer */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">
                <span className="font-mono font-bold text-indigo-300">T2</span> Liberación de Prensa
              </span>
              <span className="font-mono text-[11px] text-slate-300">
                {uiState.t2Elapsed.toFixed(1)}s / {uiState.t2Target.toFixed(0)}s
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-950">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-[width] duration-75"
                style={{ width: `${t2Percent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Inputs & Outputs Monitor */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-[#141b28] p-2.5">
          <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Entradas (I1–I7)
            </span>
            <span className="font-mono text-[10px] text-slate-500">IN</span>
          </div>
          <div className="space-y-1">
            {INPUT_DEFS.map((item) => (
              <LedRow
                key={item.id}
                channel={item.id}
                label={item.label}
                active={Boolean(uiState.inputs[item.id])}
                isEstopChannel={item.id === 'I2'}
              />
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#141b28] p-2.5">
          <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Salidas (Q1–Q7)
            </span>
            <span className="font-mono text-[10px] text-slate-500">OUT</span>
          </div>
          <div className="space-y-1">
            {OUTPUT_DEFS.map((item) => (
              <LedRow
                key={item.id}
                channel={item.id}
                label={item.label}
                active={Boolean(uiState.outputs[item.id])}
              />
            ))}
          </div>
        </div>
      </section>
    </aside>
  );
}
