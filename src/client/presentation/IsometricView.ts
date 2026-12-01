import Phaser from 'phaser';
import { project, projectedBounds } from '../../shared/isometric';
import type { Point } from '../../shared/interaction';
import { numericProperty, namedObject } from '../../shared/map';
import { MAP, WORLD, NOTICE } from '../world/mapData';
import type { Player } from '../entities/Player';
import type { Npc } from '../entities/Npc';
import { isDirectionalId, walkingPose, type DirectionalId } from '../../shared/characterFacing';
import { hasDirectionalArt, setDirectionalArt } from './directionalArt';
import type { StoryWorld } from '../story/StoryWorld';
import { CHARACTERS, type CharacterId } from '../../shared/story/characters';
import { CHARACTER_ART } from './characterArt';
import { createResidentArt } from './residentArt';
import { RESIDENT_ART } from './residentPortrait';
import { drawBuilding } from './BuildingView';
import { buildingDesign, buildingActorDepth } from '../../shared/buildingDesign';
import { placeForTarget, RESIDENTS } from '../../shared/neighborhoodLife';
interface ActorView {
  model: Player | Npc;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  label?: Phaser.GameObjects.Text;
  character?: CharacterId;
  atlas?: string;
  resident?: string;
  directionalId?: DirectionalId;
}
/** Projected presentation only. All collision, interaction and save coordinates remain unchanged. */
export class IsometricView {
  readonly bounds = projectedBounds(WORLD.width, WORLD.height);
  readonly focus: Phaser.GameObjects.Image;
  private actors: ActorView[] = [];
  private markers: { id: string; icon: Phaser.GameObjects.Container }[] = [];
  get characterFrames(): string {
    return this.actors
      .filter((actor) => actor.character)
      .map(
        (actor) => actor.character + ':' + actor.sprite.texture.key + ':' + actor.sprite.frame.name,
      )
      .join(',');
  }
  get residentFrames(): string {
    return this.actors
      .filter((actor) => actor.resident)
      .map(
        (actor) => actor.resident + ':' + actor.sprite.texture.key + ':' + actor.sprite.frame.name,
      )
      .join(',');
  }
  constructor(
    private scene: Phaser.Scene,
    player: Player,
    private world: StoryWorld,
  ) {
    this.createArt();
    createResidentArt(scene);
    this.drawNeighborhood();
    this.focus = this.addActor(player, 0xe4bd67, undefined, 'tega').sprite;
    for (const npc of world.npcs) {
      const character = CHARACTERS[npc.npcId as CharacterId];
      const resident = RESIDENTS[npc.npcId];
      this.addActor(
        npc,
        character?.color ?? 0xa8bda2,
        character?.name ?? resident?.name ?? 'Resident',
        character?.id,
        resident ? npc.npcId : undefined,
      );
    }
    for (const target of world.targets) {
      if (world.npcs.some((npc) => npc.npcId === target.id)) continue;
      const p = project(target, WORLD.height, 30);
      const icon = scene.add.container(p.x, p.y).setDepth(10000);
      const place = placeForTarget(target.id);
      icon.add(
        scene.add
          .circle(0, 0, place ? 9 : 12, place?.color ?? 0xe4bd67)
          .setStrokeStyle(2, 0x203f38),
      );
      icon.add(
        scene.add
          .text(0, 0, place ? '+' : target.id === 'notice' ? 'i' : '?', {
            fontSize: '16px',
            color: '#203f38',
            fontFamily: 'Segoe UI',
          })
          .setOrigin(0.5),
      );
      this.markers.push({ id: target.id, icon });
    }
    this.sync();
  }
  private polygon(g: Phaser.GameObjects.Graphics, points: Point[], color: number, alpha = 1): void {
    g.fillStyle(color, alpha).fillPoints(points, true);
  }
  private tile(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    elevation = 0,
  ): void {
    this.polygon(
      g,
      [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ].map((p) => project(p, WORLD.height, elevation)),
      color,
    );
  }
  private block(
    x: number,
    y: number,
    w: number,
    h: number,
    height: number,
    color: number,
  ): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setDepth(project({ x: x + w, y: y + h }, WORLD.height).y);
    const corners = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ];
    const base = corners.map((p) => project(p, WORLD.height));
    const roof = corners.map((p) => project(p, WORLD.height, height));
    const darker = Phaser.Display.Color.ValueToColor(color).darken(30).color;
    const side = Phaser.Display.Color.ValueToColor(color).darken(15).color;
    this.polygon(g, [base[1], base[2], roof[2], roof[1]], darker);
    this.polygon(g, [base[2], base[3], roof[3], roof[2]], side);
    this.polygon(g, roof, color);
    g.lineStyle(2, 0x273b37, 0.5).strokePoints(roof, true);
    // Front windows and a central door are vertical faces, not rotated roof stickers.
    const front = (t: number, z: number) => project({ x: x + w * t, y: y + h }, WORLD.height, z);
    for (const t of [0.18, 0.7])
      this.polygon(
        g,
        [front(t, 9), front(t + 0.12, 9), front(t + 0.12, 29), front(t, 29)],
        0x486c6a,
      );
    this.polygon(g, [front(0.44, 0), front(0.57, 0), front(0.57, 28), front(0.44, 28)], 0x253c38);
    return g;
  }
  private label(point: Point, text: string, elevation = 0, size = 11, color = '#314a40'): void {
    const p = project(point, WORLD.height, elevation);
    this.scene.add
      .text(p.x, p.y, text, {
        fontFamily: 'Segoe UI, Arial',
        fontSize: size + 'px',
        fontStyle: 'bold',
        color,
        backgroundColor: '#d4d6bc',
        padding: { x: 5, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(9000);
  }
  private drawNeighborhood(): void {
    const ground = this.scene.add.graphics().setDepth(-1000);
    this.tile(ground, 0, 0, WORLD.width, WORLD.height, 0xbcc5ad);
    ground.lineStyle(1, 0x9dab96, 0.35);
    for (let x = 0; x <= WORLD.width; x += 80) {
      const a = project({ x, y: 0 }, WORLD.height),
        b = project({ x, y: 1194 }, WORLD.height);
      ground.lineBetween(a.x, a.y, b.x, b.y);
    }
    for (let y = 0; y < 1194; y += 80) {
      const a = project({ x: 0, y }, WORLD.height),
        b = project({ x: WORLD.width, y }, WORLD.height);
      ground.lineBetween(a.x, a.y, b.x, b.y);
    }
    const park = namedObject(MAP, 'landmarks', 'park');
    this.tile(ground, park.x, park.y, park.width, park.height, 0x79916a);
    this.tile(ground, park.x + 205, park.y, 43, park.height, 0xc9c6a6);
    this.tile(ground, park.x, park.y + 131, park.width, 40, 0xc9c6a6);
    for (const road of MAP.layers.roads) {
      this.tile(ground, road.x - 7, road.y - 7, road.width + 14, road.height + 14, 0xe1dec4);
      this.tile(ground, road.x, road.y, road.width, road.height, 0x374348);
    }
    for (const y of [460, 1000])
      for (let x = 25; x < 1920; x += 64)
        if (!(x > 660 && x < 825) && !(x > 1360 && x < 1525))
          this.tile(ground, x, y - 2, 26, 4, 0xc0b988);
    for (const x of [760, 1460])
      for (let y = 24; y < 1175; y += 64)
        if (!(y > 355 && y < 535) && !(y > 895 && y < 1075))
          this.tile(ground, x - 2, y, 4, 26, 0xc0b988);
    const water = namedObject(MAP, 'landmarks', 'water');
    this.tile(ground, water.x, water.y, water.width, water.height, 0x3c777e);
    this.tile(ground, water.x, water.y - 16, water.width, 16, 0xd0c8a6);
    for (let y = 1234; y < 1440; y += 43)
      for (let x = 25; x < 1920; x += 90) this.tile(ground, x, y, 28, 2, 0x7caca7);
    for (const building of MAP.layers.buildings) {
      drawBuilding(this.scene, building);
      const design = buildingDesign(building);
      this.label(
        { x: building.x + building.width / 2, y: building.y + building.height / 2 },
        building.name,
        design.height + design.pitch + 12,
      );
    }
    const fountain = namedObject(MAP, 'landmarks', 'fountain'),
      f = project(fountain, WORLD.height);
    this.scene.add.ellipse(f.x, f.y, 72, 36, 0xc6c8af).setStrokeStyle(4, 0x526d5b).setDepth(f.y);
    this.scene.add.ellipse(f.x, f.y - 3, 52, 26, 0x559395).setDepth(f.y + 1);
    for (const tree of MAP.layers.trees) {
      const p = project(tree, WORLD.height),
        r = numericProperty(tree, 'radius');
      const g = this.scene.add.graphics().setDepth(p.y);
      g.fillStyle(0x254c39, 0.18).fillEllipse(p.x + 8, p.y + 3, r * 2.3, r);
      g.fillStyle(0x655741).fillRect(p.x - 4, p.y - 29, 8, 29);
      g.fillStyle(0x365d47).fillCircle(p.x, p.y - 38, r);
      g.fillStyle(0x4d7855).fillCircle(p.x - 7, p.y - 45, r * 0.75);
      g.fillStyle(0x63895b).fillCircle(p.x - 12, p.y - 50, r * 0.4);
    }
    for (const bench of MAP.layers.benches)
      this.block(bench.x - 24, bench.y - 3, 48, 12, 9, 0x9e8055);
    this.block(NOTICE.x - 24, NOTICE.y - 22, 48, 36, 28, 0xe4bd67);
    const slip = MAP.layers.story_objects.find((point) => point.name === 'vehicle_note');
    if (slip) this.block(slip.x - 22, slip.y + 20, 44, 22, 20, 0x829b92);
    for (const target of MAP.layers.story_objects.filter((point) => point.name !== 'vehicle_note'))
      this.block(target.x - 12, target.y - 9, 24, 18, 12, 0xb3a67c);
    this.label({ x: 1180, y: 1132 }, 'WARRI CREEK EDGE');
    this.label({ x: 321, y: 890 }, 'QUAYSIDE PARK');
    this.label({ x: 1220, y: 463 }, 'TRANSPORT AVENUE', 0, 10);
  }
  private createArt(): void {
    if (this.scene.textures.exists('iso-person-0')) return;
    const g = this.scene.make.graphics({ x: 0, y: 0 });
    for (let pose = 0; pose < 5; pose++) {
      g.clear();
      const stride = pose === 0 ? 0 : Math.sin(((pose - 1) * Math.PI) / 2) * 4;
      g.fillStyle(0x283d3c)
        .fillRoundedRect(14 + stride, 36, 7, 16, 2)
        .fillRoundedRect(23 - stride, 36, 7, 16, 2);
      g.fillStyle(0x182e2f)
        .fillEllipse(17 + stride, 52, 12, 5)
        .fillEllipse(27 - stride, 52, 12, 5);
      g.fillStyle(0xefdbaf)
        .fillRoundedRect(9, 23 - stride, 6, 16, 3)
        .fillRoundedRect(29, 23 + stride, 6, 16, 3);
      g.fillStyle(0xffffff).fillRoundedRect(13, 20, 19, 20, 5);
      g.fillStyle(0x8a9b89).fillRoundedRect(12, 23, 6, 17, 2);
      g.fillStyle(0xcdb184).fillCircle(22, 13, 9);
      g.fillStyle(0x25352e).fillEllipse(21, 7, 17, 10);
      g.fillStyle(0x24352f).fillCircle(26, 13, 1.5);
      g.generateTexture('iso-person-' + pose, 44, 58);
    }
    g.destroy();
  }
  private addActor(
    model: Player | Npc,
    color: number,
    name?: string,
    character?: CharacterId,
    resident?: string,
  ): ActorView {
    const p = project(model, WORLD.height);
    const shadow = this.scene.add.ellipse(p.x, p.y, 24, 12, 0x243e38, 0.25);
    const sprite = this.scene.add
      .image(p.x, p.y, 'iso-person-0')
      .setOrigin(0.5, 0.95)
      .setTint(color);
    const atlas = character
      ? CHARACTER_ART[character].atlas
      : resident
        ? RESIDENT_ART[resident]?.atlas
        : undefined;
    const frameId = character ?? resident;
    const directionalId =
      frameId && isDirectionalId(frameId) && hasDirectionalArt(this.scene, frameId)
        ? frameId
        : undefined;
    const loaded =
      atlas &&
      this.scene.textures.exists(atlas) &&
      this.scene.textures.get(atlas).has(frameId + '-0');
    if (loaded) {
      sprite
        .setTexture(atlas, frameId + '-0')
        .clearTint()
        .setOrigin(0.5, 1);
      sprite.setScale(64 / sprite.height);
    }
    if (resident && !loaded)
      sprite
        .setTexture(resident + '-0')
        .clearTint()
        .setOrigin(0.5, 0.95);
    if (directionalId) setDirectionalArt(sprite, directionalId, model.facing, 0);
    const label = name
      ? this.scene.add
          .text(p.x, p.y - 63, name, {
            fontFamily: 'Segoe UI',
            fontSize: '11px',
            color: '#203f38',
            backgroundColor: '#e5dcc1',
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(10001)
      : undefined;
    const actor = {
      model,
      sprite,
      shadow,
      label,
      character,
      atlas: loaded ? atlas : undefined,
      resident,
      directionalId,
    };
    this.actors.push(actor);
    return actor;
  }
  sync(): void {
    for (const actor of this.actors) {
      const p = project(actor.model, WORLD.height),
        pose = actor.model.texture.key.slice(-1),
        key = 'iso-person-' + pose;
      const depth = buildingActorDepth(actor.model, MAP.layers.buildings, WORLD.height);
      actor.sprite
        .setPosition(p.x + ('animation' in actor.model ? actor.model.animation.sway : 0), p.y)
        .setDepth(depth)
        .setAlpha(actor.model.alpha);
      if (actor.directionalId)
        setDirectionalArt(
          actor.sprite,
          actor.directionalId,
          'visualFacing' in actor.model
            ? actor.model.visualFacing
            : actor.model.animation.facing(actor.model.facing),
          'animation' in actor.model ? actor.model.animation.pose : walkingPose(Number(pose)),
          'gaitFrame' in actor.model ? actor.model.gaitFrame : undefined,
          'isRunning' in actor.model && actor.model.isRunning,
        );
      if (actor.directionalId)
        actor.sprite.setRotation('gaitLean' in actor.model ? actor.model.gaitLean : 0);
      else if (actor.atlas) actor.sprite.setFrame((actor.character ?? actor.resident) + '-' + pose);
      else if (actor.resident) actor.sprite.setTexture(actor.resident + '-' + pose);
      else if (actor.sprite.texture.key !== key) actor.sprite.setTexture(key);
      const velocity = actor.model.body?.velocity;
      if (!actor.directionalId && velocity && Math.abs(velocity.x - velocity.y) > 1)
        actor.sprite.setFlipX(velocity.x - velocity.y < 0);
      actor.shadow
        .setPosition(p.x, p.y)
        .setDepth(depth - 0.1)
        .setAlpha(actor.model.alpha * 0.25);
      actor.label?.setPosition(p.x, p.y - 73);
    }
    for (const marker of this.markers) {
      const target = this.world.targets.find((target) => target.id === marker.id);
      marker.icon.setAlpha(target?.eligible ? 1 : 0.2);
    }
  }
}
