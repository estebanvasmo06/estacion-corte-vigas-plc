import { useState } from 'react';
import { usePlcSimulation } from './hooks/usePlcSimulation';
import { StationScene } from './components/scene/StationScene';
import { HmiPanel } from './components/hmi/HmiPanel';

export default function App() {
  const {
    simRef,
    uiState,
    feedbackMessage,
    loadBeam,
    startCycle,
    toggleEmergencyStop,
    triggerMechanicalReset,
    setSpeedMode,
  } = usePlcSimulation();

  const [labelMode, setLabelMode] = useState('compact');

  return (
    <main className="flex h-screen w-screen flex-col overflow-hidden bg-[#090d14] lg:flex-row">
      {/* Left 70%: Interactive 3D Digital Twin */}
      <div className="h-[54vh] w-full shrink-0 lg:h-full lg:w-[70%]">
        <StationScene
          simRef={simRef}
          uiState={uiState}
          labelMode={labelMode}
          onChangeLabelMode={setLabelMode}
        />
      </div>

      {/* Right 30%: Industrial PLC HMI Panel */}
      <div className="h-[46vh] w-full shrink-0 lg:h-full lg:w-[30%]">
        <HmiPanel
          uiState={uiState}
          feedbackMessage={feedbackMessage}
          onLoadBeam={loadBeam}
          onStartCycle={startCycle}
          onToggleEmergencyStop={toggleEmergencyStop}
          onMechanicalReset={triggerMechanicalReset}
          onSetSpeedMode={setSpeedMode}
        />
      </div>
    </main>
  );
}
