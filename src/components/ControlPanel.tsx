/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Globe,
  Car,
  Bus,
  Compass,
  Eye,
  EyeOff,
  CloudRain,
  Grid,
  Info,
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { SimulationState, ReferenceFrame } from '../types';

interface ControlPanelProps {
  state: SimulationState;
  onChangeState: (updater: (prev: SimulationState) => SimulationState) => void;
}

export default function ControlPanel({ state, onChangeState }: ControlPanelProps) {
  // Handy setters with auto-pause/reset
  const setFrame = (frame: ReferenceFrame) => {
    onChangeState((prev) => ({ ...prev, frame, isPlaying: false, isTerminated: false, resetTrigger: (prev.resetTrigger || 0) + 1 }));
  };

  const toggleBusActive = () => {
    onChangeState((prev) => ({
      ...prev,
      bus: { ...prev.bus, active: !prev.bus.active },
      isPlaying: false,
      isTerminated: false,
      resetTrigger: (prev.resetTrigger || 0) + 1
    }));
  };

  const setBusSpeed = (speed: number) => {
    onChangeState((prev) => ({
      ...prev,
      bus: { ...prev.bus, speed },
      isPlaying: false,
      isTerminated: false,
      resetTrigger: (prev.resetTrigger || 0) + 1
    }));
  };

  const toggleCarActive = () => {
    onChangeState((prev) => ({
      ...prev,
      car: { ...prev.car, active: !prev.car.active },
      isPlaying: false,
      isTerminated: false,
      resetTrigger: (prev.resetTrigger || 0) + 1
    }));
  };

  const setCarSpeed = (speed: number) => {
    onChangeState((prev) => ({
      ...prev,
      car: { ...prev.car, speed },
      isPlaying: false,
      isTerminated: false,
      resetTrigger: (prev.resetTrigger || 0) + 1
    }));
  };

  const toggleShowVectors = () => {
    onChangeState((prev) => ({ ...prev, showVectors: !prev.showVectors }));
  };

  const toggleShowCoordinateSystem = () => {
    onChangeState((prev) => ({ ...prev, showCoordinateSystem: !prev.showCoordinateSystem }));
  };

  const toggleShowRelativeVector = () => {
    onChangeState((prev) => ({ ...prev, showRelativeVector: !prev.showRelativeVector }));
  };

  const toggleShowGrid = () => {
    onChangeState((prev) => ({ ...prev, showGrid: !prev.showGrid }));
  };

  const toggleShowRain = () => {
    onChangeState((prev) => ({ ...prev, showRain: !prev.showRain }));
  };

  // Calculations for information blocks
  const vB = state.bus.active ? state.bus.speed : 0;
  const vC = state.car.active ? state.car.speed : 0;

  // Relative speed: square root of sum of squares
  const relativeSpeed = Math.sqrt(vB * vB + vC * vC);
  const relativeAngleRad = vC !== 0 ? Math.atan(vB / vC) : Math.PI / 2;
  const relativeAngleDeg = (relativeAngleRad * 180) / Math.PI;

  return (
    <div id="control-panel-root" className="w-full h-full bg-slate-900 border-r border-slate-800 text-slate-100 flex flex-col overflow-y-auto select-none font-sans scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
      {/* Sidebar Header */}
      <div id="panel-header" className="p-4 border-b border-slate-800 flex flex-col gap-1 bg-slate-950">
        <div className="flex items-center gap-1.5 text-sky-400 font-bold uppercase tracking-wider text-xs">
          <Compass className="w-4 h-4" />
          <span>Physics Lab</span>
        </div>
        <h1 className="text-sm font-black text-white tracking-normal leading-tight">
          RELATIVE VELOCITY
        </h1>
        <p className="text-[10px] text-slate-400">
          T-Junction Traffic Simulation
        </p>
      </div>

      <div id="panel-controls" className="p-4 space-y-5 flex-1 text-xs">
        {/* SECTION 1: Reference Frame Selection */}
        <div id="sec-ref-frame" className="space-y-2">
          <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <span>Reference Frame</span>
          </h2>
          <div className="grid grid-cols-1 gap-1">
            {/* Ground Frame */}
            <button
              onClick={() => setFrame('GROUND')}
              className={`w-full py-2 px-3 rounded text-left transition flex items-center justify-between border cursor-pointer ${
                state.frame === 'GROUND'
                  ? 'bg-slate-800 border-sky-500 text-white font-semibold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Globe className={`w-3.5 h-3.5 ${state.frame === 'GROUND' ? 'text-sky-400' : ''}`} />
                <span>Ground (S)</span>
              </div>
              <span className="text-[10px] opacity-75 font-mono">Static</span>
            </button>

            {/* Car C Frame */}
            <button
              onClick={() => setFrame('CAR')}
              className={`w-full py-2 px-3 rounded text-left transition flex items-center justify-between border cursor-pointer ${
                state.frame === 'CAR'
                  ? 'bg-slate-800 border-blue-500 text-white font-semibold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Car className={`w-3.5 h-3.5 ${state.frame === 'CAR' ? 'text-blue-400' : ''}`} />
                <span>Car C (S_car)</span>
              </div>
              <span className="text-[10px] opacity-75 font-mono text-blue-400">Fixed Car</span>
            </button>

            {/* Bus B Frame */}
            <button
              onClick={() => setFrame('BUS')}
              className={`w-full py-2 px-3 rounded text-left transition flex items-center justify-between border cursor-pointer ${
                state.frame === 'BUS'
                  ? 'bg-slate-800 border-yellow-500 text-white font-semibold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Bus className={`w-3.5 h-3.5 ${state.frame === 'BUS' ? 'text-yellow-400' : ''}`} />
                <span>Bus B (S_bus)</span>
              </div>
              <span className="text-[10px] opacity-75 font-mono text-yellow-500">Fixed Bus</span>
            </button>
          </div>
        </div>

        {/* SECTION 1.5: Simulation Controls */}
        <div id="sec-sim-controls" className="space-y-2 bg-slate-950 p-3 rounded-lg border border-slate-850">
          <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <span>Simulation State</span>
          </h2>
          
          <div className="flex items-center gap-2">
            {/* Play/Pause Button */}
            <button
              onClick={() => {
                onChangeState((prev) => {
                  if (prev.isTerminated) {
                    return { ...prev, isPlaying: true, isTerminated: false, resetTrigger: (prev.resetTrigger || 0) + 1 };
                  }
                  return { ...prev, isPlaying: !prev.isPlaying };
                });
              }}
              className={`flex-1 py-1.5 px-3 rounded flex items-center justify-center gap-2 font-bold cursor-pointer transition text-xs ${
                state.isPlaying
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-emerald-605 hover:bg-emerald-500 text-white bg-emerald-600'
              }`}
            >
              {state.isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{state.isTerminated ? 'Restart' : 'Start'}</span>
                </>
              )}
            </button>

            {/* Reset Button */}
            <button
              onClick={() => {
                onChangeState((prev) => ({
                  ...prev,
                  isPlaying: false,
                  isTerminated: false,
                  resetTrigger: (prev.resetTrigger || 0) + 1
                }));
              }}
              className="py-1.5 px-3 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-750 cursor-pointer transition flex items-center justify-center"
              title="Reset Simulation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Zoom Control Group */}
          <div className="space-y-1.5 pt-2 border-t border-slate-900/60">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span className="flex items-center gap-1.5 font-semibold">
                <span>View Zoom</span>
              </span>
              <span className="font-mono text-white text-[11px] bg-slate-900 px-1 py-0.5 rounded leading-none">
                {(state.zoom * 100).toFixed(0)}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onChangeState((prev) => ({ ...prev, zoom: Math.max(0.2, parseFloat((prev.zoom - 0.1).toFixed(1))) }))}
                className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 cursor-pointer transition text-center"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>

              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.05"
                value={state.zoom}
                onChange={(e) => onChangeState((prev) => ({ ...prev, zoom: Number(e.target.value) }))}
                className="flex-1 accent-sky-400 bg-slate-900 h-1 rounded cursor-pointer"
              />

              <button
                onClick={() => onChangeState((prev) => ({ ...prev, zoom: Math.min(2.5, parseFloat((prev.zoom + 0.1).toFixed(1))) }))}
                className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 cursor-pointer transition text-center"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => onChangeState((prev) => ({ ...prev, zoom: 1.0 }))}
                className="text-[9px] px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono transition cursor-pointer"
                title="Reset Zoom to 1.0x"
              >
                1x
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 2: Vehicle Control Params */}
        <div id="sec-vehicle-control" className="space-y-4">
          <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Velocity Modifiers
          </h2>

          {/* Yellow Bus B Speed Slider */}
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-yellow-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-yellow-400"></span>
                Bus B (Northbound)
              </span>
              <button
                onClick={toggleBusActive}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer border ${
                  state.bus.active
                    ? 'bg-yellow-950/40 border-yellow-800 text-yellow-300'
                    : 'bg-slate-900 border-slate-700 text-slate-500 line-through'
                }`}
              >
                {state.bus.active ? 'ENABLED' : 'PAUSED'}
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Velocity (V_B)</span>
                <span className="font-mono text-white">{state.bus.speed} km/h</span>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                step="1"
                value={state.bus.speed}
                onChange={(e) => setBusSpeed(Number(e.target.value))}
                className="w-full accent-yellow-400 bg-slate-800 h-1 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Blue Car C Speed Slider */}
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-blue-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                Car C (Eastbound)
              </span>
              <button
                onClick={toggleCarActive}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer border ${
                  state.car.active
                    ? 'bg-blue-950/40 border-blue-800 text-blue-300'
                    : 'bg-slate-900 border-slate-700 text-slate-500 line-through'
                }`}
              >
                {state.car.active ? 'ENABLED' : 'PAUSED'}
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Velocity (V_C)</span>
                <span className="font-mono text-white">{state.car.speed} km/h</span>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                step="1"
                value={state.car.speed}
                onChange={(e) => setCarSpeed(Number(e.target.value))}
                className="w-full accent-blue-500 bg-slate-800 h-1 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: Visual & FX toggles */}
        <div id="sec-visual-toggles" className="space-y-2">
          <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Visual Settings
          </h2>
          <div className="space-y-1.5">
            {/* Coordinate Toggle */}
            <label className="flex items-center gap-2 text-slate-300 hover:text-white cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={state.showCoordinateSystem}
                onChange={toggleShowCoordinateSystem}
                className="rounded text-sky-500 bg-slate-950 border-slate-800 focus:ring-0 cursor-pointer"
              />
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="text-red-500 font-bold border border-red-900/50 px-1 rounded text-[10px] font-sans">O-Y-X</span>
                Axes & Origin
              </span>
            </label>

            {/* Ground Vectors Toggle */}
            <label className="flex items-center gap-2 text-slate-300 hover:text-white cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={state.showVectors}
                onChange={toggleShowVectors}
                className="rounded text-sky-500 bg-slate-950 border-slate-800 focus:ring-0 cursor-pointer"
              />
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="text-sky-400 font-bold font-mono">→</span>
                Ground Vectors (V_B, V_C)
              </span>
            </label>

            {/* Relative Vector (M) Toggle */}
            <label className="flex items-center gap-2 text-slate-300 hover:text-white cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={state.showRelativeVector}
                onChange={toggleShowRelativeVector}
                className="rounded text-sky-500 bg-slate-950 border-slate-800 focus:ring-0 cursor-pointer"
              />
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="text-neutral-300 font-bold font-mono">🡵</span>
                Relative Vector (M)
              </span>
            </label>

            {/* Grid Toggle */}
            <label className="flex items-center gap-2 text-slate-300 hover:text-white cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={state.showGrid}
                onChange={toggleShowGrid}
                className="rounded text-sky-500 bg-slate-950 border-slate-800 focus:ring-0 cursor-pointer"
              />
              <span className="flex items-center gap-1.5 text-slate-400">
                <Grid className="w-3.5 h-3.5 opacity-65 text-emerald-400" />
                Grass Grid Overlay
              </span>
            </label>

            {/* Rain Toggle */}
            <label className="flex items-center gap-2 text-slate-300 hover:text-white cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={state.showRain}
                onChange={toggleShowRain}
                className="rounded text-sky-500 bg-slate-950 border-slate-800 focus:ring-0 cursor-pointer"
              />
              <span className="flex items-center gap-1.5 text-slate-400">
                <CloudRain className="w-3.5 h-3.5 opacity-65 text-sky-400" />
                Drizzle Rain (Relative motion)
              </span>
            </label>
          </div>
        </div>

        {/* SECTION 4: Vector Mathematical Breakdown */}
        <div id="sec-math-panel" className="bg-slate-950 border border-slate-800/80 rounded-lg p-3 space-y-3">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold uppercase tracking-wider text-[10px]">
            <Info className="w-3.5 h-3.5" />
            <span>Mathematical Physics</span>
          </div>

          <div className="space-y-2 text-[11px] font-mono text-slate-300 border-t border-slate-850 pt-2 leading-relaxed">
            <div>
              <span className="text-yellow-400">V_B</span> = <span className="text-white">0 î + {vB} ĵ</span>
            </div>
            <div className="pb-1 border-b border-slate-900">
              <span className="text-blue-400">V_C</span> = <span className="text-white">{vC} î + 0 ĵ</span>
            </div>

            {state.frame === 'GROUND' && (
              <div className="space-y-1">
                <div className="text-slate-400 text-[10px] font-sans font-semibold">In Ground Reference Frame:</div>
                <div className="text-white leading-normal">
                  Vehicles move independently along roads.
                </div>
                <div className="bg-slate-900/60 p-1 rounded text-neutral-400 text-[10px]">
                  Relative velocity vector V_B/C is represented by <span className="text-white font-bold">M</span>.
                </div>
              </div>
            )}

            {state.frame === 'CAR' && (
              <div className="space-y-1.5">
                <div className="text-blue-400 font-semibold text-[10px] font-sans">In Car C's Frame (S_car):</div>
                <div className="text-slate-400 text-[10px]">
                  Bus relative velocity vector (M):
                  <div className="text-sky-300 font-bold mt-1 text-xs">
                    V_B/C = V_B - V_C
                  </div>
                  <div className="text-white font-bold mt-0.5 text-xs">
                    = {-vC} î + {vB} ĵ
                  </div>
                </div>
                <div className="pt-1.5 border-t border-slate-900 text-slate-300 space-y-0.5 text-[10px]">
                  <div>|V_B/C| = {relativeSpeed.toFixed(1)} km/h</div>
                  <div>θ = {vC !== 0 ? relativeAngleDeg.toFixed(1) : '90.0'}° N of West</div>
                </div>
              </div>
            )}

            {state.frame === 'BUS' && (
              <div className="space-y-1.5">
                <div className="text-yellow-400 font-semibold text-[10px] font-sans">In Bus B's Frame (S_bus):</div>
                <div className="text-slate-400 text-[10px]">
                  Car relative velocity vector (M'):
                  <div className="text-sky-300 font-bold mt-1 text-xs">
                    V_C/B = V_C - V_B
                  </div>
                  <div className="text-white font-bold mt-0.5 text-xs">
                    = {vC} î + {-vB} ĵ
                  </div>
                </div>
                <div className="pt-1.5 border-t border-slate-900 text-slate-300 space-y-0.5 text-[10px]">
                  <div>|V_C/B| = {relativeSpeed.toFixed(1)} km/h</div>
                  <div>θ = {vC !== 0 ? relativeAngleDeg.toFixed(1) : '90.0'}° S of East</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Info tag */}
      <div id="panel-footer" className="p-3 bg-slate-950 border-t border-slate-800 text-[9px] text-slate-500 flex items-center justify-between">
        <span>© UDVASH Simulator</span>
        <span className="font-mono text-emerald-500">SYSTEM LIVE</span>
      </div>
    </div>
  );
}
