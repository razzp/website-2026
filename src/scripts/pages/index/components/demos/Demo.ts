import { findOrThrow } from 'spank-my-dom';
import { getPageMeta } from '../../../../utils';

const pageMeta = getPageMeta();

interface ProgressColours {
    foreground: string;
    background: string;
}

abstract class Demo {
    protected readonly headingElement: HTMLElement;

    public abstract duration: number;

    public abstract start(): void;
    public abstract stop(): void;
    public abstract pause(): void;
    public abstract resize(): void;
    public abstract kill(): void;

    constructor(protected container: HTMLElement) {
        this.headingElement = findOrThrow('.js-demo-heading', container);
    }

    public getProgressColours(): ProgressColours {
        return {
            foreground: pageMeta.theme.primary,
            background: pageMeta.theme.primaryContrast,
        };
    }

    public async ready(): Promise<void> {
        return;
    }

    public hide(): void {
        this.container.classList.remove('-active');
    }

    public show(): void {
        this.container.classList.add('-active');
    }
}

export { Demo, type ProgressColours };
