/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ReferenceFrame = 'GROUND' | 'CAR' | 'BUS';

export interface VehicleConfig {
  speed: number;       // Value set in sliders (km/h)
  active: boolean;     // Whether velocity is active (turned on/off)
}

export interface SimulationState {
  frame: ReferenceFrame;
  bus: VehicleConfig;
  car: VehicleConfig;
  showVectors: boolean;
  showCoordinateSystem: boolean;
  showRelativeVector: boolean;
  showGrid: boolean;
  showRain: boolean;
  rainDensity: number;
  zoom: number;       // View zoom scale (e.g. 0.4 to 2.5)
  isPlaying: boolean;  // Start / Pause state
  isTerminated: boolean; // Wheather simulation has stopped because vehicle left screen
  resetTrigger?: number; // Counter to force a physics positions and history reset
}
