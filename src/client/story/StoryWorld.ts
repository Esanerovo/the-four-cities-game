import Phaser from 'phaser';
import { validateChapterWorld } from '../../shared/story/world';
import { CHARACTERS, type CharacterId } from '../../shared/story/characters';
import {
  nearestInteraction,
  routeIsClear,
  type InteractionTarget,
  type Point,
} from '../../shared/interaction';
import { MAP, NOTICE } from '../world/mapData';
import { Npc } from '../entities/Npc';
import { buildingTargets, RESIDENTS } from '../../shared/neighborhoodLife';
import type { FootprintVehicle } from '../../shared/vehicleFootprint';
import { PedestrianGrid } from '../../shared/pedestrianSpacing';
export class StoryWorld {
  readonly npcs: Npc[] = [];
  private readonly pedestrianGrid = new PedestrianGrid<Npc>();
  readonly targets: InteractionTarget[] = [
    {
      id: 'notice',
      label: 'Read neighborhood notice',
      x: NOTICE.x,
      y: NOTICE.y,
      radius: NOTICE.radius,
      eligible: true,
      ignoreSolid: 'notice-solid',
    },
  ];
  private icons = new Map<string, Phaser.GameObjects.Container>();
  constructor(
    private scene: Phaser.Scene,
    obstacles: Phaser.Physics.Arcade.StaticGroup,
  ) {
    validateChapterWorld(MAP);
    for (const point of MAP.layers.npcs ?? []) {
      const character = CHARACTERS[point.name as CharacterId];
      if (!character || character.presence !== 'physical')
        throw new Error('Unknown map NPC: ' + point.name);
      this.addNpc(point.name, character.name, character.color, point, obstacles);
      this.targets.push({
        id: point.name,
        label: 'Talk to ' + character.name,
        x: point.x,
        y: point.y,
        radius: 88,
        eligible: true,
      });
    }
    for (const point of MAP.layers.citizens ?? []) {
      const route = (MAP.layers.routes ?? [])
        .filter((o) => o.name.startsWith(point.name + '_'))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (!route.length || !routeIsClear([point, ...route], MAP.layers.collisions, 9))
        throw new Error('Unsafe NPC route: ' + point.name);
      const profile = RESIDENTS[point.name];
      if (!profile) throw new Error('Unknown resident profile: ' + point.name);
      this.addNpc(point.name, profile.name, profile.color, point, obstacles, route);
      this.targets.push({
        id: point.name,
        label: 'Talk to ' + profile.name,
        x: point.x,
        y: point.y,
        radius: 48,
        eligible: true,
      });
    }
    for (const point of MAP.layers.story_objects ?? []) {
      const label = {
        vehicle_note: 'Inspect recovery slip',
        delivery_record: 'Read delivery record',
        meridian_record: 'Inspect Meridian file',
      }[point.name];
      if (!label) throw new Error('Unknown story object: ' + point.name);
      const circle = scene.add.circle(0, 0, 13, 0xe4bd67).setStrokeStyle(2, 0x273f38);
      const text = scene.add
        .text(0, 0, '?', { fontSize: '16px', color: '#233e36', fontFamily: 'Segoe UI' })
        .setOrigin(0.5);
      const icon = scene.add.container(point.x, point.y, [circle, text]).setDepth(8).setAlpha(0.25);
      this.icons.set(point.name, icon);
      this.targets.push({
        id: point.name,
        label,
        x: point.x,
        y: point.y,
        radius: 78,
        eligible: false,
      });
    }
    this.targets.push(...buildingTargets(MAP));
    // Static recovery vehicle: an investigation prop, not a drivable vehicle.
    const slip = MAP.layers.story_objects.find((o) => o.name === 'vehicle_note');
    if (slip) {
      const vehicle = scene.add.graphics().setDepth(2);
      vehicle.fillStyle(0x314b48).fillRoundedRect(slip.x - 22, slip.y + 20, 44, 22, 4);
      vehicle.fillStyle(0x829b92).fillRect(slip.x - 14, slip.y + 23, 10, 14);
      vehicle
        .fillStyle(0xc9b886)
        .fillRect(slip.x + 16, slip.y + 23, 3, 5)
        .fillRect(slip.x + 16, slip.y + 33, 3, 5);
    }
  }
  private addNpc(
    id: string,
    name: string,
    color: number,
    point: Point,
    obstacles: Phaser.Physics.Arcade.StaticGroup,
    route: readonly Point[] = [],
  ): void {
    if (!routeIsClear([point], MAP.layers.collisions, 9))
      throw new Error('NPC spawn inside solid: ' + id);
    const npc = new Npc(this.scene, point.x, point.y, id, name, color, route);
    this.scene.physics.add.collider(npc, obstacles);
    this.npcs.push(npc);
  }
  nearest(player: Point): InteractionTarget | null {
    return nearestInteraction(
      player,
      this.targets.filter((t) => !this.npcs.some((n) => n.npcId === t.id && n.reaction !== 'calm')),
      MAP.layers.collisions,
    );
  }
  setEligible(id: string, eligible: boolean): void {
    const target = this.targets.find((t) => t.id === id);
    if (target) target.eligible = eligible;
    this.icons.get(id)?.setAlpha(eligible ? 1 : 0.25);
  }
  beginTalk(id: string, player: Point): Npc | undefined {
    const npc = this.npcs.find((n) => n.npcId === id);
    npc?.talkTo(player);
    return npc;
  }
  tick(
    delta: number,
    paused: boolean,
    reducedMotion: boolean,
    threat: Point | null = null,
    vehicles: readonly FootprintVehicle[] = [],
    player: Point | null = null,
  ): void {
    this.pedestrianGrid.rebuild(this.npcs);
    for (const npc of this.npcs) {
      npc.tick(delta, paused, reducedMotion, threat, vehicles, this.pedestrianGrid, player);
      const target = this.targets.find((t) => t.id === npc.npcId);
      if (target) {
        target.x = npc.x;
        target.y = npc.y;
      }
    }
  }
}
