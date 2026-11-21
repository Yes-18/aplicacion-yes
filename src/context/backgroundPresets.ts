import type { AppBackgroundPreset } from '../db/database';

export type BackgroundPresetOption = {
  id: Exclude<AppBackgroundPreset, 'custom' | 'original'>;
  label: string;
  backgroundImage: string;
};

export const BACKGROUND_PRESETS = [
  {
    id: 'aurora',
    label: 'Aurora',
    backgroundImage: 'radial-gradient(ellipse at 18% 12%, rgba(33, 186, 188, 0.7), transparent 40%), radial-gradient(ellipse at 82% 18%, rgba(188, 108, 255, 0.55), transparent 42%), linear-gradient(135deg, #101827, #233649)',
  },
  {
    id: 'ocean',
    label: 'Océano',
    backgroundImage: 'radial-gradient(ellipse at 12% 8%, rgba(56, 189, 248, 0.65), transparent 42%), radial-gradient(ellipse at 88% 86%, rgba(20, 184, 166, 0.55), transparent 45%), linear-gradient(140deg, #102436, #183d50)',
  },
  {
    id: 'sunset',
    label: 'Atardecer',
    backgroundImage: 'radial-gradient(ellipse at 18% 12%, rgba(251, 113, 133, 0.65), transparent 42%), radial-gradient(ellipse at 88% 82%, rgba(251, 191, 36, 0.45), transparent 45%), linear-gradient(140deg, #302038, #563644)',
  },
] as const satisfies readonly BackgroundPresetOption[];

export function getBackgroundPreset(preset: AppBackgroundPreset): BackgroundPresetOption | undefined {
  return BACKGROUND_PRESETS.find(option => option.id === preset);
}
