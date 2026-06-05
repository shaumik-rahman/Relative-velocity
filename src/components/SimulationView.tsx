/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { SimulationState, ReferenceFrame } from '../types';

interface SimulationViewProps {
  state: SimulationState;
  onChangeState: (updater: (prev: SimulationState) => SimulationState) => void;
}

interface RainParticle {
  x: number; // Physics coordinate
  y: number; // Physics coordinate
  length: number;
  speed: number;
}

export default function SimulationView({ state, onChangeState }: SimulationViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  const START_BUS_Y = -180;
  const START_CAR_X = 60;

  // Unified animation state in physics coordinates + historical path logs (absolute ground coordinates)
  const [simRun, setSimRun] = useState<{
    busY: number;
    carX: number;
    history: Array<{ busY: number; carX: number }>;
  }>({
    busY: START_BUS_Y,
    carX: START_CAR_X,
    history: [{ busY: START_BUS_Y, carX: START_CAR_X }],
  });

  // Rain particles
  const rainParticlesRef = useRef<RainParticle[]>([]);

  // Setup ResizeObserver to fulfill Responsive Design guideline
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({
        width: Math.max(width, 400),
        height: Math.max(height, 350)
      });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Initialize rain particles
  useEffect(() => {
    const particles: RainParticle[] = [];
    for (let i = 0; i < 150; i++) {
      particles.push({
        x: Math.random() * 1600 - 800,
        y: Math.random() * 1200 - 400,
        length: Math.random() * 8 + 8,
        speed: Math.random() * 150 + 250,
      });
    }
    rainParticlesRef.current = particles;
  }, []);

  let xOrigin = dimensions.width * 0.4;
  let yOrigin = dimensions.height * 0.65;

  if (state.frame === 'CAR') {
    xOrigin = dimensions.width * 0.70;
    yOrigin = dimensions.height * 0.65;
  } else if (state.frame === 'BUS') {
    xOrigin = dimensions.width * 0.25;
    yOrigin = dimensions.height * 0.32;
  }

  // Frame loop refs
  const requestRef = useRef<number | null>(null);
  const previousTimeRef = useRef<number | null>(null);

  // Synchronously reset state on parameter changes or when simulation is explicitly reset/terminated
  useEffect(() => {
    setSimRun({
      busY: START_BUS_Y,
      carX: START_CAR_X,
      history: [{ busY: START_BUS_Y, carX: START_CAR_X }],
    });
    previousTimeRef.current = null;
  }, [state.frame, state.bus.speed, state.bus.active, state.car.speed, state.car.active, state.resetTrigger]);

  useEffect(() => {
    // If NOT playing or terminated, freeze frame updates
    if (!state.isPlaying || state.isTerminated) {
      previousTimeRef.current = null;
      return;
    }

    const animate = (time: number) => {
      if (previousTimeRef.current !== null) {
        const deltaTime = (time - previousTimeRef.current) / 1000; // seconds

        // Update positions if enabled
        const vBus = state.bus.active ? state.bus.speed : 0;
        const vCar = state.car.active ? state.car.speed : 0;

        // Multiply speeds slightly for visual pleasure (made 50% slower per user request)
        const speedMultiplier = 0.65;

        setSimRun((prev) => {
          const nextBusY = prev.busY + vBus * deltaTime * speedMultiplier;
          const nextCarX = prev.carX + vCar * deltaTime * speedMultiplier;

          // Push to historical path trace list
          const nextHistory = [...prev.history, { busY: nextBusY, carX: nextCarX }];
          if (nextHistory.length > 20000) {
            nextHistory.shift();
          }

          // Evaluate "vehicle leaves screen" boundaries
          const scale = state.zoom;
          let nextDx = 0;
          let nextDy = 0;
          if (state.frame === 'CAR') {
            nextDx = nextCarX;
            nextDy = 0;
          } else if (state.frame === 'BUS') {
            nextDx = 0;
            nextDy = nextBusY;
          }

          // Compute viewport screen SVG coordinates of BOTH vehicles to assess out-of-bounds state
          const busSvgX = xOrigin - nextDx * scale;
          const busSvgY = yOrigin - (nextBusY - nextDy) * scale;

          const carSvgX = xOrigin + (nextCarX - nextDx) * scale;
          const carSvgY = yOrigin + nextDy * scale;

          let boundsMargin = 75; // px margin off-screen for natural exit feeling
          if (state.frame !== 'GROUND') {
            boundsMargin = Math.max(160, 160 * scale);
          }
          const isBusOutside = busSvgX < -boundsMargin || busSvgX > dimensions.width + boundsMargin ||
                              busSvgY < -boundsMargin || busSvgY > dimensions.height + boundsMargin;

          const isCarOutside = carSvgX < -boundsMargin || carSvgX > dimensions.width + boundsMargin ||
                              carSvgY < -boundsMargin || carSvgY > dimensions.height + boundsMargin;

          if ((state.bus.active && isBusOutside) || (state.car.active && isCarOutside)) {
            setTimeout(() => {
              onChangeState((prev) => ({
                ...prev,
                isPlaying: false,
                isTerminated: true
              }));
            }, 0);
          }

          return {
            busY: nextBusY,
            carX: nextCarX,
            history: nextHistory,
          };
        });

        // Update rain particles in ground frame
        if (state.showRain) {
          rainParticlesRef.current = rainParticlesRef.current.map((p) => {
            let nextY = p.y - p.speed * deltaTime;
            let nextX = p.x;

            if (nextY < -400) {
              nextY = 800;
              nextX = Math.random() * 1600 - 800;
            }
            return { ...p, x: nextX, y: nextY };
          });
        }
      }
      previousTimeRef.current = time;
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [state.isPlaying, state.isTerminated, state.bus.active, state.bus.speed, state.car.active, state.car.speed, state.showRain, state.frame, state.zoom, xOrigin, yOrigin, dimensions.width, dimensions.height, onChangeState]);

  // Hook up mouse/touchpad wheel events to handle fluid scroll-to-zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = 0.08;
      const direction = e.deltaY < 0 ? 1 : -1;
      onChangeState((prev) => {
        const nextZoom = Math.max(0.2, Math.min(2.5, prev.zoom + direction * zoomFactor));
        return {
          ...prev,
          zoom: parseFloat(nextZoom.toFixed(2))
        };
      });
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [onChangeState]);

  // Coordinate transforms
  const scale = state.zoom;
  let dx = 0; // Camera offset x
  let dy = 0; // Camera offset y

  if (state.frame === 'CAR') {
    dx = simRun.carX;
    dy = 0;
  } else if (state.frame === 'BUS') {
    dx = 0;
    dy = simRun.busY;
  }

  const toSvgX = (x: number) => xOrigin + (x - dx) * scale;
  const toSvgY = (y: number) => yOrigin - (y - dy) * scale;

  // Map absolute coordinates list in simulation history cache into reference frame traces
  const busTracePoints: { x: number; y: number }[] = [];
  const carTracePoints: { x: number; y: number }[] = [];

  simRun.history.forEach((pt) => {
    if (state.frame === 'GROUND') {
      busTracePoints.push({
        x: xOrigin,
        y: yOrigin - pt.busY * scale,
      });
      carTracePoints.push({
        x: xOrigin + pt.carX * scale,
        y: yOrigin,
      });
    } else if (state.frame === 'CAR') {
      // In Car frame, Bus moves relative to Car.
      // At this history step, the Bus's absolute position is (0, pt.busY)
      // and the Car's absolute position is (pt.carX, 0).
      // So the Bus's position relative to the Car is (-pt.carX, pt.busY).
      busTracePoints.push({
        x: xOrigin - pt.carX * scale,
        y: yOrigin - pt.busY * scale,
      });
      // The Car's position relative to itself is (0, 0), which is always static at xOrigin, yOrigin.
      carTracePoints.push({
        x: xOrigin,
        y: yOrigin,
      });
    } else if (state.frame === 'BUS') {
      // In Bus frame, Car moves relative to Bus.
      // At this history step, the Car's absolute position is (pt.carX, 0)
      // and the Bus's absolute position is (0, pt.busY).
      // So the Car's position relative to the Bus is (pt.carX, -pt.busY).
      carTracePoints.push({
        x: xOrigin + pt.carX * scale,
        y: yOrigin + pt.busY * scale,
      });
      // The Bus's position relative to itself is (0, 0), which is always static at xOrigin, yOrigin.
      busTracePoints.push({
        x: xOrigin,
        y: yOrigin,
      });
    }
  });

  // Utility to handle general coord mod wraps
  const wrapCoordinate = (val: number, min: number, max: number) => {
    const range = max - min;
    return ((((val - min) % range) + range) % range) + min;
  };

  // Environment background rocks and landmarks anchored to grounds
  const staticScenery = [
    { type: 'tree', x: -280, y: 150, color: '#34d399' },
    { type: 'tree', x: 260, y: 220, color: '#10b981' },
    { type: 'tree', x: -160, y: -150, color: '#059669' },
    { type: 'tree', x: 300, y: -120, color: '#34d399' },
    { type: 'tree', x: -320, y: 350, color: '#10b981' },
    { type: 'tree', x: 180, y: 380, color: '#059669' },
    { type: 'tree', x: -200, y: 280, color: '#34d399' },
    { type: 'tree', x: 280, y: 80, color: '#047857' },
    { type: 'house', x: -260, y: -260, color: '#fca5a5' },
    { type: 'house', x: 280, y: 300, color: '#fed7aa' },
    { type: 'rock', x: -90, y: -80, size: 10 },
    { type: 'rock', x: 120, y: -100, size: 8 },
  ];

  const activeVB = state.bus.active ? state.bus.speed : 0;
  const activeVC = state.car.active ? state.car.speed : 0;

  return (
    <div id="sim-container" ref={containerRef} className="w-full h-full relative bg-[#a2c091] overflow-hidden select-none">
      {/* UDVASH watermark */}
      <div id="brand-logo" className="absolute top-4 right-6 text-red-600 font-black tracking-widest text-3xl font-mono select-none pointer-events-none drop-shadow-sm z-30 animate-pulse">
        UDVASH
      </div>

      {/* Interactive Glass Dock inside Simulation Pane */}
      <div id="canvas-controls" className="absolute top-4 left-4 bg-slate-900/90 border border-slate-800 p-1.5 rounded-lg flex items-center gap-1.5 backdrop-blur-md shadow-xl z-30 select-none">
        {/* Play / Pause Toggle button */}
        <button
          onClick={() => {
            onChangeState((prev) => {
              if (prev.isTerminated) {
                return { ...prev, isPlaying: true, isTerminated: false, resetTrigger: (prev.resetTrigger || 0) + 1 };
              }
              return { ...prev, isPlaying: !prev.isPlaying };
            });
          }}
          className={`p-2 rounded cursor-pointer transition flex items-center justify-center ${
            state.isPlaying
              ? 'bg-amber-605 text-white hover:bg-amber-500 bg-amber-600'
              : 'bg-emerald-605 text-white hover:bg-emerald-505 bg-emerald-600'
          }`}
          title={state.isPlaying ? 'Pause' : 'Start'}
        >
          {state.isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
        </button>

        {/* Reset button */}
        <button
          onClick={() => {
            onChangeState((prev) => ({
              ...prev,
              isPlaying: false,
              isTerminated: false,
              resetTrigger: (prev.resetTrigger || 0) + 1
            }));
          }}
          className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
          title="Reset Simulation"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <span className="w-[1px] h-6 bg-slate-800 mx-1"></span>

        {/* Zoom Out (-) button */}
        <button
          onClick={() => onChangeState((prev) => ({ ...prev, zoom: Math.max(0.2, parseFloat((prev.zoom - 0.1).toFixed(1))) }))}
          className="p-2 rounded bg-slate-800 hover:bg-slate-755 text-slate-300 hover:text-white transition cursor-pointer font-bold"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        {/* Realtime zoom state label */}
        <span className="text-[10px] font-mono text-slate-350 min-w-[42px] text-center font-bold">
          {Math.round(state.zoom * 100)}%
        </span>

        {/* Zoom In (+) button */}
        <button
          onClick={() => onChangeState((prev) => ({ ...prev, zoom: Math.min(2.5, parseFloat((prev.zoom + 0.1).toFixed(1))) }))}
          className="p-2 rounded bg-slate-800 hover:bg-slate-755 text-slate-300 hover:text-white transition cursor-pointer font-bold"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        {/* Reset zoom quickly to default 1x */}
        <button
          onClick={() => onChangeState((prev) => ({ ...prev, zoom: 1.0 }))}
          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[10px] font-mono text-slate-300 transition cursor-pointer"
          title="Zoom Reset (100%)"
        >
          1x
        </button>
      </div>

      {/* SVG Canvas drawing roads, grids, vectors, vehicles & relative traces */}
      <svg
        id="sim-svg"
        className="w-full h-full"
        viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
        style={{ contentVisibility: 'auto' }}
      >
        <defs>
          <linearGradient id="bus-shading" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#ca8a04" />
          </linearGradient>
          <linearGradient id="car-shading" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="70%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>

          {/* Grass Grid Pattern */}
          <pattern id="grass-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          </pattern>

          {/* Marker styles for vector arrowhead definitions */}
          <marker id="arrow-red" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
          </marker>
          <marker id="arrow-blue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b82f6" />
          </marker>
          <marker id="arrow-yellow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
          </marker>
          <marker id="arrow-black" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#111827" />
          </marker>
          <marker id="arrow-gray" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#6b7280" />
          </marker>
        </defs>

        {/* Grass Background */}
        <rect id="grass-bg" x="0" y="0" width={dimensions.width} height={dimensions.height} fill="#a2c091" />
        {state.showGrid && (
          <rect id="grid-overlay" x="0" y="0" width={dimensions.width} height={dimensions.height} fill="url(#grass-grid)" />
        )}

        {/* ========================================================= */}
        {/* ROADS SECTION (Calculated precisely in physics space)     */}
        {/* ========================================================= */}
        <g id="road-network">
          {/* Vertical Road */}
          <rect
            id="vertical-road"
            x={toSvgX(-56)}
            y="0"
            width={112 * scale}
            height={dimensions.height}
            fill="#52525b"
          />
          {/* Vertical shoulders */}
          <line x1={toSvgX(-56)} y1="0" x2={toSvgX(-56)} y2={dimensions.height} stroke="#d4d4d8" strokeWidth={2 * scale} />
          <line x1={toSvgX(56)} y1="0" x2={toSvgX(56)} y2={dimensions.height} stroke="#d4d4d8" strokeWidth={2 * scale} />

          {/* Horizontal Road (meeting vertical road shoulders) */}
          <rect
            id="horizontal-road"
            x={toSvgX(56)}
            y={toSvgY(56)}
            width={dimensions.width + Math.max(0, dx * scale) + 100}
            height={112 * scale}
            fill="#52525b"
          />
          {/* Horizontal shoulders */}
          <line x1={toSvgX(56)} y1={toSvgY(56)} x2={dimensions.width + 100} y2={toSvgY(56)} stroke="#d4d4d8" strokeWidth={2 * scale} />
          <line x1={toSvgX(56)} y1={toSvgY(-56)} x2={dimensions.width + 100} y2={toSvgY(-56)} stroke="#d4d4d8" strokeWidth={2 * scale} />

          {/* Dashed centerlines drawn deterministically inside physical bounds to guarantee zero jitter */}
          {Array.from({ length: 80 }).map((_, idx) => {
            const physicsY = -2400 + idx * 60;
            return (
              <line
                key={`v-dash-${idx}`}
                x1={toSvgX(0)}
                y1={toSvgY(physicsY)}
                x2={toSvgX(0)}
                y2={toSvgY(physicsY + 30)}
                stroke="#ffffff"
                strokeWidth={2 * scale}
                opacity="0.8"
              />
            );
          })}

          {Array.from({ length: 80 }).map((_, idx) => {
            const physicsX = 56 + idx * 60;
            return (
              <line
                key={`h-dash-${idx}`}
                x1={toSvgX(physicsX)}
                y1={toSvgY(0)}
                x2={toSvgX(physicsX + 30)}
                y2={toSvgY(0)}
                stroke="#ffffff"
                strokeWidth={2 * scale}
                opacity="0.8"
              />
            );
          })}

          {/* Solid white stop line for horizontal intersection endpoint */}
          <line
            x1={toSvgX(56)}
            y1={toSvgY(56)}
            x2={toSvgX(56)}
            y2={toSvgY(-56)}
            stroke="#ffffff"
            strokeWidth={3 * scale}
          />
        </g>

        {/* ========================================================= */}
        {/* LANDMARKS & STATIC SCENERY (Fly backward dynamically)     */}
        {/* ========================================================= */}
        <g id="scenery">
          {staticScenery.map((s, idx) => {
            const sx = toSvgX(s.x);
            const sy = toSvgY(s.y);

            if (s.type === 'tree') {
              return (
                <g key={`scenery-${idx}`} transform={`translate(${sx}, ${sy}) scale(${scale})`} opacity="0.9">
                  <circle cx="0" cy="0" r="18" fill={s.color} />
                  <circle cx="-6" cy="-6" r="12" fill={s.color} opacity="0.8" />
                  <circle cx="8" cy="-4" r="10" fill={s.color} opacity="0.85" />
                  <rect x="-4" y="14" width="8" height="12" fill="#78350f" rx="1" />
                </g>
              );
            } else if (s.type === 'house') {
              return (
                <g key={`scenery-${idx}`} transform={`translate(${sx}, ${sy}) scale(${scale})`} opacity="0.95">
                  <rect x="-24" y="-12" width="48" height="36" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" rx="2" />
                  <polygon points="-28,-12 0,-34 28,-12" fill={s.color} stroke="#b91c1c" strokeWidth="1.5" />
                  <rect x="-6" y="8" width="12" height="16" fill="#78350f" />
                  <rect x="-16" y="-4" width="10" height="10" fill="#bae6fd" stroke="#0284c7" />
                  <rect x="6" y="-4" width="10" height="10" fill="#bae6fd" stroke="#0284c7" />
                </g>
              );
            } else {
              return (
                <circle key={`scenery-${idx}`} cx={sx} cy={sy} r={(s.size || 8) * scale} fill="#78716c" opacity="0.8" />
              );
            }
          })}
        </g>

        {/* ========================================================= */}
        {/* PATH TRACES REFLECTING FRAME PERSPECTIVES                 */}
        {/* ========================================================= */}
        <g id="traces-layer" opacity="0.85">
          {/* Bus path trace (Yellow color-coded) */}
          {busTracePoints.length > 1 && (
            <path
              d={`M ${busTracePoints.map((p) => `${p.x},${p.y}`).join(' L ')}`}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={Math.max(2, 4 * scale)}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="6,4"
            />
          )}

          {/* Car path trace (Blue color-coded) */}
          {carTracePoints.length > 1 && (
            <path
              d={`M ${carTracePoints.map((p) => `${p.x},${p.y}`).join(' L ')}`}
              fill="none"
              stroke="#3b82f6"
              strokeWidth={Math.max(2, 4 * scale)}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="6,4"
            />
          )}
        </g>

        {/* ========================================================= */}
        {/* VEHICLE B - BUS (Yellow, moving North along x=0) */}
        {/* ========================================================= */}
        <g id="vehicle-bus">
          <g transform={`translate(${toSvgX(0)}, ${toSvgY(simRun.busY)}) scale(${scale})`}>
            {/* Bus shadow */}
            <rect x="-21" y="-52" width="42" height="104" fill="rgba(0,0,0,0.25)" rx="6" />

            {/* Bus Main Body */}
            <rect x="-18" y="-55" width="36" height="110" fill="url(#bus-shading)" stroke="#854d0e" strokeWidth="2" rx="4" />

            {/* Bus AC Roof details */}
            <rect x="-8" y="-35" width="16" height="25" fill="#fef08a" stroke="#ca8a04" strokeWidth="1" rx="1" />
            <rect x="-8" y="0" width="16" height="25" fill="#fef08a" stroke="#ca8a04" strokeWidth="1" rx="1" />

            {/* Windshield */}
            <path d="M -15,-48 L 15,-48 L 13,-38 L -13,-38 Z" fill="#1e293b" stroke="#ca8a04" strokeWidth="1" />
            <rect x="-14" y="-35" width="28" height="2" fill="#e2e8f0" opacity="0.5" />

            {/* Rear window */}
            <rect x="-14" y="47" width="28" height="5" fill="#1e293b" rx="1" />

            {/* Side mirrors */}
            <rect x="-22" y="-48" width="4" height="10" fill="#111827" rx="1" />
            <rect x="18" y="-48" width="4" height="10" fill="#111827" rx="1" />

            {/* Wheels */}
            <rect x="-20" y="-30" width="2" height="14" fill="#111827" rx="1" />
            <rect x="18" y="-30" width="2" height="14" fill="#111827" rx="1" />
            <rect x="-20" y="25" width="2" height="14" fill="#111827" rx="1" />
            <rect x="18" y="25" width="2" height="14" fill="#111827" rx="1" />

            {/* Passenger side windows */}
            {[-20, -5, 10, 25].map((wY, widx) => (
              <g key={`b-win-${widx}`}>
                <rect x="-16" y={wY} width="5" height="10" fill="#334155" rx="1" />
                <rect x="11" y={wY} width="5" height="10" fill="#334155" rx="1" />
              </g>
            ))}

            {/* Headlights */}
            <circle cx="-12" cy="-55" r="4" fill={state.bus.active ? '#fef08a' : '#eaeaea'} />
            <circle cx="12" cy="-55" r="4" fill={state.bus.active ? '#fef08a' : '#eaeaea'} />
            {state.bus.active && (
              <path d="M -18,-55 L -45,-120 L 21,-120 L 18,-55 Z" fill="rgba(254,240,138,0.15)" filter="blur(2px)" />
            )}

            {/* Bus Label plate */}
            <g transform="translate(0, -66)">
              <rect x="-28" y="-12" width="56" height="18" fill="rgba(15,23,42,0.8)" rx="4" />
              <text x="0" y="2" fill="#fbbf24" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">
                BUS B
              </text>
            </g>

            {/* Velocity Label */}
            <text x="0" y="5" fill="#111827" fontSize="11" fontWeight="bold" textAnchor="middle" transform="rotate(-90)" opacity="0.9">
              {state.bus.active ? `${state.bus.speed} km/h` : 'STOPPED'}
            </text>

            {/* Physics ground vector */}
            {state.showVectors && activeVB !== 0 && (
              <g>
                <line
                  x1="0"
                  y1="-55"
                  x2="0"
                  y2={-55 - Math.min(100, Math.max(25, Math.abs(activeVB) * 1.0)) * Math.sign(activeVB)}
                  stroke="#fbbf24"
                  strokeWidth="4.5"
                  markerEnd="url(#arrow-yellow)"
                  strokeLinecap="round"
                />
                <text
                  x="14"
                  y={-55 - Math.min(80, Math.max(20, Math.abs(activeVB) * 0.8)) * Math.sign(activeVB) / 2}
                  fill="#ca8a04"
                  fontSize="14"
                  fontWeight="black"
                  fontFamily="sans-serif"
                >
                  V_B
                </text>
              </g>
            )}

            {/* Dynamic visual observer beacon */}
            {state.frame === 'BUS' && (
              <circle cx="0" cy="0" r="14" fill="rgba(239, 68, 68, 0.4)" stroke="#ef4444" strokeWidth="2" className="animate-ping" />
            )}
          </g>
        </g>

        {/* ========================================================= */}
        {/* VEHICLE C - CAR (Blue, moving East along y=0)             */}
        {/* ========================================================= */}
        <g id="vehicle-car">
          <g transform={`translate(${toSvgX(simRun.carX)}, ${toSvgY(0)}) scale(${scale})`}>
            {/* Car Shadow */}
            <rect x="-32" y="-18" width="64" height="36" fill="rgba(0,0,0,0.25)" rx="8" />

            {/* Car Main Body */}
            <rect x="-30" y="-16" width="60" height="32" fill="url(#car-shading)" stroke="#1e40af" strokeWidth="1.5" rx="6" />

            {/* Cabin details */}
            <path d="M 14,-12 L 23,-9 L 23,9 L 14,12 Z" fill="#1e293b" rx="1" />
            <path d="M -18,-11 L -25,-8 L -25,8 L -18,11 Z" fill="#1e293b" rx="1" />
            <rect x="-12" y="-10" width="24" height="20" fill="#3b82f6" opacity="0.3" rx="3" />

            {/* Headlights LED beam */}
            <rect x="28" y="-11" width="2" height="4" fill={state.car.active ? '#fef08a' : '#eaeaea'} />
            <rect x="28" y="7" width="2" height="4" fill={state.car.active ? '#fef08a' : '#eaeaea'} />
            {state.car.active && (
              <path d="M 30,-11 L 80,-35 L 80,35 L 30,11 Z" fill="rgba(254,240,138,0.12)" filter="blur(2px)" />
            )}

            {/* Taillights */}
            <rect x="-31" y="-12" width="1.5" height="4" fill="#ef4444" />
            <rect x="-31" y="8" width="1.5" height="4" fill="#ef4444" />

            {/* Tires */}
            <rect x="-18" y="-18" width="12" height="2" fill="#111827" />
            <rect x="10" y="-18" width="12" height="2" fill="#111827" />
            <rect x="-18" y="16" width="12" height="2" fill="#111827" />
            <rect x="10" y="16" width="12" height="2" fill="#111827" />

            {/* Name label */}
            <g transform="translate(0, -28)">
              <rect x="-28" y="-12" width="56" height="18" fill="rgba(15,23,42,0.8)" rx="4" />
              <text x="0" y="2" fill="#60a5fa" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">
                CAR C
              </text>
            </g>

            {/* Velocity Label */}
            <text x="0" y="4" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">
              {state.car.active ? `${state.car.speed} km/h` : 'STOPPED'}
            </text>

            {/* Ground ground velocity vector pointing East */}
            {state.showVectors && activeVC !== 0 && (
              <g>
                <line
                  x1="30"
                  y1="0"
                  x2={30 + Math.min(100, Math.max(25, Math.abs(activeVC) * 1.0)) * Math.sign(activeVC)}
                  y2="0"
                  stroke="#3b82f6"
                  strokeWidth="4.5"
                  markerEnd="url(#arrow-blue)"
                  strokeLinecap="round"
                />
                <text
                  x={30 + Math.min(80, Math.max(20, Math.abs(activeVC) * 0.8)) * Math.sign(activeVC) / 2}
                  y="-12"
                  fill="#2563eb"
                  fontSize="14"
                  fontWeight="black"
                  fontFamily="sans-serif"
                >
                  V_C
                </text>
              </g>
            )}

            {/* Dynamic visual observer beacon */}
            {state.frame === 'CAR' && (
              <circle cx="0" cy="0" r="14" fill="rgba(239, 68, 68, 0.4)" stroke="#ef4444" strokeWidth="2" className="animate-ping" />
            )}
          </g>
        </g>

        {/* ========================================================= */}
        {/* COORDINATE AXIS AND VECTOR SUMMATION AT ORIGIN O          */}
        {/* ========================================================= */}
        <g id="coordinate-system-origin" transform={`translate(${toSvgX(0)}, ${toSvgY(0)}) scale(${scale})`}>
          {state.showCoordinateSystem && (
            <g id="grid-coordinates">
              <circle cx="0" cy="0" r="5" fill="#dc2626" />
              <text x="-15" y="18" fill="#dc2626" fontSize="18" fontWeight="black" fontFamily="sans-serif">O</text>

              <line x1="0" y1="0" x2="0" y2="-120" stroke="#dc2626" strokeWidth="3" markerEnd="url(#arrow-red)" />
              <text x="14" y="-105" fill="#dc2626" fontSize="16" fontWeight="bold" fontFamily="sans-serif">Y</text>

              <line x1="0" y1="0" x2="120" y2="0" stroke="#dc2626" strokeWidth="3" markerEnd="url(#arrow-red)" />
              <text x="105" y="20" fill="#dc2626" fontSize="16" fontWeight="bold" fontFamily="sans-serif">X</text>
            </g>
          )}

          {/* Math subtraction vector solver */}
          {state.showRelativeVector && (
            <g id="relative-vectors-overlay">
              {activeVB !== 0 && (
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2={-activeVB * 1.2}
                  stroke="#fbbf24"
                  strokeWidth="2.5"
                  strokeDasharray="4,4"
                  markerEnd="url(#arrow-yellow)"
                />
              )}

              {activeVC !== 0 && (
                <line
                  x1="0"
                  y1="0"
                  x2={activeVC * 1.2}
                  y2="0"
                  stroke="#3b82f6"
                  strokeWidth="2.5"
                  strokeDasharray="4,4"
                  markerEnd="url(#arrow-blue)"
                />
              )}

              {/* V_B/C = V_B - V_C (Pointing up-left) */}
              {state.frame === 'CAR' && activeVC !== 0 && (
                <g>
                  <line
                    x1="0"
                    y1="0"
                    x2={-activeVC * 1.2}
                    y2="0"
                    stroke="#60a5fa"
                    strokeWidth="2.5"
                    strokeDasharray="6,4"
                    markerEnd="url(#arrow-blue)"
                  />
                  <text x={-activeVC * 1.2 - 25} y="15" fill="#2563eb" fontSize="12" fontWeight="bold" fontFamily="serif">
                    -V_C
                  </text>

                  <line
                    x1={-activeVC * 1.2}
                    y1="0"
                    x2={-activeVC * 1.2}
                    y2={-activeVB * 1.2}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                  />
                  <line
                    x1="0"
                    y1={-activeVB * 1.2}
                    x2={-activeVC * 1.2}
                    y2={-activeVB * 1.2}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                  />

                  <line
                    x1="0"
                    y1="0"
                    x2={-activeVC * 1.2}
                    y2={-activeVB * 1.2}
                    stroke="#111827"
                    strokeWidth="4"
                    strokeDasharray="8,4"
                    markerEnd="url(#arrow-black)"
                  />
                  <g transform={`translate(${-activeVC * 0.6 - 15}, ${-activeVB * 0.6 - 15})`}>
                    <rect x="-16" y="-12" width="32" height="20" fill="white" stroke="#111827" rx="3" strokeWidth="1" />
                    <text x="0" y="2" fill="#111827" fontSize="14" fontWeight="black" textAnchor="middle" fontFamily="sans-serif">
                      M
                    </text>
                  </g>
                </g>
              )}

              {/* V_C/B = V_C - V_B (Pointing down-right) */}
              {state.frame === 'BUS' && activeVB !== 0 && (
                <g>
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2={activeVB * 1.2}
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                    strokeDasharray="6,4"
                    markerEnd="url(#arrow-yellow)"
                  />
                  <text x="10" y={activeVB * 1.2 + 15} fill="#ca8a04" fontSize="12" fontWeight="bold" fontFamily="serif">
                    -V_B
                  </text>

                  <line
                    x1={activeVC * 1.2}
                    y1="0"
                    x2={activeVC * 1.2}
                    y2={activeVB * 1.2}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                  />
                  <line
                    x1="0"
                    y1={activeVB * 1.2}
                    x2={activeVC * 1.2}
                    y2={activeVB * 1.2}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                  />

                  <line
                    x1="0"
                    y1="0"
                    x2={activeVC * 1.2}
                    y2={activeVB * 1.2}
                    stroke="#111827"
                    strokeWidth="4"
                    strokeDasharray="8,4"
                    markerEnd="url(#arrow-black)"
                  />
                  <g transform={`translate(${activeVC * 0.6 + 15}, ${activeVB * 0.6 + 15})`}>
                    <rect x="-16" y="-12" width="32" height="20" fill="white" stroke="#111827" rx="3" strokeWidth="1" />
                    <text x="0" y="2" fill="#111827" fontSize="14" fontWeight="black" textAnchor="middle" fontFamily="sans-serif">
                      M'
                    </text>
                  </g>
                </g>
              )}

              {/* In Ground Frame, show the prospective difference diagonal M from Car pointer to Bus pointer */}
              {state.frame === 'GROUND' && activeVB !== 0 && activeVC !== 0 && (
                <g>
                  <line
                    x1="0"
                    y1="0"
                    x2={-activeVC * 1.2}
                    y2={-activeVB * 1.2}
                    stroke="#111827"
                    strokeWidth="3.5"
                    strokeDasharray="8,4"
                    markerEnd="url(#arrow-black)"
                  />
                  <g transform={`translate(${-activeVC * 0.6 - 15}, ${-activeVB * 0.6 - 15})`}>
                    <rect x="-16" y="-12" width="32" height="20" fill="white" stroke="#111827" rx="3" strokeWidth="1" opacity="0.9" />
                    <text x="0" y="2" fill="#111827" fontSize="14" fontWeight="black" textAnchor="middle" fontFamily="sans-serif">
                      M
                    </text>
                  </g>
                  <line
                    x1="0"
                    y1="0"
                    x2={-activeVC * 1.2}
                    y2="0"
                    stroke="#60a5fa"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    markerEnd="url(#arrow-gray)"
                  />
                  <text x={-activeVC * 1.2 - 25} y="15" fill="#6b7280" fontSize="10" fontFamily="serif">-V_C</text>
                </g>
              )}
            </g>
          )}
        </g>

        {/* ========================================================= */}
        {/* PARALLAX DRIFTING RAIN DROP DROPS LAYER                   */}
        {/* ========================================================= */}
        {state.showRain && (
          <g id="rain-layer">
            {rainParticlesRef.current.map((p, idx) => {
              const rainX = wrapCoordinate(p.x - dx * scale, -50, dimensions.width + 50);
              const rainY = wrapCoordinate(p.y + dy * scale, -50, dimensions.height + 50);

              let deltaX = 0;
              let deltaY = p.length * scale;

              if (state.frame === 'CAR') {
                deltaX = -(state.car.active ? state.car.speed : 0) * 0.2 * scale;
              }

              return (
                <line
                  key={`rain-${idx}`}
                  x1={rainX}
                  y1={rainY}
                  x2={rainX + deltaX}
                  y2={rainY + deltaY}
                  stroke="#93c5fd"
                  strokeWidth={1.5 * scale}
                  opacity="0.55"
                />
              );
            })}
          </g>
        )}
      </svg>

      {/* Frame Status Floating Panel (Center Bottom) */}
      <div id="frame-card" className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-slate-900/90 text-white px-4 py-2 rounded-full flex items-center gap-3 backdrop-blur shadow-lg border border-slate-700/50 z-30 font-sans text-xs">
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span className="font-semibold text-sky-400 uppercase tracking-wider select-none">
          {state.frame === 'GROUND' && '🌍 GROUND REFERENCE FRAME (Static Ground)'}
          {state.frame === 'CAR' && '🚗 BLUE CAR REFERENCE FRAME (Car is Stationary)'}
          {state.frame === 'BUS' && '🚌 YELLOW BUS REFERENCE FRAME (Bus is Stationary)'}
        </span>
      </div>

      {/* Out of Bounds Warning Screen Overlay */}
      {state.isTerminated && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-40 flex flex-col items-center justify-center text-center p-6 transition-all duration-350">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-2xl max-w-sm space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="mx-auto w-12 h-12 bg-red-900/30 text-amber-500 rounded-full flex items-center justify-center border border-red-500/30">
              <svg className="w-5 h-5 animate-bounce" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            
            <div className="space-y-1.5">
              <h3 className="text-white font-bold text-sm uppercase tracking-wider">Vehicle Out of Bounds</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                A vehicle has left the screen. <span className="text-sky-400 font-semibold">Zoom out</span> using your mouse wheel or the sliders/buttons to keep them on screen for longer!
              </p>
            </div>

            <button
              onClick={() => {
                onChangeState((prev) => ({
                  ...prev,
                  isPlaying: true,
                  isTerminated: false,
                  resetTrigger: (prev.resetTrigger || 0) + 1
                }));
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-500 font-extrabold text-white py-2 px-4 rounded-lg cursor-pointer transition flex items-center justify-center gap-2 text-xs shadow-md shadow-emerald-950/40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset & Play</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
