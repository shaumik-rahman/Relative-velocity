/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import ControlPanel from './components/ControlPanel';
import SimulationView from './components/SimulationView';
import { SimulationState } from './types';

export default function App() {
  // Centralized simulation configs
  const [state, setState] = useState<SimulationState>({
    frame: 'GROUND',
    bus: {
      speed: 40,
      active: true,
    },
    car: {
      speed: 50,
      active: true,
    },
    showVectors: true,
    showCoordinateSystem: true,
    showRelativeVector: true,
    showGrid: true,
    showRain: false,
    rainDensity: 150,
    zoom: 1.0,
    isPlaying: false,
    isTerminated: false,
  });

  return (
    <div id="app-root" className="w-screen h-screen flex flex-row overflow-hidden bg-slate-950 font-sans">
      {/* 
        Left Side: Slim Control Panel Dashboard (Max 20-25% screen width) 
        Styled with an absolute/relative toggle or flex width limits 
      */}
      <aside 
        id="sidebar" 
        className="w-[23%] min-w-[250px] max-w-[320px] h-full flex flex-col shrink-0 border-r border-slate-850 z-20"
      >
        <ControlPanel state={state} onChangeState={setState} />
      </aside>

      {/* 
        Right Side: Simulation Canvas View (Taking rest of screen) 
      */}
      <main id="simulation-pane" className="flex-1 h-full min-w-0 relative bg-emerald-50">
        <SimulationView state={state} onChangeState={setState} />
      </main>
    </div>
  );
}
