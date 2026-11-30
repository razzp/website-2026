import { assertIsNotNull } from 'bossy-boots';

interface Options {
    canvas: HTMLCanvasElement;
    dpr?: number | (() => number);
}

interface ResizeOptions {
    width: number;
    height: number;
}

class CanvasHelper {
    public readonly canvas: HTMLCanvasElement;
    public readonly canvasContext: CanvasRenderingContext2D;

    private readonly canvasDpr: number | (() => number);

    constructor(options: Options) {
        const { canvas, dpr = 1 } = options;
        const context = canvas.getContext('2d');

        assertIsNotNull(context);

        this.canvas = canvas;
        this.canvasContext = context;
        this.canvasDpr = dpr;
    }

    public clearCanvas(): void {
        const { width, height } = this.canvas;

        this.canvasContext.clearRect(0, 0, width, height);
    }

    public getCanvasRect(): DOMRect {
        return this.canvas.getBoundingClientRect();
    }

    public resizeCanvas(): DOMRect {
        const rect = this.getCanvasRect();

        this.resizeCanvasExplicit(rect);

        return rect;
    }

    public resizeCanvasExplicit(options: ResizeOptions): void {
        const { width, height } = options;

        const dpr =
            typeof this.canvasDpr === 'function'
                ? this.canvasDpr()
                : this.canvasDpr;

        this.clearCanvas();

        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;

        this.canvasContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
}

export { CanvasHelper };
