import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import lottie, { AnimationItem } from 'lottie-web/build/player/lottie_light';

@Component({
  selector: 'app-lottie',
  standalone: true,
  template: `
    <span
      #host
      class="lottie-host"
      [style.width.px]="size()"
      [style.height.px]="size()"
      (mouseenter)="onMouseEnter()"
      (mouseleave)="onMouseLeave()"
      aria-hidden="true"
    ></span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        line-height: 0;
      }
      .lottie-host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      :host ::ng-deep svg {
        width: 100% !important;
        height: 100% !important;
        display: block;
      }
    `,
  ],
})
export class LottiePlayerComponent {
  readonly src = input.required<string>();
  readonly size = input<number>(32);
  readonly loop = input<boolean>(true);
  readonly autoplay = input<boolean>(true);
  readonly speed = input<number>(1);
  readonly playOnHover = input<boolean>(false);

  private readonly hostRef = viewChild<ElementRef<HTMLElement>>('host');
  private readonly destroyRef = inject(DestroyRef);
  private anim: AnimationItem | null = null;
  private prefersReducedMotion = false;

  constructor() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
    }

    effect(() => {
      const container = this.hostRef()?.nativeElement;
      const path = this.src();
      const loop = this.loop();
      const autoplay = this.autoplay() && !this.prefersReducedMotion;
      const speed = this.speed();

      if (!container || !path) return;

      this.destroyAnim();

      this.anim = lottie.loadAnimation({
        container,
        renderer: 'svg',
        loop,
        autoplay,
        path,
        rendererSettings: {
          preserveAspectRatio: 'xMidYMid meet',
        },
      });
      this.anim.setSpeed(speed);
    });

    this.destroyRef.onDestroy(() => this.destroyAnim());
  }

  onMouseEnter(): void {
    if (this.playOnHover() && this.anim && !this.prefersReducedMotion) {
      this.anim.setDirection(1);
      this.anim.play();
    }
  }

  onMouseLeave(): void {
    if (this.playOnHover() && this.anim && !this.autoplay()) {
      this.anim.pause();
    }
  }

  private destroyAnim(): void {
    if (this.anim) {
      this.anim.destroy();
      this.anim = null;
    }
  }
}
