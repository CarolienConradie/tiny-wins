import { XPLevel } from '../types';
import { XP_LEVELS, MAX_LEVEL } from '../constants/xp';

/** Return the XPLevel record for a given XP total. */
export const getLevelForXP = (xp: number): XPLevel => {
  for (let i = XP_LEVELS.length - 1; i >= 0; i--) {
    if (xp >= XP_LEVELS[i].minXP) return XP_LEVELS[i];
  }
  return XP_LEVELS[0];
};

export interface XPProgress {
  level: XPLevel;
  currentXP: number;
  /** XP accumulated within the current level (0 → rangeXP) */
  levelXP: number;
  /** Total XP span of the current level */
  rangeXP: number;
  /** 0.0 – 1.0 fraction through the current level */
  fraction: number;
  isMaxLevel: boolean;
}

/** Full XP progress breakdown for a given total XP. */
export const getXPProgress = (totalXP: number): XPProgress => {
  const level = getLevelForXP(totalXP);
  const isMaxLevel = level.level === MAX_LEVEL;

  if (isMaxLevel) {
    return { level, currentXP: totalXP, levelXP: totalXP - level.minXP, rangeXP: 1, fraction: 1, isMaxLevel };
  }

  const rangeXP = (level.nextXP ?? level.minXP + 1) - level.minXP;
  const levelXP = totalXP - level.minXP;
  const fraction = Math.min(levelXP / rangeXP, 1);

  return { level, currentXP: totalXP, levelXP, rangeXP, fraction, isMaxLevel };
};
