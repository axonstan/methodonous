/** Every visualization an article may ask for. Add the folder, its id here and a line in registry.ts. */
export const VIZ_IDS = ['derivative', 'prompt-injection', 'rv', 'pmf', 'pdf', 'cdf', 'survival', 'ppf', 'distribution-relations', 'uniform', 'bernoulli', 'binomial', 'normal', 'student', 'poisson', 'exponential', 'moments-table', 'mean', 'variance', 'skewness', 'kurtosis', 'lln', 'clt'] as const;

export type VizId = (typeof VIZ_IDS)[number];

export const isVizId = (value: string): value is VizId => (VIZ_IDS as readonly string[]).includes(value);

/** The id written in a `viz` block, or undefined when the block is not `id: <name>`. */
export const parseVizBlock = (source: string) => /^\s*id:\s*([\w-]+)\s*$/.exec(source)?.[1];
