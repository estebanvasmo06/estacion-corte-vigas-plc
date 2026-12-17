import { Html } from '@react-three/drei';

export function SceneLabel({ position, title, badge, active, visible }) {
  if (!visible) return null;

  return (
    <Html
      position={position}
      center
      distanceFactor={10}
      zIndexRange={[20, 0]}
      style={{ pointerEvents: 'none' }}
    >
      <div className="pointer-events-none select-none whitespace-nowrap rounded-md border border-slate-700/90 bg-slate-950/90 px-2 py-1 text-[11px] font-medium text-slate-100 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          {typeof active === 'boolean' && (
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                active ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-rose-500 shadow-[0_0_6px_#f43f5e]'
              }`}
            />
          )}
          <span className="tracking-tight">{title}</span>
          {badge && (
            <span className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-cyan-300">
              {badge}
            </span>
          )}
        </div>
      </div>
    </Html>
  );
}
