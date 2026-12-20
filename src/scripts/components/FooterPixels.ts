import { findOrThrow, getDevicePixelRatio } from 'spank-my-dom';
import { defineBreakpointValues, getBreakpoints } from '../utils';
import { CanvasHelper } from './CanvasHelper';

const ROWS = 12;

const breakpoints = getBreakpoints();

const getMaxSquareSize = defineBreakpointValues(breakpoints, {
    base: 10,
    lg: 20,
});

class FooterPixels extends CanvasHelper {
    private colour = '#fff';

    constructor() {
        const canvas = findOrThrow<HTMLCanvasElement>('.js-footer-pixels');

        super({
            canvas,
            dpr: () => getDevicePixelRatio({ round: 'up' }),
        });

        new ResizeObserver(() => {
            this.resize();
        }).observe(canvas);
    }

    public resize(): void {
        const { width } = this.getCanvasRect();
        const maxSquareSize = getMaxSquareSize();
        const columns = Math.ceil(width / maxSquareSize);
        const columnSize = Math.round(width / columns);

        this.resizeCanvasExplicit({
            width,
            height: ROWS * columnSize,
        });

        this.canvasContext.fillStyle = this.colour;

        for (let i = 0; i < ROWS; i++) {
            const probability = mapRange(i, 0, ROWS - 1, 90, 10);

            let lastX = 0;

            calculateColumnWidths(width, maxSquareSize).forEach((x) => {
                if (chance(probability)) {
                    this.canvasContext.fillRect(
                        lastX,
                        columnSize * i,
                        x,
                        columnSize,
                    );
                }

                lastX += x;
            });
        }
    }

    public setColour(colour: string): void {
        this.colour = colour;
        this.resize();
    }
}

function calculateColumnWidths(
    containerWidth: number,
    maxColumnWidth: number,
): number[] {
    const columns = Math.max(1, Math.floor(containerWidth / maxColumnWidth));
    const baseWidth = Math.floor(containerWidth / columns);
    const leftover = containerWidth % columns;

    return Array.from(
        { length: columns },
        (_, i) => baseWidth + (i < leftover ? 1 : 0),
    );
}

function chance(percent: number): boolean {
    return Math.random() * 100 < percent;
}

function mapRange(
    value: number,
    oldMin: number,
    oldMax: number,
    newMin: number,
    newMax: number,
): number {
    return newMin + ((value - oldMin) * (newMax - newMin)) / (oldMax - oldMin);
}

export { FooterPixels };
