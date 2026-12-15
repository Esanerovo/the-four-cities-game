import Phaser from 'phaser';
import { NpcAnimation } from '../systems/NpcAnimation';
import {
  flatActorDepth,
  flatBuildingDepth,
  vehicleViewForAngle,
  WORLD_SCALE,
} from '../../shared/worldScale';
import { vehicleGroundOffset } from '../../shared/vehicleScale';
import {
  CITY_CAMPAIGNS,
  cityAllyOpening,
  cityContactOpportunity,
  cityEndingText,
  nextCityDistrict,
  type LaterCity,
} from '../../shared/story/cityCampaign';
import {
  cityDistrictMap,
  cityEntranceFacade,
  cityFacadeUse,
  type CityBuilding,
} from '../../shared/story/cityDistrictMap';
import {
  busRouteLength,
  busRoutePosition,
  cityBusRoute,
  cityBusStop,
  type BusPoint,
} from '../../shared/story/cityBusRoute';
import { type DirectionalId, type Facing } from '../../shared/characterFacing';
import { RESIDENT_IDS } from '../../shared/neighborhoodLife';
import { movementVelocity, analogVelocity } from '../../shared/movement';
import { GroundGait } from '../../shared/locomotion';
import { setDirectionalArt } from '../presentation/directionalArt';
import { CharacterMotion } from '../systems/CharacterMotion';
import { cityFacadeRoofLift, drawCityFacadeIdentity } from '../presentation/cityFacadeIdentity';
import { bindButtonPress } from '../systems/buttonPress';
import type { TouchControls } from '../systems/TouchControls';
import type { GameUI } from '../ui';
import type { CityCampaignStore } from '../story/CityCampaignStore';
import type { Recipient } from '../../shared/story/types';
import { cityMissionInterior } from '../../shared/story/cityMissionInteriors';
import type { MapPlace, PauseMapData } from '../presentation/pauseMap';
import { mapActorHeading, northUpHeading } from '../presentation/cityMapViewport';

export interface CityCampaignOptions {
  city: LaterCity;
  touch: TouchControls;
  ui: GameUI;
  store: CityCampaignStore;
  ally: Recipient | null;
  trustedWitness: boolean;
  protectedMalik: boolean;
  paused: () => boolean;
  prompt: (available: boolean, label: string) => void;
  onExit: () => void;
  onTravel: (city: LaterCity) => void;
}

const cityName: Record<LaterCity, string> = {
  lagos: 'Lagos',
  port_harcourt: 'Port Harcourt',
  abuja: 'Abuja',
};
const nextCity: Partial<Record<LaterCity, LaterCity>> = {
  lagos: 'port_harcourt',
  port_harcourt: 'abuja',
};
const intercityTerminal = { x: 600, y: 710 };
const localNames = [
  'Sade',
  'Uche',
  'Bisi',
  'Ngozi',
  'Kunle',
  'Nana',
  'Obi',
  'Yemi',
  'Funke',
  'Chika',
  'Tari',
  'Morenike',
  'Ese',
  'Segun',
  'Kelechi',
  'Bimbo',
  'Dami',
  'Tolu',
] as const;
const localRoles: Record<LaterCity, readonly [string, string, string]> = {
  lagos: ['Commuter', 'Market vendor', 'Resident'],
  port_harcourt: ['Boat operator', 'Site worker', 'Resident'],
  abuja: ['Records clerk', 'Courier', 'Resident'],
};
const localTalk: Record<LaterCity, readonly [string, string, string]> = {
  lagos: [
    'The blue-white minibus connects the markets, offices and cargo road.',
    'Invoices travel through this street faster than anyone checks them. Ask for the public copy.',
    'People live above the shops. Keep private names out of rumours.',
  ],
  port_harcourt: [
    'The landing route and the contractor ledger tell different parts of the same journey.',
    'The work yard is open for a public inventory check; the tender files stay with staff.',
    'The project changed this neighbourhood. Ask residents what was promised.',
  ],
  abuja: [
    'The records index is public. Private witness names are not part of the search.',
    'Meeting notes move between offices, but a courier cannot verify their contents.',
    'A formal account should separate checked documents from hearsay.',
  ],
};

/** A separate connected city field; exterior Warri remains loaded beneath it. */
export class CityCampaignScene extends Phaser.Scene {
  private options!: CityCampaignOptions;
  private avatar!: Phaser.Physics.Arcade.Sprite;
  private art!: Phaser.GameObjects.Image;
  private keys!: Record<
    'w' | 'a' | 's' | 'd' | 'up' | 'down' | 'left' | 'right' | 'shift',
    Phaser.Input.Keyboard.Key
  >;
  private buildings: CityBuilding[] = [];
  private people: {
    x: number;
    y: number;
    startX: number;
    image: Phaser.GameObjects.Image;
    label: Phaser.GameObjects.Text;
    phase: number;
    animation: NpcAnimation;
    facing: Facing;
    design: DirectionalId;
    name: string;
    role: string;
    district: string;
  }[] = [];
  private header!: HTMLElement;
  private message!: HTMLElement;
  private mapButton!: HTMLButtonElement;
  private listeners = new AbortController();
  private readonly gait = new GroundGait();
  private readonly motion = new CharacterMotion('player');
  private readonly lastGroundPosition = { x: 600, y: 710 };
  private peopleClock = 0;
  private facing: Facing = 4;
  private restoreLabels: (() => void)[] = [];
  private bus!: Phaser.GameObjects.Image;
  private ride: { path: BusPoint[]; distance: number; length: number; destination: string } | null =
    null;
  private inOffice = false;

