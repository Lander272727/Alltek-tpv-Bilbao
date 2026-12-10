import React, { useState, useRef, useEffect } from 'react';

interface PatternLockProps {
  value?: number[];
  onChange?: (pattern: number[]) => void;
  readOnly?: boolean;
  size?: number; // Tamaño en px (default 220)
}

export const PatternLock: React.FC<PatternLockProps> = ({
  value = [],
  onChange,
  readOnly = false,
  size = 220,
}) => {
  const [pattern, setPattern] = useState<number[]>(value);
  const [isDrawing, setIsDrawing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPattern(value);
  }, [value]);

  const nodeRadius = size * 0.07;
  const padding = size * 0.15;
  const step = (size - padding * 2) / 2;

  // Coordenadas fijas de los 9 puntos (0 a 8)
  const points = [
    { id: 0, x: padding, y: padding },
    { id: 1, x: padding + step, y: padding },
    { id: 2, x: padding + step * 2, y: padding },
    { id: 3, x: padding, y: padding + step },
    { id: 4, x: padding + step, y: padding + step },
    { id: 5, x: padding + step * 2, y: padding + step },
    { id: 6, x: padding, y: padding + step * 2 },
    { id: 7, x: padding + step, y: padding + step * 2 },
    { id: 8, x: padding + step * 2, y: padding + step * 2 },
  ];

  const getPointFromCoords = (clientX: number, clientY: number): number | null => {
    if (!containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const hitRadius = nodeRadius * 2.2;
    for (const pt of points) {
      const dist = Math.hypot(pt.x - x, pt.y - y);
      if (dist <= hitRadius) {
        return pt.id;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (readOnly) return;
    const ptId = getPointFromCoords(e.clientX, e.clientY);
    if (ptId !== null) {
      setIsDrawing(true);
      const newPattern = [ptId];
      setPattern(newPattern);
      onChange?.(newPattern);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (readOnly || !isDrawing) return;
    const ptId = getPointFromCoords(e.clientX, e.clientY);
    if (ptId !== null && !pattern.includes(ptId)) {
      const newPattern = [...pattern, ptId];
      setPattern(newPattern);
      onChange?.(newPattern);
    }
  };

  const handlePointerUp = () => {
    if (readOnly) return;
    setIsDrawing(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (readOnly) return;
    setPattern([]);
    onChange?.([]);
  };

  return (
    <div className="flex flex-col items-center">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{ width: size, height: size }}
        className={`relative touch-none rounded-xl border select-none transition-colors ${
          readOnly
            ? 'bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'
            : 'bg-zinc-50 dark:bg-zinc-950 border-blue-500/30 cursor-crosshair shadow-inner'
        }`}
      >
        <svg width={size} height={size} className="absolute inset-0 pointer-events-none">
          {/* Líneas entre puntos */}
          {pattern.length > 1 &&
            pattern.map((ptId, idx) => {
              if (idx === pattern.length - 1) return null;
              const nextId = pattern[idx + 1];
              const p1 = points[ptId];
              const p2 = points[nextId];
              return (
                <line
                  key={`${ptId}-${nextId}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#3b82f6"
                  strokeWidth="4"
                  strokeLinecap="round"
                  className="opacity-90"
                />
              );
            })}

          {/* Círculos / Nodos */}
          {points.map(pt => {
            const isSelected = pattern.includes(pt.id);
            const isStart = pattern[0] === pt.id;
            return (
              <g key={pt.id}>
                {/* Halo exterior al conectar */}
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={nodeRadius * 1.6}
                    className="fill-blue-500/20 stroke-blue-500 animate-pulse"
                    strokeWidth="1.5"
                  />
                )}
                {/* Punto central */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={nodeRadius}
                  className={
                    isSelected
                      ? isStart
                        ? 'fill-emerald-500'
                        : 'fill-blue-600'
                      : 'fill-zinc-400 dark:fill-zinc-600'
                  }
                />
              </g>
            );
          })}
        </svg>
      </div>

      {!readOnly && (
        <div className="mt-2 flex items-center justify-between w-full max-w-[220px] text-xs">
          <span className="text-zinc-500 dark:text-zinc-400">
            {pattern.length > 0 ? `Puntos: ${pattern.join(' → ')}` : 'Arrastra sobre los puntos'}
          </span>
          {pattern.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="text-red-500 hover:text-red-600 font-medium underline"
            >
              Borrar
            </button>
          )}
        </div>
      )}
    </div>
  );
};
