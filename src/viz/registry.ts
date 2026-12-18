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
  'distribution-relations': () => import('./distribution-relations/DistributionRelations'),
  uniform: () => import('./uniform/Uniform'),
  bernoulli: () => import('./bernoulli/Bernoulli'),
  binomial: () => import('./binomial/Binomial'),
  normal: () => import('./normal/Normal'),
  student: () => import('./student/Student'),
  poisson: () => import('./poisson/Poisson'),
  exponential: () => import('./exponential/Exponential'),
  'moments-table': () => import('./moments-table/MomentsTable'),
  mean: () => import('./mean/Mean'),
  variance: () => import('./variance/Variance'),
  skewness: () => import('./skewness/Skewness'),
  kurtosis: () => import('./kurtosis/Kurtosis'),
  lln: () => import('./lln/Lln'),
  clt: () => import('./clt/Clt'),
};
