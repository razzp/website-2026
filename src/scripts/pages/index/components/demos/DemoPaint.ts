import { findOrThrow } from 'spank-my-dom';
import { getPageMeta } from '../../../../utils';
import { Demo, type ProgressColours } from './Demo';

const pageMeta = getPageMeta();

class DemoPaint extends Demo {
    private readonly video: HTMLVideoElement;

    public override duration = 4;

    constructor() {
        const container = findOrThrow<HTMLElement>('.js-demo-paint');

        super(container);

        this.video = findOrThrow('video', container);
    }

    public override getProgressColours(): ProgressColours {
        return {
            foreground: `hsl(${Math.random() * 360}, 75%, 40%)`,
            background: pageMeta.theme.primary,
        };
    }

    public override ready(): Promise<void> {
        return new Promise((resolve) => {
            if (this.video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
                return void resolve();
            }

            this.video.addEventListener('canplay', () => resolve());
        });
    }

    public override start(): void {
        this.video.play();
    }

    public override stop(): void {
        this.video.currentTime = 0;
        this.video.pause();
    }

    public override pause(): void {
        this.video.pause();
    }

    public override resize(): void {
        // noop
    }

    public override kill(): void {
        // noop
    }
}

export { DemoPaint };
