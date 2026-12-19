import { Html, Line } from '@react-three/drei';

export function SceneLabel({
  position,
  anchor = null,
  shortTitle,
  title,
  badge,
  active,
  labelMode = 'compact',
  visible,
  lineColor = '#38bdf8',
}) {
  if (labelMode === 'hidden' || visible === false) return null;

  const isCompact = labelMode !== 'full';
  const displayTitle = isCompact ? shortTitle || title : title || shortTitle;
  const connectorColor =
    typeof active === 'boolean' ? (active ? '#34d399' : '#f43f5e') : lineColor;

  return (
    <group>
      {anchor && (
        <>
          <Line
            points={[anchor, position]}
            color={connectorColor}
            lineWidth={1}
            transparent
            opacity={0.55}
          />
          <mesh position={anchor}>
            <sphereGeometry args={[0.024, 8, 8]} />
            <meshBasicMaterial color={connectorColor} transparent opacity={0.85} />
          </mesh>
        </>
      )}

      <Html
        position={position}
        center
        zIndexRange={[15, 0]}
        style={{ pointerEvents: 'none' }}
      >
        {isCompact ? (
          <div className="pointer-events-none select-none whitespace-nowrap rounded border border-slate-700/80 bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-medium leading-none text-slate-100 shadow-md backdrop-blur-sm">
            <div className="flex items-center gap-1">
              {typeof active === 'boolean' && (
                <span
                  className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                    active
                      ? 'bg-emerald-400 shadow-[0_0_5px_#34d399]'
                      : 'bg-rose-500 shadow-[0_0_5px_#f43f5e]'
                  }`}
                />
              )}
              <span className="tracking-tight">{displayTitle}</span>
              {badge && (
                <span className="rounded bg-slate-800/90 px-1 py-px font-mono text-[9px] text-cyan-300">
                  {badge}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="pointer-events-none select-none whitespace-nowrap rounded border border-slate-700/85 bg-slate-950/85 px-2 py-0.5 text-[10.5px] font-medium leading-tight text-slate-100 shadow-md backdrop-blur-sm">
            <div className="flex items-center gap-1.5">
              {typeof active === 'boolean' && (
                <span
                  className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                    active
                      ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                      : 'bg-rose-500 shadow-[0_0_6px_#f43f5e]'
                  }`}
                />
              )}
              <span className="tracking-tight">{displayTitle}</span>
              {badge && (
                <span className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[9.5px] text-cyan-300">
                  {badge}
                </span>
              )}
            </div>
          </div>
        )}
      </Html>
    </group>
  );
}
