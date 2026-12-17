declare module 'd3-force-3d' {
  export interface SimulationNode {
    id: string;
    x?: number;
    y?: number;
    z?: number;
  }
  interface Force {
    strength(value: number): Force;
    distance(value: number): Force;
    id(accessor: (node: SimulationNode) => string): Force;
  }
  export interface Simulation {
    randomSource(source: () => number): Simulation;
    force(name: string, force: Force): Simulation;
    stop(): Simulation;
    tick(iterations?: number): Simulation;
  }
  export function forceSimulation(nodes: SimulationNode[], dimensions?: 1 | 2 | 3): Simulation;
  export function forceManyBody(): Force;
  export function forceLink(links: { source: string; target: string }[]): Force;
  export function forceCenter(x?: number, y?: number, z?: number): Force;
  export function forceX(x?: number): Force;
  export function forceY(y?: number): Force;
}
