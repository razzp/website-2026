import { assertIsNotNull } from 'bossy-boots';

interface Options {
    canvas: HTMLCanvasElement;
    dpr?: number;
}

class CanvasHelper {
    protected readonly canvas: HTMLCanvasElement;
    protected readonly canvasContext: CanvasRenderingContext2D;
    protected readonly canvasDPR: number;

    constructor(options: Options) {
        const { canvas, dpr = 1 } = options;
        const context = canvas.getContext('2d');

        assertIsNotNull(context);

        this.canvas = canvas;
        this.canvasContext = context;
        this.canvasDPR = dpr;
    }

    public clearCanvas(): void {
        const { width, height } = this.canvas;

        this.canvasContext.clearRect(0, 0, width, height);
    }

    public resizeCanvas(): void {
        const { width, height } = this.canvas.getBoundingClientRect();

        this.clearCanvas();

        this.canvas.width = width * this.canvasDPR;
        this.canvas.height = height * this.canvasDPR;

        this.canvasContext.setTransform(
            this.canvasDPR,
            0,
            0,
            this.canvasDPR,
            0,
            0,
        );
    }
}

export { CanvasHelper };
