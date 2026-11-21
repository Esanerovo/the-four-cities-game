import { NeighborhoodScene } from './NeighborhoodScene';

/** Reuses the authored Tideward world while keeping chapter progress untouched. */
export class FreeRoamScene extends NeighborhoodScene {
  constructor() {
    super(true);
  }
}
