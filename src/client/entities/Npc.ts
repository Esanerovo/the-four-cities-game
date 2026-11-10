import Phaser from 'phaser';
import { createPlayerArt } from './playerArt';
import type { Point } from '../../shared/interaction';
import { groundFacing, type Facing } from '../../shared/characterFacing';
import { retreatVelocity, REACTION_RADIUS } from '../../shared/civilianReaction';
import { MAP, WORLD } from '../world/mapData';
import { planPedestrianPath, vehiclePedestrianObstacle } from '../../shared/pedestrianNavigation';
import { vehicleOccupiesPoint, type FootprintVehicle } from '../../shared/vehicleFootprint';
export type NpcState = 'idle' | 'walking' | 'talking' | 'unavailable';
export class Npc extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = 1;
  state: NpcState = 'idle';
  private target = 0;
  private wait = 700;
  private blockedTime = 0;
  private detour: Point[] = [];
  private label: Phaser.GameObjects.Text;
  private walkDistance = 0;
  private lastGroundPosition: Point;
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
    this.lastGroundPosition = { x, y };
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCircle(9, 9, 9).setCollideWorldBounds(true).setTint(color).setDepth(20);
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
    this.reaction = 'calm';
    if (this.state === 'walking') this.state = 'idle';
    this.label.setText(this.displayName);
    this.setVelocity(0);
  }
  private react(threat: Point | null): boolean {
    const near = threat && Math.hypot(this.x - threat.x, this.y - threat.y) < REACTION_RADIUS;
    let velocity: Point = { x: 0, y: 0 };
    if (near) {
      if (!this.escapeTrail.length) this.escapeTrail.push({ x: this.x, y: this.y });
      const last = this.escapeTrail[this.escapeTrail.length - 1];
      if (Math.hypot(this.x - last.x, this.y - last.y) > 12 && this.escapeTrail.length < 64)
        this.escapeTrail.push({ x: this.x, y: this.y });
      velocity = retreatVelocity(this, threat, MAP.layers.collisions, WORLD);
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
        if (d < 5) this.escapeTrail.pop();
        else {
          velocity = { x: (dx / d) * 48, y: (dy / d) * 48 };
          this.facing = groundFacing(velocity, this.facing);
        }
        this.reaction = this.escapeTrail.length ? 'returning' : 'calm';
      }
    } else {
      this.reaction = 'calm';
      this.label.setText(this.displayName);
      return false;
    }
    this.setVelocity(velocity.x, velocity.y);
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
  ): void {
    if (paused || this.state === 'talking' || this.state === 'unavailable') {
      this.setVelocity(0);
      return;
    }
    this.setDepth(20 + this.y / 10000);
    if (this.react(threat)) {
      this.syncGait(reducedMotion);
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
        if (distance < 7) {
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
          const velocity = { x: (dx / distance) * 48, y: (dy / distance) * 48 };
          const ahead = { x: this.x + velocity.x * 0.3, y: this.y + velocity.y * 0.3 };
          const vehicleBlocked = vehicles.some((vehicle) =>
            vehicleOccupiesPoint(ahead, vehicle, 15),
          );
          this.setVelocity(vehicleBlocked ? 0 : velocity.x, vehicleBlocked ? 0 : velocity.y);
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
              8,
              { x: 0, y: 0, width: WORLD.width, height: WORLD.height },
              52,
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
    this.syncGait(reducedMotion);
    this.label.setPosition(this.x, this.y - 30);
  }
  private syncGait(reducedMotion: boolean): void {
    const distance = Math.hypot(
      this.x - this.lastGroundPosition.x,
      this.y - this.lastGroundPosition.y,
    );
    this.lastGroundPosition.x = this.x;
    this.lastGroundPosition.y = this.y;
    if (this.state === 'walking' && distance > 0.1) this.walkDistance += distance;
    const pose =
      this.state === 'walking' && distance > 0.1 && !reducedMotion
        ? 1 + (Math.floor(this.walkDistance / 9) % 4)
        : 0;
    this.setTexture('explorer-' + pose);
  }
  override destroy(fromScene?: boolean): void {
    this.label.destroy();
    super.destroy(fromScene);
  }
}
