import Phaser from 'phaser';
import { createPlayerArt } from './playerArt';
import type { Point } from '../../shared/interaction';
import { groundFacing, type Facing } from '../../shared/characterFacing';
import { retreatVelocity, REACTION_RADIUS } from '../../shared/civilianReaction';
import { MAP, WORLD } from '../world/mapData';
import {
  EXPANDED_BOUNDS,
  EXPANSION_SOLIDS,
  EXPANSION_ROADS,
  LOCAL_STREETS,
} from '../../shared/tidewardExpansion';
import { planPedestrianPath, vehiclePedestrianObstacle } from '../../shared/pedestrianNavigation';
import type { FootprintVehicle } from '../../shared/vehicleFootprint';
import { NpcSteering } from '../systems/NpcSteering';
import type { PedestrianGrid } from '../../shared/pedestrianSpacing';
import { NpcAnimation } from '../systems/NpcAnimation';
export type NpcState = 'idle' | 'walking' | 'talking' | 'unavailable';
export class Npc extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = 1;
  state: NpcState = 'idle';
  private target = 0;
  private wait = 700;
  private blockedTime = 0;
  private detour: Point[] = [];
  private label: Phaser.GameObjects.Text;
  readonly animation: NpcAnimation;
  private lastGroundPosition: Point;
  /** Forwarded so IsometricView.sync() can pass the raw frame index to setDirectionalArt. */
  get gaitFrame(): number {
    return this.animation.frame;
  }
  /** Forwarded so IsometricView.sync() can select the run atlas for NPC directional art. */
  get isRunning(): boolean {
    return this.animation.isRunning;
  }
  private readonly steering = new NpcSteering();
  reaction: 'calm' | 'alert' | 'retreating' | 'returning' = 'calm';
  private escapeTrail: Point[] = [];
  private displayName: string;
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly npcId: string,
    name: string,
    color: number,
    private route: readonly Point[] = [],
  ) {
    createPlayerArt(scene);
    super(scene, x, y, 'explorer-0');
    this.displayName = name;
    this.animation = new NpcAnimation(npcId.length % 7);
    this.lastGroundPosition = { x, y };
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCircle(18, 0, 0).setCollideWorldBounds(true).setTint(color).setDepth(20);
    this.label = scene.add
      .text(x, y - 30, name, {
        fontFamily: 'Segoe UI, Arial',
        fontSize: '11px',
        color: '#182e2e',
        backgroundColor: '#e5dcc1',
        padding: { x: 5, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(40);
  }
  talkTo(player: Point): void {
    this.facing = groundFacing({ x: player.x - this.x, y: player.y - this.y }, this.facing);
    this.state = 'talking';
    this.animation.step(0, 0, 'idle');
    this.steering.reset();
    this.setVelocity(0);
    this.setTexture('explorer-0');
    this.setRotation(Math.atan2(player.y - this.y, player.x - this.x) + Math.PI / 2);
  }
  endTalk(): void {
    if (this.state === 'talking') {
      this.state = 'idle';
      this.wait = 350;
    }
  }
  setAvailable(available: boolean): void {
    if (!available) {
      this.state = 'unavailable';
      this.animation.step(0, 0, 'idle');
      this.setVelocity(0);
      this.setAlpha(0.35);
    } else if (this.state === 'unavailable') {
      this.state = 'idle';
      this.setAlpha(1);
    }
  }
  resetReaction(): void {
    const anchor = this.escapeTrail[0];
    if (anchor && this.body instanceof Phaser.Physics.Arcade.Body)
      this.body.reset(anchor.x, anchor.y);
    this.lastGroundPosition = { x: this.x, y: this.y };
    this.escapeTrail = [];
    this.detour = [];
    this.steering.reset();
    this.reaction = 'calm';
    if (this.state === 'walking') this.state = 'idle';
    this.label.setText(this.displayName);
    this.setVelocity(0);
  }
  private react(threat: Point | null, delta: number): boolean {
    const near = threat && Math.hypot(this.x - threat.x, this.y - threat.y) < REACTION_RADIUS;
    let velocity: Point = { x: 0, y: 0 };
    if (near) {
      if (!this.escapeTrail.length) this.escapeTrail.push({ x: this.x, y: this.y });
      const last = this.escapeTrail[this.escapeTrail.length - 1];
      if (Math.hypot(this.x - last.x, this.y - last.y) > 24 && this.escapeTrail.length < 64)
        this.escapeTrail.push({ x: this.x, y: this.y });
      velocity =
        this.npcId === 'ifeoma'
          ? retreatVelocity(
              this,
              threat,
              [...MAP.layers.collisions, ...EXPANSION_SOLIDS],
              EXPANDED_BOUNDS,
            )
          : retreatVelocity(this, threat, MAP.layers.collisions, WORLD);
      // Keep every retreat segment in the bounded return trail, even in a very long encounter.
      if (this.escapeTrail.length >= 64) velocity = { x: 0, y: 0 };
      this.reaction = velocity.x || velocity.y ? 'retreating' : 'alert';
      this.facing = groundFacing({ x: threat.x - this.x, y: threat.y - this.y }, this.facing);
    } else if (this.escapeTrail.length) {
      // Stay clear until the encounter ends, then retrace the known safe trail.
      if (threat) this.reaction = 'alert';
      else {
        const goal = this.escapeTrail[this.escapeTrail.length - 1],
          dx = goal.x - this.x,
          dy = goal.y - this.y,
          d = Math.hypot(dx, dy);
        if (d < 10) this.escapeTrail.pop();
        else {
          velocity = { x: (dx / d) * 72, y: (dy / d) * 72 };
          this.facing = groundFacing(velocity, this.facing);
        }
        this.reaction = this.escapeTrail.length ? 'returning' : 'calm';
      }
    } else {
      this.reaction = 'calm';
      this.label.setText(this.displayName);
      return false;
    }
    const eased = this.steering.motion.step(velocity.x, velocity.y, delta);
    this.setVelocity(eased.x, eased.y);
    this.state = velocity.x || velocity.y ? 'walking' : 'idle';
    this.label
      .setText(
        this.displayName +
          (this.reaction === 'returning'
            ? ' · Returning'
            : this.reaction === 'calm'
              ? ''
              : ' · Keeping clear'),
      )
      .setPosition(this.x, this.y - 30);
    return true;
  }
  tick(
    delta: number,
    paused: boolean,
    reducedMotion: boolean,
    threat: Point | null = null,
    vehicles: readonly FootprintVehicle[] = [],
    peers: readonly Point[] | PedestrianGrid<Point> = [],
    player: Point | null = null,
  ): void {
    if (paused || this.state === 'talking' || this.state === 'unavailable') {
      this.setVelocity(0);
      this.steering.reset();
      return;
    }
    this.setDepth(20 + this.y / 10000);
    if (this.react(threat, delta)) {
      this.syncGait(delta, reducedMotion);
      return;
    }
    if (this.route.length) {
      if (this.wait > 0) {
        this.wait -= delta;
        this.state = 'idle';
        this.setVelocity(0);
      } else {
        const goal = this.detour[0] ?? this.route[this.target],
          dx = goal.x - this.x,
          dy = goal.y - this.y,
          distance = Math.hypot(dx, dy);
        if (distance < 14) {
          if (this.detour.length) this.detour.shift();
          else {
            this.target = (this.target + 1) % this.route.length;
            this.wait = 900;
          }
          this.state = 'idle';
          this.setVelocity(0);
        } else {
          this.state = 'walking';
          this.facing = groundFacing({ x: dx, y: dy }, this.facing);
          const velocity = this.steering.step(
            this,
            (dx / distance) * 72,
            (dy / distance) * 72,
            delta,
            vehicles,
            peers,
            player,
            MAP.layers.collisions,
            'wide',
            [...MAP.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS],
          );
          const vehicleBlocked = velocity.x === 0 && velocity.y === 0;
          this.setVelocity(velocity.x, velocity.y);
          this.setRotation(Math.atan2(dy, dx) + Math.PI / 2);
          const body = this.body;
          if (
            vehicleBlocked ||
            (body instanceof Phaser.Physics.Arcade.Body &&
              (body.blocked.up || body.blocked.down || body.blocked.left || body.blocked.right))
          )
            this.blockedTime += Math.min(delta, 100);
          else this.blockedTime = 0;
          if (this.blockedTime > 800) {
            const path = planPedestrianPath(
              this,
              this.route[this.target],
              [
                ...MAP.layers.collisions,
                ...vehicles.map((vehicle) => vehiclePedestrianObstacle(vehicle)),
              ],
              16,
              { x: 0, y: 0, width: WORLD.width, height: WORLD.height },
              104,
            );
            this.detour = path ?? [];
            // An unreachable or occupied destination waits and retries; it never cuts through a wall.
            if (!path) this.wait = 1000;
            this.blockedTime = 0;
            this.setVelocity(0);
          }
        }
      }
    }
    this.syncGait(delta, reducedMotion);
    this.label.setPosition(this.x, this.y - 30);
  }
  private syncGait(delta: number, reducedMotion: boolean): void {
    const distance = Math.hypot(
      this.x - this.lastGroundPosition.x,
      this.y - this.lastGroundPosition.y,
    );
    this.lastGroundPosition.x = this.x;
    this.lastGroundPosition.y = this.y;
    if (this.state === 'walking') this.steering.motion.recordTravel(distance);
    this.animation.step(
      delta,
      distance,
      this.state === 'walking' ? (this.reaction === 'retreating' ? 'run' : 'walk') : 'idle',
      reducedMotion,
    );
    this.setTexture('explorer-' + this.animation.pose);
  }
  override destroy(fromScene?: boolean): void {
    this.label.destroy();
    super.destroy(fromScene);
  }
}
