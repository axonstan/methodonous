import type { ComponentType } from 'react';
import type { VizId } from './ids';
import type { VizProps } from './types';

// One dynamic import per visualization: its code is downloaded only where it stands.
export const VIZ: Record<VizId, () => Promise<{ default: ComponentType<VizProps> }>> = {
  derivative: () => import('./derivative/Derivative'),
  'prompt-injection': () => import('./prompt-injection/PromptInjection'),
  rv: () => import('./rv/Rv'),
  pmf: () => import('./pmf/Pmf'),
  pdf: () => import('./pdf/Pdf'),
  cdf: () => import('./cdf/Cdf'),
  survival: () => import('./survival/Survival'),
  ppf: () => import('./ppf/Ppf'),
};
