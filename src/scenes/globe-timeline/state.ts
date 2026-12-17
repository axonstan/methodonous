export interface State {
  status: 'loading' | 'ready' | 'failed';
  /** Index of the chosen event in time order. */
  selected: number;
  flat: boolean;
  borders: boolean;
  /** Mirrors the zoom of the controls for the buttons. */
  zoom: number;
}

export const initialState: State = { status: 'loading', selected: 0, flat: false, borders: true, zoom: 1 };