  constructor() {
    super('CityCampaign');
  }
  init(options: CityCampaignOptions): void {
    this.options = options;
    this.listeners = new AbortController();
    this.people = [];
    this.gait.reset();
    this.motion.reset();
    this.lastGroundPosition.x = 600;
    this.lastGroundPosition.y = 710;
    this.peopleClock = 0;
    this.restoreLabels = [];
    this.ride = null;
    this.inOffice = false;
  }

  create(): void {
    const map = cityDistrictMap(this.options.city);
    this.buildings = [...map.buildings];
    document.body.dataset.interior = 'city';
    this.physics.world.setBounds(0, 0, map.width, map.height);
    this.cameras.main.setBounds(0, 0, map.width, map.height).setBackgroundColor(0xb6b6a7);
    const paint = this.add.graphics().setDepth(-1000);
    paint
      .fillStyle(CITY_CAMPAIGNS[this.options.city][0].palette.ground)
      .fillRect(0, 0, map.width, map.height);
    for (const road of map.roads) {
      paint
        .fillStyle(CITY_CAMPAIGNS[this.options.city][0].palette.road)
        .fillRect(road.x, road.y, road.width, road.height);
      paint.lineStyle(2, 0xd8cfad, 0.55);
      if (road.width > road.height)
        paint.lineBetween(
          road.x,
          road.y + road.height / 2,
          road.x + road.width,
          road.y + road.height / 2,
        );
      else
        paint.lineBetween(
          road.x + road.width / 2,
          road.y,
          road.x + road.width / 2,
          road.y + road.height,
        );
    }
    for (const walk of map.sidewalks)
      paint.fillStyle(0xded5bd, 0.9).fillRect(walk.x, walk.y, walk.width, walk.height);
    const solids = this.physics.add.staticGroup();
    const floorHeight = WORLD_SCALE.architecture.referenceFloorHeightUnits;
    const facades =
      this.options.city === 'lagos'
        ? [0x829ba2, 0xb3aaa0, 0x638da1, 0xb9b1a2]
        : this.options.city === 'port_harcourt'
          ? [0x829c8f, 0xa0a993, 0x778f88, 0x9a927c]
          : [0xc3bda9, 0xb6b6ae, 0xa9b5b5, 0xd0c5aa];
    this.buildings.forEach((building, index) => {
      const g = this.add.graphics().setDepth(flatBuildingDepth(building));
      const base = facades[(index + (building.kind === 'landmark' ? 2 : 0)) % facades.length];
      const use = cityFacadeUse(this.options.city, building);
      const lift = cityFacadeRoofLift(use);
      g.fillStyle(0x333b39, 0.3).fillRect(
        building.x + 11,
        building.y + 12,
        building.width,
        building.height,
      );
      g.fillStyle(base).fillRect(building.x, building.y, building.width, building.height);
      g.fillStyle(
        this.options.city === 'lagos'
          ? 0x344b60
          : this.options.city === 'port_harcourt'
            ? 0x47645b
            : 0x777e7a,
      ).fillPoints(
        [
          { x: building.x, y: building.y },
          { x: building.x + lift, y: building.y - lift },
          { x: building.x + building.width + lift, y: building.y - lift },
          { x: building.x + building.width, y: building.y },
        ],
        true,
      );
      if (this.options.city === 'lagos') {
        g.fillStyle(0x284e63).fillRect(building.x + 13, building.y + 18, building.width - 26, 12);
        for (let x = building.x + 24; x < building.x + building.width - 16; x += 37) {
          for (
            let windowY = building.y + 47;
            windowY < building.y + building.height - 35;
            windowY += floorHeight * 0.75
          ) {
            g.fillStyle(0x416f80).fillRect(x, windowY, 25, 34);
            g.lineStyle(2, 0xc6d8d2, 0.85).lineBetween(x + 12, windowY, x + 12, windowY + 34);
          }
        }
        if (building.kind === 'residence')
          for (let y = building.y + 82; y < building.y + building.height - 20; y += 62)
            g.lineStyle(5, 0x263f48).lineBetween(
              building.x + 8,
              y,
              building.x + building.width - 8,
              y,
            );
      } else if (this.options.city === 'port_harcourt') {
        for (let y = building.y + 35; y < building.y + building.height - 16; y += 21)
          g.lineStyle(2, 0xd4dac6, 0.48).lineBetween(
            building.x + 12,
            y,
            building.x + building.width - 12,
            y,
          );
        for (let x = building.x + 28; x < building.x + building.width - 24; x += 61)
          g.fillStyle(0x395e61).fillRect(x, building.y + 56, 34, 51);
        if (building.kind === 'landmark' || building.kind === 'civic') {
          g.fillStyle(0x42544e).fillRect(
            building.x + 20,
            building.y + building.height - 63,
            72,
            44,
          );
          g.lineStyle(5, 0xd2b77c).lineBetween(
            building.x + 20,
            building.y + building.height - 63,
            building.x + 92,
            building.y + building.height - 19,
          );
        } else if (building.kind === 'residence')
          g.fillStyle(0x5a7963).fillRoundedRect(
            building.x + building.width - 77,
            building.y - 24,
            49,
            25,
            5,
          );
      } else {
        g.fillStyle(0xe3d8bc).fillRect(building.x + 12, building.y + 22, building.width - 24, 13);
        for (let x = building.x + 30; x < building.x + building.width - 26; x += 51) {
          g.fillStyle(0x596f79).fillRoundedRect(x, building.y + 59, 24, 42, 8);
          if (building.kind === 'landmark' || building.kind === 'civic')
            g.fillStyle(0xe9dfca).fillRect(x + 30, building.y + 50, 8, building.height - 72);
        }
        g.fillStyle(0xe8e0cd).fillRect(
          building.x + building.width / 2 - 56,
          building.y + building.height - 53,
          112,
          11,
        );
        g.fillStyle(0x587463).fillRoundedRect(
          building.x + 15,
          building.y + building.height - 23,
          44,
          17,
          8,
        );
        g.fillRoundedRect(
          building.x + building.width - 59,
          building.y + building.height - 23,
          44,
          17,
          8,
        );
      }
      for (let level = floorHeight; level < building.height - 20; level += floorHeight) {
        const y = building.y + building.height - level;
        g.lineStyle(3, 0xe5dec5, 0.65).lineBetween(
          building.x + 9,
          y,
          building.x + building.width - 9,
          y,
        );
      }
      if (building.kind === 'residence') {
        const railY = building.y + building.height - floorHeight;
        g.lineStyle(5, 0xe1d4af).lineBetween(
          building.x + 12,
          railY,
          building.x + building.width - 12,
          railY,
        );
      } else if (building.kind === 'civic') {
        for (const px of [building.x + 24, building.x + building.width - 24])
          g.fillStyle(0xe6ddc7, 0.8).fillRect(px, building.y + building.height - 85, 9, 77);
      }
      drawCityFacadeIdentity(g, building, this.options.city, use, lift);
      const entrance = cityEntranceFacade(building);
      g.fillStyle(0x203c49).fillRoundedRect(
        entrance.x,
        entrance.y,
        entrance.width,
        entrance.height,
        5,
      );
      g.lineStyle(4, 0xe8d3a4).strokeRoundedRect(
        entrance.x,
        entrance.y,
        entrance.width,
        entrance.height,
        5,
      );
      g.lineStyle(2, 0x7399a3).lineBetween(
        entrance.x + entrance.width / 2,
        entrance.y + 4,
        entrance.x + entrance.width / 2,
        entrance.y + entrance.height - 4,
      );
      g.fillStyle(0xf1c76c).fillCircle(
        entrance.x + entrance.width / 2 + 9,
        entrance.y + entrance.height * 0.56,
        3,
      );
      g.fillStyle(0xf1c76c).fillRect(building.door.x - 18, building.door.y - 5, 36, 7);
      this.add
        .text(building.x + building.width / 2, building.y + building.height / 2, building.name, {
          fontFamily: 'Arial',
          fontSize: building.kind === 'landmark' ? '18px' : '14px',
          color: '#fff7da',
          backgroundColor: '#18333dbb',
          padding: { x: 7, y: 4 },
          wordWrap: { width: building.width - 28 },
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(flatBuildingDepth(building) + 0.1);
      const zone = this.add.zone(
        building.x + building.width / 2,
        building.y + building.height / 2,
        building.width,
        building.height,
      );
      this.physics.add.existing(zone, true);
      solids.add(zone);
    });
    for (const [districtIndex, district] of CITY_CAMPAIGNS[this.options.city].entries()) {
      const bus = this.add
        .graphics()
        .setDepth(flatActorDepth({ x: district.center.x, y: district.center.y + 121 }));
      bus
        .fillStyle(0x1c6998)
        .fillRoundedRect(district.center.x - 55, district.center.y + 81, 110, 40, 7);
      bus.fillStyle(0xf6f4e8).fillRect(district.center.x - 39, district.center.y + 87, 78, 20);
      bus.fillStyle(0x285773).fillRect(district.center.x - 29, district.center.y + 91, 18, 12);
      bus.fillStyle(0x285773).fillRect(district.center.x + 1, district.center.y + 91, 18, 12);
      this.add
        .text(district.center.x, district.center.y + 138, 'MINIBUS STOP', {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#f5e6a7',
          backgroundColor: '#17313acc',
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(flatActorDepth({ x: district.center.x, y: district.center.y + 138 }) + 0.1);
      this.add
        .text(district.center.x, district.center.y + 118, district.name.toUpperCase(), {
          fontFamily: 'Arial',
          fontSize: '23px',
          color: '#fff5c7',
          backgroundColor: '#17313acc',
          padding: { x: 12, y: 6 },
        })
        .setOrigin(0.5)
        .setDepth(flatActorDepth({ x: district.center.x, y: district.center.y + 118 }) + 0.1);
      for (let i = 0; i < 4; i++) {
        const x = district.center.x - 75 + i * 45;
        const y = district.center.y - 120;
        const image = this.add.image(x, y, 'explorer-0').setDepth(flatActorDepth({ x, y }));
        const cityOffset =
          this.options.city === 'lagos' ? 0 : this.options.city === 'port_harcourt' ? 3 : 6;
        const design = RESIDENT_IDS[(districtIndex * 4 + i + cityOffset) % RESIDENT_IDS.length];
        const name =
          i === 0 ? district.contact : localNames[(districtIndex * 3 + i - 1) % localNames.length];
        const role = i === 0 ? 'Local contact' : localRoles[this.options.city][i - 1];
        const label = this.add
          .text(x, y - 74, name + ' · ' + role, {
            fontFamily: 'Arial',
            fontSize: '12px',
            color: '#f8f4e6',
            backgroundColor: '#163136aa',
            padding: { x: 3, y: 2 },
          })
          .setOrigin(0.5, 1)
          .setDepth(flatActorDepth({ x, y }) + 0.1);
        this.people.push({
          x,
          y,
          startX: x,
          image,
          label,
          phase: (i + 1) * 1.7,
          animation: new NpcAnimation(i),
          facing: 1,
          design,
          name,
          role,
          district: district.id,
        });
      }
    }
    this.avatar = this.physics.add
      .sprite(600, 710, 'explorer-0')
      .setCircle(10, 8, 8)
      .setCollideWorldBounds(true)
      .setVisible(false);
    this.physics.add.collider(this.avatar, solids);
    this.art = this.add.image(600, 710, 'explorer-0').setDepth(flatActorDepth({ x: 600, y: 710 }));
    this.bus = this.add
      .image(600, 743, 'premium-vehicles', 'minibus-3')
      .setScale(WORLD_SCALE.vehicles.artScale.minibus)
      .setDepth(flatActorDepth({ x: 600, y: 743 }))
      .setVisible(false);
    this.cameras.main.startFollow(this.avatar, true, 0.13, 0.13).setZoom(1);
    const frameCityStreet = () => {
      this.cameras.main.setFollowOffset(
        0,
        this.scale.height <= 440
          ? Math.min(80, this.scale.height * 0.25)
          : Math.min(120, this.scale.height * 0.18),
      );
    };
    frameCityStreet();
    this.scale.on(Phaser.Scale.Events.RESIZE, frameCityStreet);
    const keyboard = this.input.keyboard;
    if (!keyboard) throw Error('City keyboard input unavailable');
    this.keys = keyboard.addKeys({
      w: 'W',
      a: 'A',
      s: 'S',
      d: 'D',
      up: 'UP',
      down: 'DOWN',
      left: 'LEFT',
      right: 'RIGHT',
      shift: 'SHIFT',
    }) as typeof this.keys;
    keyboard.removeCapture(['W', 'A', 'S', 'D', 'SHIFT', 'E']);
    this.header = document.createElement('div');
    this.header.className = 'city-campaign-hud';
    document.getElementById('game')!.append(this.header);
    this.message = document.createElement('div');
    this.message.className = 'city-campaign-message';
    document.getElementById('game')!.append(this.message);
    this.message.textContent =
      (this.options.city === 'abuja' && this.options.store.state.choice
        ? cityEndingText(this.options.store.state.choice)
        : cityAllyOpening(this.options.city, this.options.ally)) +
      (this.options.store.warning ? ' ' + this.options.store.warning : '');
    this.mapButton = document.createElement('button');
    this.mapButton.type = 'button';
    this.mapButton.className = 'city-campaign-map-button';
    this.mapButton.textContent = 'City map';
    document.getElementById('game')!.append(this.mapButton);
    bindButtonPress(this.mapButton, () => this.openMap(), this.listeners.signal);
    this.options.store.discover(this.options.city, CITY_CAMPAIGNS[this.options.city][0].id);
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.code === 'KeyM' && !event.repeat && !this.options.paused()) this.openMap();
      },
      { signal: this.listeners.signal },
    );
    const replaceLabel = (selector: string, value: string) => {
      const node = document.querySelector<HTMLElement>(selector);
      if (!node) return;
      const previous = node.innerHTML;
      node.textContent = value;
      this.restoreLabels.push(() => {
        node.innerHTML = previous;
      });
    };
    replaceLabel('.masthead .edition', cityName[this.options.city].toUpperCase() + ' / THE TRAIL');
    replaceLabel(
      '.sidebar > .eyebrow',
      cityName[this.options.city].toUpperCase() + ' / CITY STORY',
    );
    replaceLabel('.sidebar > h1', cityName[this.options.city]);
    replaceLabel('.sidebar .map-label', cityName[this.options.city].toUpperCase());
    replaceLabel('.sidebar .section-label', 'LOCAL LEADS');
    replaceLabel('#objective-title', 'Follow the records');
    replaceLabel(
      '#objective-text',
      'Visit each named district. Check the next lead at its marked entrance.',
    );
    const oldTitle = document.title;
    document.title = 'The Four Cities — ' + cityName[this.options.city];
    this.restoreLabels.push(() => {
      document.title = oldTitle;
    });
    const clearHeldMovement = () => this.avatar.setVelocity(0);
    this.events.on(Phaser.Scenes.Events.RESUME, clearHeldMovement);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, clearHeldMovement);
      this.scale.off(Phaser.Scale.Events.RESIZE, frameCityStreet);
      if (this.inOffice && this.scene.isActive('Interior')) this.scene.stop('Interior');
      this.listeners.abort();
      this.header.remove();
      this.message.remove();
      this.mapButton.remove();
      delete document.body.dataset.interior;
      this.options.prompt(false, '');
      for (const restore of this.restoreLabels) restore();
    });
    this.updateHeader();
  }

  private nearby(): CityBuilding | 'terminal' | { stop: string } | { person: number } | null {
    if (this.ride) return null;
    if (Math.hypot(this.avatar.x - intercityTerminal.x, this.avatar.y - intercityTerminal.y) < 92)
      return 'terminal';
    const stop = CITY_CAMPAIGNS[this.options.city].find((district) => {
      const point = cityBusStop(district.center);
      return Math.hypot(this.avatar.x - point.x, this.avatar.y - point.y) < 72;
    });
    if (stop) return { stop: stop.id };
    const person = this.nearestPerson(68);
    if (person >= 0) return { person };
    return (
      this.buildings.find(
        (building) =>
          Math.hypot(this.avatar.x - building.door.x, this.avatar.y - building.door.y) < 75,
      ) ?? null
    );
  }

  private nearestPerson(radius: number): number {
    let closest = -1;
    let distance = radius;
    this.people.forEach((entry, index) => {
      const next = Math.hypot(this.avatar.x - entry.x, this.avatar.y - entry.y);
      if (next < distance) {
        closest = index;
        distance = next;
      }
    });
    return closest;
  }

  interact(): void {
    if (this.options.paused() || this.ride || this.inOffice) return;
    const target = this.nearby();
    if (!target) return;
    if (target === 'terminal') {
      this.openTerminal();
      return;
    }
    if ('stop' in target) {
      this.openLocalStop(target.stop);
      return;
    }
    if ('person' in target) {
      this.openPerson(target.person);
      return;
    }
    const district = CITY_CAMPAIGNS[this.options.city].find((item) => item.id === target.district)!;
    const current = nextCityDistrict(this.options.store.state, this.options.city);
    const available = target.kind === 'landmark' && current?.id === district.id;
    const room =
      target.kind === 'landmark' ? cityMissionInterior(this.options.city, district.id) : null;
    this.options.ui.showStory(
      target.name,
      target.kind === 'landmark'
        ? available
          ? room
            ? district.contact + ' can help you inspect the record inside. Use the marked entrance.'
            : district.contact + ': ' + district.lead + '\n' + district.activity + '.'
          : 'This entrance is open, but the next checked lead is in another district. Follow your journal.'
        : 'This is a solid building. Staff are available at its marked street entrance.',
      () => {},
    );
    document.getElementById('modal-kicker')!.textContent =
      cityName[this.options.city].toUpperCase() + ' · ' + district.name.toUpperCase();
    if (available && room)
      this.addAction('Enter ' + room.name, () => {
        this.options.ui.close();
        this.enterMissionInterior(district.id);
      });
    else if (available)
      this.addAction('Record checked lead', () => {
        this.options.store.complete(this.options.city, district.id);
        this.options.ui.close();
        this.updateHeader();
        this.message.textContent =
          'Lead recorded at ' + target.name + '. Follow the next district marker.';
      });
  }

  private enterMissionInterior(districtId: string): void {
    const room = cityMissionInterior(this.options.city, districtId);
    if (!room || this.inOffice || this.ride) return;
    this.inOffice = true;
    this.avatar.setVelocity(0);
    this.options.touch.reset();
    this.input.keyboard?.resetKeys();
    this.header.hidden = this.message.hidden = this.mapButton.hidden = true;
    const interior = this.scene.get('Interior');
    interior.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.inOffice = false;
      if (!this.scene.isSleeping('CityCampaign')) return;
      this.scene.wake('CityCampaign');
      queueMicrotask(() => {
        if (!this.scene.isActive('CityCampaign')) return;
        document.body.dataset.interior = 'city';
        this.header.hidden = this.message.hidden = this.mapButton.hidden = false;
        this.options.touch.reset();
        this.input.keyboard?.resetKeys();
        this.updateHeader();
      });
    });
    this.scene.sleep('CityCampaign');
    this.scene.launch('Interior', {
      id: room.id,
      definition: room,
      touch: this.options.touch,
      paused: this.options.paused,
      night: () => 0,
      prompt: this.options.prompt,
      onExit: () => true,
      useExternalInteract: true,
      inspectStory: () => {
        if (nextCityDistrict(this.options.store.state, this.options.city)?.id !== districtId)
          return;
        const district = CITY_CAMPAIGNS[this.options.city].find((item) => item.id === districtId)!;
        this.options.ui.showStory('Checked record · ' + district.landmark, district.lead, () => {});
        document.getElementById('modal-kicker')!.textContent =
          cityName[this.options.city].toUpperCase() + ' · INVESTIGATION';
        this.addAction('Record checked lead', () => {
          if (this.options.store.complete(this.options.city, districtId)) {
            this.message.textContent = 'Lead recorded at ' + district.landmark + '.';
          }
          this.options.ui.close();
        });
      },
    });
  }

  private addAction(label: string, action: () => void, disabled = false): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'story-choice';
    button.textContent = label;
    button.disabled = disabled;
    button.addEventListener('click', action, { signal: this.listeners.signal });
    document.getElementById('story-content')!.append(button);
  }

  private openTerminal(): void {
    const next = nextCity[this.options.city];
    const cleared = nextCityDistrict(this.options.store.state, this.options.city) === null;
    this.options.ui.showStory(
      cityName[this.options.city] + ' terminal',
      'Use the intercity service to return to Tideward. The next city route opens after all six local records are checked.' +
        (this.options.city === 'abuja' && this.options.store.state.choice
          ? '\n' + cityEndingText(this.options.store.state.choice)
          : ''),
      () => {},
    );
    document.getElementById('modal-kicker')!.textContent = 'INTERCITY TERMINAL';
    this.addAction('Return to Warri', () => {
      this.options.ui.close();
      this.options.onExit();
    });
    this.addAction('Board a blue-white district minibus', () =>
      this.openLocalStop(CITY_CAMPAIGNS[this.options.city][0].id),
    );
    if (next)
      this.addAction(
        'Travel to ' + cityName[next] + (cleared ? '' : ' · complete this city first'),
        () => {
          if (!cleared) return;
          this.options.ui.close();
          this.options.onTravel(next);
        },
        !cleared,
      );
    if (this.options.city === 'abuja' && cleared && !this.options.store.state.choice) {
      this.addAction('Protect witness names in the final account', () =>
        this.finish('protect_sources'),
      );
      this.addAction('Release the checked public records', () => this.finish('release_records'));
    }
  }

  private openLocalStop(origin: string): void {
    this.options.ui.showStory(
      'Blue-white district minibus',
      'The local minibus follows the connected street grid. Choose a district stop. Rides are free in this chapter.',
      () => {},
    );
    document.getElementById('modal-kicker')!.textContent =
      cityName[this.options.city].toUpperCase() + ' · PUBLIC TRANSPORT';
    for (const destination of CITY_CAMPAIGNS[this.options.city]) {
      if (destination.id === origin) continue;
      this.addAction('Ride to ' + destination.name, () => {
        const path = cityBusRoute(this.options.city, origin, destination.id);
        if (!path) return;
        this.ride = {
          path,
          distance: 0,
          length: busRouteLength(path),
          destination: destination.id,
        };
        this.avatar.setVelocity(0);
        if (this.avatar.body) this.avatar.body.enable = false;
        this.art.setVisible(false);
        this.bus.setVisible(true);
        this.options.touch.reset();
        this.input.keyboard?.resetKeys();
        this.options.ui.close();
        this.message.textContent = 'Riding the blue-white minibus to ' + destination.name + '…';
      });
    }
  }

  private openPerson(index: number): void {
    const person = this.people[index];
    const district = CITY_CAMPAIGNS[this.options.city].find((item) => item.id === person.district)!;
    this.options.ui.meetContact?.({
      id: this.options.city + ':' + person.district + ':' + index,
      name: person.name,
      detail: person.role + ' · ' + district.name,
    });
    const opening =
      person.role === 'Local contact'
        ? (this.options.city === 'abuja' && this.options.store.state.choice
            ? cityEndingText(this.options.store.state.choice) + ' '
            : '') +
          'I can point you to ' +
          district.landmark +
          '. Speak with staff at its marked front entrance for the record.'
        : localTalk[this.options.city][localRoles[this.options.city].indexOf(person.role)];
    this.options.ui.showStory(person.name + ' · ' + person.role, opening, () => {});
    document.getElementById('modal-kicker')!.textContent =
      cityName[this.options.city].toUpperCase() + ' · ' + district.name.toUpperCase();
    this.addAction('Ask about this district', () => {
      this.options.ui.updateStory(
        person.name + ' · ' + district.name,
        district.activity + '. ' + district.landmark + ' is the main public place nearby.',
      );
    });
    if (person.role === 'Local contact' && district === CITY_CAMPAIGNS[this.options.city][0]) {
      const opportunity = cityContactOpportunity(
        this.options.city,
        this.options.trustedWitness,
        this.options.protectedMalik,
      );
      this.addAction(
        opportunity.label,
        () => this.options.ui.updateStory(person.name + ' · source context', opportunity.text),
        !opportunity.available,
      );
    }
  }

  get riding(): boolean {
    return this.ride !== null;
  }

  pauseMap(): PauseMapData {
    const city = this.options.city;
    const map = cityDistrictMap(city);
    const next = nextCityDistrict(this.options.store.state, city);
    const places: MapPlace[] = CITY_CAMPAIGNS[city].flatMap((district): MapPlace[] => [
      {
        ...district.center,
        id: 'district:' + district.id,
        kind: 'district',
        name: district.name,
        description: district.landmark + ' · ' + district.activity,
      },
      {
        ...cityBusStop(district.center),
        id: 'stop:' + district.id,
        kind: 'stop',
        name: district.name + ' minibus stop',
        description: 'Blue-white minibus · Connects the city districts.',
      },
    ]);
    places.push({
      ...intercityTerminal,
      id: 'terminal',
      kind: 'stop',
      name: cityName[city] + ' intercity terminal',
      description: 'Intercity coach to Warri and unlocked cities.',
    });
    const destination =
      next &&
      map.buildings.find(
        (building) => building.kind === 'landmark' && building.district === next.id,
      );
    if (destination && next) {
      places.push({
        ...destination.door,
        id: 'mission:' + next.id,
        kind: 'mission',
        name: next.landmark,
        description: 'Current lead · ' + next.activity,
      });
    }
    const ride = this.ride;
    const routePose = ride && busRoutePosition(ride.path, ride.distance);
    return {
      city: cityName[city],
      bounds: { x: 0, y: 0, width: map.width, height: map.height },
      roads: map.roads,
      buildings: map.buildings,
      places,
      player: {
        x: routePose?.x ?? this.avatar.x,
        y: routePose?.y ?? this.avatar.y,
        heading: routePose
          ? northUpHeading({ x: Math.cos(routePose.angle), y: Math.sin(routePose.angle) })
          : mapActorHeading(this.facing),
        description: ride
          ? 'Riding the district minibus'
          : this.inOffice
            ? 'Street entrance'
            : 'On foot',
      },
    };
  }

  private openMap(): void {
    if (this.options.paused()) return;
    const next = nextCityDistrict(this.options.store.state, this.options.city);
    this.options.ui.showStory(
      cityName[this.options.city] + ' · district map',
      next
        ? 'Current lead: ' +
            next.name +
            ' · ' +
            next.landmark +
            '. Reach its marked street entrance to check the record.'
        : 'All six district records are checked. Return to the intercity terminal for the next route.',
      () => {},
    );
    document.getElementById('modal-kicker')!.textContent = 'CITY MAP · DISCOVERED PLACES';
    const grid = document.createElement('div');
    grid.className = 'city-campaign-map-grid';
    for (const district of CITY_CAMPAIGNS[this.options.city]) {
      const discovered = this.options.store.state.discovered[this.options.city].includes(
        district.id,
      );
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'city-campaign-map-place';
      card.disabled = !discovered;
      card.textContent = discovered
        ? district.name + (next?.id === district.id ? ' · NEXT LEAD' : '')
        : 'Undiscovered district';
      if (discovered)
        bindButtonPress(
          card,
          () =>
            this.options.ui.updateStory(
              district.name + ' · ' + district.landmark,
              district.activity +
                '. Contact: ' +
                district.contact +
                '. The marked entrance faces the connected street.',
            ),
          this.listeners.signal,
        );
      grid.append(card);
    }
    document.getElementById('story-content')!.append(grid);
  }

  private finish(choice: 'protect_sources' | 'release_records'): void {
    this.options.store.choose(choice);
    this.options.ui.close();
    this.updateHeader();
    this.message.textContent = cityEndingText(choice);
  }

  private updateHeader(): void {
    const next = nextCityDistrict(this.options.store.state, this.options.city);
    const title = document.getElementById('objective-title');
    const detail = document.getElementById('objective-text');
    if (title)
      title.textContent = next
        ? 'Next: ' + next.name
        : this.options.city === 'abuja' && !this.options.store.state.choice
          ? 'Make the final decision'
          : 'City route complete';
    if (detail)
      detail.textContent = next
        ? 'Reach ' +
          next.landmark +
          ' at its marked street entrance. Contact: ' +
          next.contact +
          '.'
        : this.options.city === 'abuja' && !this.options.store.state.choice
          ? 'Return to the intercity terminal and decide what the checked account can disclose.'
          : 'Return to the intercity terminal for the next route or Warri.';
    this.header.textContent =
      cityName[this.options.city] +
      ' · ' +
      this.options.store.state.completed[this.options.city].length +
      '/6 leads · ' +
      (next
        ? 'Next: ' + next.name + ' / ' + next.landmark
        : 'City route complete · return to terminal');
  }

  clearInput(): void {
    this.input.keyboard?.resetKeys();
    this.avatar.setVelocity(0);
    this.motion.reset();
  }

  update(_time: number, delta: number): void {
    if (!this.avatar) return;
    const frozen = this.options.paused() || document.hidden;
    if (!frozen) this.peopleClock += Math.min(delta, 100);
    if (frozen) this.physics.world.pause();
    else this.physics.world.resume();
    const ridingThisFrame = this.ride !== null;
    if (!frozen && this.ride) {
      this.motion.reset();
      const ride = this.ride;
      ride.distance = Math.min(ride.length, ride.distance + Math.min(delta, 100) * 0.65);
      const point = busRoutePosition(ride.path, ride.distance);
      this.bus
        .setFrame('minibus-' + vehicleViewForAngle(point.angle))
        .setPosition(point.x, point.y + vehicleGroundOffset('minibus'))
        .setDepth(flatActorDepth(point) + 1);
      this.avatar.setPosition(point.x, point.y).setVelocity(0);
      if (ride.distance >= ride.length) {
        const destination = CITY_CAMPAIGNS[this.options.city].find(
          (district) => district.id === ride.destination,
        )!;
        this.ride = null;
        this.bus.setVisible(false);
        this.art.setVisible(true);
        if (this.avatar.body) {
          this.avatar.body.enable = true;
          this.avatar.body.reset(point.x, point.y);
        }
        this.message.textContent =
          'Arrived at ' + destination.name + '. ' + destination.landmark + ' is nearby.';
      }
    } else if (frozen || this.ride) {
      this.avatar.setVelocity(0);
      this.motion.reset();
    } else {
      const move = this.options.touch.active
        ? analogVelocity(this.options.touch.x, this.options.touch.y, this.options.touch.running)
        : movementVelocity(
            {
              left: this.keys.a.isDown || this.keys.left.isDown,
              right: this.keys.d.isDown || this.keys.right.isDown,
              up: this.keys.w.isDown || this.keys.up.isDown,
              down: this.keys.s.isDown || this.keys.down.isDown,
            },
            this.keys.shift.isDown || this.options.touch.running,
          );
      const velocity = this.motion.step(move.x, move.y, delta);
      this.avatar.setVelocity(velocity.x, velocity.y);
      if (move.x || move.y) this.facing = this.motion.state.facing;
    }
    this.art.setPosition(this.avatar.x, this.avatar.y).setDepth(flatActorDepth(this.avatar));
    const distance = Math.hypot(
      this.avatar.x - this.lastGroundPosition.x,
      this.avatar.y - this.lastGroundPosition.y,
    );
    this.lastGroundPosition.x = this.avatar.x;
    this.lastGroundPosition.y = this.avatar.y;
    if (frozen || ridingThisFrame) this.gait.reset();
    else {
      this.gait.advance(distance, delta, this.keys.shift.isDown || this.options.touch.running);
      this.motion.recordTravel(distance);
    }
    setDirectionalArt(
      this.art,
      'tega',
      this.facing,
      this.gait.pose,
      this.gait.frame,
      this.gait.running,
    );
    this.art.setRotation(this.gait.lean(this.facing));
    const labelledPerson = this.nearestPerson(86);
    for (const [index, person] of this.people.entries()) {
      const nextX = person.startX + Math.sin(this.peopleClock / 1800 + person.phase) * 18;
      const distance = Math.abs(nextX - person.x);
      if (distance > 0.1) person.facing = nextX > person.x ? 1 : 5;
      person.x = nextX;
      person.animation.step(frozen ? 0 : delta, distance, distance > 0.1 ? 'walk' : 'idle');
      person.image
        .setPosition(person.x + person.animation.sway, person.y)
        .setDepth(flatActorDepth(person));
      person.label.setPosition(person.x, person.y - 74).setDepth(flatActorDepth(person) + 0.1);
      person.label.setVisible(!this.ride && index === labelledPerson);
      setDirectionalArt(
        person.image,
        person.design,
        person.animation.facing(person.facing),
        person.animation.pose,
      );
    }
    if (!frozen && !this.ride) {
      const district = CITY_CAMPAIGNS[this.options.city].find(
        (entry) => Math.hypot(this.avatar.x - entry.center.x, this.avatar.y - entry.center.y) < 360,
      );
      if (district && this.options.store.discover(this.options.city, district.id))
        this.message.textContent = this.message.textContent?.startsWith('Arrived at ')
          ? this.message.textContent + ' Discovered: ' + district.name + '.'
          : 'Discovered: ' + district.name + '. Open City map for local places.';
    }
    const target = this.nearby();
    const prompt =
      target === 'terminal'
        ? 'Use intercity terminal'
        : target && 'stop' in target
          ? 'Board district minibus'
          : target && 'person' in target
            ? 'Talk to ' + this.people[target.person].name
            : target
              ? 'Talk at ' + target.name
              : '';
    this.options.prompt(!!target, prompt);
    if (import.meta.env.DEV)
      this.game.canvas.dataset.cityCampaign = JSON.stringify({
        city: this.options.city,
        x: Math.round(this.avatar.x),
        y: Math.round(this.avatar.y),
        target:
          target === 'terminal'
            ? 'terminal'
            : target && 'stop' in target
              ? 'stop:' + target.stop
              : target && 'person' in target
                ? 'person:' + target.person
                : (target?.id ?? ''),
        completed: this.options.store.state.completed[this.options.city].length,
        riding: !!this.ride,
        busFrame: this.ride ? this.bus.frame.name : '',
        busRotation: this.bus.rotation,
        peopleClock: Math.round(this.peopleClock),
        firstPersonX: Math.round(this.people[0]?.x ?? 0),
        labelledPerson,
      });
  }
}
