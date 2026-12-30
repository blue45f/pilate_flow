import type { ComponentType } from 'react';
import type { Scene } from './comparisons';
import type { Phase } from './elements';
import * as suspension from './suspension';
import * as accessories from './accessories';
import * as split from './split';
import * as chairs from './chairs';
import * as jumpboard from './jumpboard';
import * as arc from './arc';
import * as apparatus from './apparatus';
import { useChange } from './useChange';

const views = {
  squat: suspension.Squat,
  heelBridge: suspension.HeelBridge,
  pike: suspension.Pike,
  chestPress: suspension.ChestPress,
  lunge: suspension.Lunge,
  openChest: suspension.OpenChest,
  sideWave: suspension.SideWave,
  rise: suspension.Rise,
  arch: accessories.Arch,
  ballHeel: accessories.BallHeel,
  kneeLine: accessories.KneeLine,
  beanBag: accessories.BeanBag,
  poleArms: accessories.PoleArms,
  polePlie: accessories.PolePlie,
  poleBalance: accessories.PoleBalance,
  poleSeated: accessories.PoleSeated,
  wallRoll: accessories.WallRoll,
  seatedWalk: split.SeatedWalk,
  proneSwim: split.ProneSwim,
  standingWalk: split.StandingWalk,
  kneelingTurn: split.KneelingTurn,
  mermaidTurn: split.MermaidTurn,
  hoverPress: split.HoverPress,
  heelPedals: split.HeelPedals,
  sidePress: split.SidePress,
  shoulderPress: split.ShoulderPress,
  splitLunge: split.SplitLunge,
  sideSit: split.SideSit,
  rollPress: split.RollPress,
  highPress: chairs.HighPress,
  climb: chairs.Climb,
  sideClimb: chairs.SideClimb,
  chairDip: chairs.ChairDip,
  boxing: chairs.Boxing,
  salute: chairs.Salute,
  spiral: chairs.Spiral,
  raisedHeels: chairs.RaisedHeels,
  landing: jumpboard.Landing,
  tap: jumpboard.Tap,
  wide: jumpboard.Wide,
  runJump: jumpboard.RunJump,
  sideJump: jumpboard.SideJump,
  kickBack: jumpboard.KickBack,
  curlJump: jumpboard.CurlJump,
  crossJump: jumpboard.CrossJump,
  ballJump: jumpboard.BallJump,
  reachJump: jumpboard.ReachJump,
  bridgeJump: jumpboard.BridgeJump,
  ankleJump: jumpboard.AnkleJump,
  switchJump: jumpboard.SwitchJump,
  arcReach: arc.ArcReach,
  arcTwist: arc.ArcTwist,
  arcBike: arc.ArcBike,
  arcSwan: arc.ArcSwan,
  arcSide: arc.ArcSide,
  arcBridge: arc.ArcBridge,
  arcTeaser: arc.ArcTeaser,
  arcBand: arc.ArcBand,
  arcHeel: arc.ArcHeel,
  arcCircle: arc.ArcCircle,
  arcHinge: arc.ArcHinge,
  arcHip: arc.ArcHip,
  arcBalls: arc.ArcBalls,
  arcRoll: arc.ArcRoll,
  arcBreathe: arc.ArcBreathe,
  singleStrap: apparatus.SingleStrap,
  boxRotate: apparatus.BoxRotate,
  diagonal: apparatus.Diagonal,
  kFeet: apparatus.KFeet,
  kRow: apparatus.KRow,
  glide: apparatus.Glide,
  glideHinge: apparatus.GlideHinge,
  glideKnee: apparatus.GlideKnee,
  rollerBand: apparatus.RollerBand,
  bandBalance: apparatus.BandBalance,
  kBalance: apparatus.KBalance,
  bandSide: apparatus.BandSide,
  glideTurn: apparatus.GlideTurn,
} satisfies Record<Scene, ComponentType<Phase>>;

export function StudioDrawing({ scene, changed }: { scene: Scene; changed: boolean }) {
  const phase = useChange(changed);
  const View = views[scene];
  return (
    <g data-comparison={scene}>
      <View phase={phase} />
    </g>
  );
}
