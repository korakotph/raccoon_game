import { nightAlley } from './level1';
import { bigNight, roofRun, twinRoofs, walkways } from './maps';
import {
  crateAlley, ropeYard, threeFloors, backYards, longAlley,
  upAndOver, stairRoofs, twinTowers, deepShafts, skyTower,
  nightMarket, upperMarket, fullHouse, longWay, lastNight,
} from './maps6to20';
import type { LevelDef } from './types';

/** The maps in order, starting with level 1. The level page has room for 20. */
export const LEVELS: LevelDef[] = [
  nightAlley, twinRoofs, walkways, roofRun, bigNight,
  crateAlley, ropeYard, threeFloors, backYards, longAlley,
  upAndOver, stairRoofs, twinTowers, deepShafts, skyTower,
  nightMarket, upperMarket, fullHouse, longWay, lastNight,
];

export const LEVEL_COUNT = LEVELS.length;

/** The map of a level, or undefined when there is no such level. */
export const levelAt = (level: number): LevelDef | undefined => LEVELS[level - 1];

/** The level that starts when this one is won, or undefined after the last one. */
export const nextLevel = (level: number): number | undefined => (levelAt(level + 1) ? level + 1 : undefined);
