import source from '../../../maps/tideward.tmj?raw';
import { namedObject, numericProperty, parseNeighborhoodMap } from '../../shared/map';
export const MAP = parseNeighborhoodMap(JSON.parse(source));
export const WORLD = { width: MAP.width, height: MAP.height };
export const SPAWN = namedObject(MAP, 'markers', 'spawn');
const notice = namedObject(MAP, 'markers', 'notice');
export const NOTICE = { x: notice.x, y: notice.y, radius: numericProperty(notice, 'radius') };
