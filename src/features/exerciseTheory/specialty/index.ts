import type { MovementLesson } from '../types';
import classical34 from './courses/classical-34';
import spineCorrectorArc from './courses/spine-corrector-arc';
import splitPedalChair from './courses/split-pedal-chair';
import jumpboardCardio from './courses/jumpboard-cardio';
import cadillacTowerMastery from './courses/cadillac-tower-mastery';
import prenatalPostnatal from './courses/prenatal-postnatal';
import boneSafeNeutral from './courses/bone-safe-neutral';
import jointGentleCare from './courses/joint-gentle-care';
import seniorDeskDailyReset from './courses/senior-desk-daily-reset';
import sportGolfRunner from './courses/sport-golf-runner';
import classicalReformerOrder from './courses/classical-reformer-order';
import smallClassicalPedopull from './courses/small-classical-pedopull';
import highElectricArmChair from './courses/high-electric-arm-chair';
import suspensionKonnectorMotr from './courses/suspension-konnector-motr';
import slowMicroCarriageBurn from './courses/slow-micro-carriage-burn';
import spiralWaveFascia from './courses/spiral-wave-fascia';
import stottBasiPrecision from './courses/stott-basi-precision';
import wundaLadderCadillacVault from './courses/wunda-ladder-cadillac-vault';
import wallHomePropSculpt from './courses/wall-home-prop-sculpt';
import barreAthleticCircuit from './courses/barre-athletic-circuit';

export const specialtyLessons: Readonly<Record<string, MovementLesson>> = {
  ...classical34,
  ...spineCorrectorArc,
  ...splitPedalChair,
  ...jumpboardCardio,
  ...cadillacTowerMastery,
  ...prenatalPostnatal,
  ...boneSafeNeutral,
  ...jointGentleCare,
  ...seniorDeskDailyReset,
  ...sportGolfRunner,
  ...classicalReformerOrder,
  ...smallClassicalPedopull,
  ...highElectricArmChair,
  ...suspensionKonnectorMotr,
  ...slowMicroCarriageBurn,
  ...spiralWaveFascia,
  ...stottBasiPrecision,
  ...wundaLadderCadillacVault,
  ...wallHomePropSculpt,
  ...barreAthleticCircuit,
};
