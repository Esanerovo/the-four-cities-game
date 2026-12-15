import { motionPreference } from './ControlSettings';
import type { InteractionTarget, Point } from '../../shared/interaction';
import type { CityOrbitView } from '../presentation/CityOrbitView';
import { clampPillPosition, pillDisplayLabel } from '../../shared/actionPillLogic';

/**
 * Context labels for all active interaction states.
 * Values are derived from real game data; no mechanics are invented here.
 */
export type PillContext =
  | { kind: 'target'; target: InteractionTarget }
  | { kind: 'ride' }
  | { kind: 'combat' }
  | { kind: 'end-fight' }
  | null;

/** Vertical height hint per target type for anchor offset above the entity. */
function heightOffset(target: InteractionTarget): number {
  const id = target.id;
  if (id.startsWith('stop:') || id.startsWith('city-stop:') || id.startsWith('vehicle:'))
    return 110; // vehicle roof
  if (id.startsWith('npc:') || id === 'malik' || id === 'ifeoma' || id === 'efe')
    return 90; // character head
  return 72; // default (door, notice, gym)
}

/** Map a target label to a compact pill label. The source label already says "Board bus", etc. */
function pillLabel(context: PillContext): string {
  if (!context) return '';
  if (context.kind === 'ride') return pillDisplayLabel('ride', '');
  if (context.kind === 'end-fight') return pillDisplayLabel('end-fight', '');
  if (context.kind === 'combat') return pillDisplayLabel('combat', '');
  return pillDisplayLabel('target', context.target.label);
}

export interface ActionPillUpdateParams {
  /** Nearest eligible interaction target, or null. */
  target: InteractionTarget | null;
  /** Player is currently riding a transport vehicle. */
  riding: boolean;
  /** Active combat (not riding). Highest priority after riding. */
  combatActive: boolean;
  /** True when the nearest combat target is in attack range. */
  combatTargetNear: boolean;
  /** UI panel is open (pause/map/phone/inventory) — hide pill. */
  occluded: boolean;
  /** Scene is inside a building/gym/city interior — hide pill. */
  inside: boolean;
  /** CityOrbitView, used for world→screen projection. */
  cityView: CityOrbitView;
  /** Player world position (used as anchor when riding). */
  player: Point;
  /** Current camera orbit angle in radians. */
  angle: number;
  /** Current frame delta, ms. */
  delta: number;
}

/** HYSTERESIS_MS: minimum time a context must hold before the pill switches anchor. */
const HYSTERESIS_MS = 220;
/** TOP_SAFE_PX: minimum screen-y to avoid overlapping the top HUD bar. */
const TOP_SAFE_PX = 60;
/** BOTTOM_SAFE_PX: minimum clearance from the viewport bottom to avoid controls/minimap. */
const BOTTOM_SAFE_PX = 110;

export class ActionPill {
  private readonly el: HTMLDivElement;
  private lastLabel = '';
  private lastHidden = true;
  /** Smoothed screen position for Reduce Motion suppression. */
  private currentX = 0;
  private currentY = 0;
  private hysteresisTimer = 0;
  private pendingContext: PillContext = null;

  constructor() {
    const existing = document.getElementById('action-pill');
    if (existing) {
      this.el = existing as HTMLDivElement;
    } else {
      this.el = document.createElement('div');
      this.el.id = 'action-pill';
      this.el.className = 'action-pill';
      this.el.setAttribute('aria-live', 'polite');
      this.el.setAttribute('role', 'status');
      this.el.hidden = true;
      const viewport = document.querySelector('.viewport');
      if (viewport) viewport.append(this.el);
      else document.body.append(this.el);
    }
  }

  update(params: ActionPillUpdateParams): void {
    const {
      target,
      riding,
      combatActive,
      combatTargetNear,
      occluded,
      inside,
      cityView,
      player,
      delta,
    } = params;

    // Determine desired context.
    let desired: PillContext = null;
    if (riding) {
      desired = { kind: 'ride' };
    } else if (combatActive) {
      desired = combatTargetNear ? { kind: 'combat' } : { kind: 'end-fight' };
    } else if (target) {
      desired = { kind: 'target', target };
    }

    // Hysteresis: switching anchor type (riding↔target) is deferred by HYSTERESIS_MS.
    const currentKind = this.pendingContext?.kind ?? null;
    const desiredKind = desired?.kind ?? null;
    if (currentKind !== desiredKind) {
      this.hysteresisTimer += delta;
      if (this.hysteresisTimer >= HYSTERESIS_MS || this.pendingContext === null) {
        // Commit the new context once the hold has elapsed (or when starting from nothing).
        this.hysteresisTimer = 0;
        this.pendingContext = desired;
      }
      // Otherwise hold: this.pendingContext stays unchanged for the banner-free transition.
    } else {
      this.hysteresisTimer = 0;
      this.pendingContext = desired;
    }

    const context = this.pendingContext;

    // Determine visibility.
    const shouldShow = !occluded && !inside && context !== null;

    if (!shouldShow) {
      if (!this.lastHidden) {
        this.el.hidden = true;
        this.lastHidden = true;
      }
      return;
    }

    // Compute world-space anchor.
    let anchorWorld: Point;
    let heightHint: number;
    if (context!.kind === 'ride') {
      // Stable anchor on the player/vehicle ground point; fixed height so it doesn't
      // jitter when the vehicle rotates.
      anchorWorld = player;
      heightHint = 140;
    } else if (context!.kind === 'combat' || context!.kind === 'end-fight') {
      anchorWorld = player;
      heightHint = 100;
    } else {
      // target
      anchorWorld = context!.target;
      heightHint = heightOffset(context!.target);
    }

    const screen = cityView.worldToScreen(anchorWorld, heightHint);

    // Clamp within safe viewport.
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pillW = this.el.offsetWidth || 140;
    const pillH = this.el.offsetHeight || 36;
    const { x: rawX, y: rawY } = clampPillPosition({
      screenX: screen.x,
      screenY: screen.y,
      viewportW: vw,
      viewportH: vh,
      pillW,
      pillH,
      topSafe: TOP_SAFE_PX,
      bottomSafe: BOTTOM_SAFE_PX,
    });

    // Snap immediately when Reduce Motion is on; ease otherwise.
    const reduced = motionPreference.matches;
    if (this.lastHidden || reduced) {
      this.currentX = rawX;
      this.currentY = rawY;
    } else {
      const k = Math.min(1, (delta / 1000) * 18); // ~18 Hz convergence
      this.currentX += (rawX - this.currentX) * k;
      this.currentY += (rawY - this.currentY) * k;
    }

    // Write DOM only on change.
    const label = pillLabel(context);
    if (label !== this.lastLabel) {
      this.el.textContent = label;
      this.lastLabel = label;
    }

    this.el.style.transform = `translate(${Math.round(this.currentX)}px, ${Math.round(this.currentY)}px)`;
    if (this.lastHidden) {
      this.el.hidden = false;
      this.lastHidden = false;
    }
  }

  /** Whether the pill is currently visible (used to suppress the legacy banner prompt). */
  get visible(): boolean {
    return !this.lastHidden;
  }

  destroy(): void {
    this.el.remove();
  }
}
