import type Phaser from 'phaser';
import { GAME_FEEL, StopWeight } from '../../shared/gameFeel';
import { WORLD_SCALE } from '../../shared/worldScale';
import type { Player } from '../entities/Player';

/** Owned and destroyed with the city view. Positions are already projected into its sector. */
export class CharacterEffects {
  readonly dust: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly weight = new StopWeight();
  private compressed: Phaser.GameObjects.Image | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly player: Player,
  ) {
    const d = GAME_FEEL.dust;
    const texture = 'foot-dust';
    if (!scene.textures.exists(texture)) {
      const g = scene.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff).fillCircle(d.radius, d.radius, d.radius);
      g.generateTexture(texture, d.radius * 2, d.radius * 2);
      g.destroy();
    }
    // Phaser's maxParticles counts the reserve too. Limit live particles instead.
    this.dust = scene.add
      .particles(0, 0, texture, {
        reserve: d.capacity,
        maxAliveParticles: d.capacity,
        emitting: false,
        lifespan: d.fadeMs,
        speedX: { min: -d.spread, max: d.spread },
        speedY: { min: -d.rise, max: 0 },
        scale: { start: d.startScale, end: d.endScale },
        alpha: { start: d.opacity, end: 0 },
        tint: d.tint,
      })
      .setActive(false);
  }

  step(delta: number, sprite: Phaser.GameObjects.Image, x: number, y: number, depth: number): void {
    const steps = this.player.motion.consumeFootsteps();
    const running = this.player.isRunning;
    const stopping = this.player.motion.state.phase === 'stop' || this.player.gaitStopped;
    if (running && !stopping && steps > 0) {
      this.dust.setActive(true).setDepth(depth - GAME_FEEL.dust.depthOffset);
      this.dust.emitParticleAt(x, y, GAME_FEEL.dust.perContact);
    } else if (this.dust.active && this.dust.getAliveParticleCount() === 0) {
      this.dust.setActive(false);
    }
    // Directional art has restored its unmodified scale for this frame.
    const amount = this.weight.step(delta, running, stopping);
    this.compressed = amount ? sprite : null;
    if (amount) sprite.setScale(sprite.scaleX * (1 + amount), sprite.scaleY * (1 - amount));
  }

  clearDust(): void {
    if (this.dust.active) this.dust.killAll().setActive(false);
  }

  reset(): void {
    this.clearDust();
    this.player.motion.consumeFootsteps();
    this.weight.reset();
    if (this.compressed) {
      this.compressed.setScale(WORLD_SCALE.character.standingPixels / this.compressed.height);
      this.compressed = null;
    }
  }
}
