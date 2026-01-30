
export interface CameraParams {
  azimuth: number;    // 0 to 360
  elevation: number;  // -30 to 60
  distance: number;   // 0.6 to 1.5
}

export interface GenerationSettings {
  seed: number;
  randomizeSeed: boolean;
  modelMode: 'flash' | 'pro';
}

export interface PromptParts {
  view: string;
  level: string;
  shot: string;
}
