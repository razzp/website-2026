import { assertIsNotNull } from 'bossy-boots';
import { gsap } from 'gsap';
import { findOrThrow, getDevicePixelRatio } from 'spank-my-dom';
import { degreesToRadians, getPageMeta } from '../../../../utils';
import { Demo, type ProgressColours } from './Demo';

const pageMeta = getPageMeta();

interface Cell {
    angleRadians: number;
    distance: number;
    x: number;
    y: number;
}

class DemoEnergy extends Demo {
    private readonly displacementMap: SVGFEDisplacementMapElement;
    private readonly turbulence: SVGFETurbulenceElement;

    private readonly canvas: HTMLCanvasElement;
    private readonly context: CanvasRenderingContext2D;

    private timeline: gsap.core.Timeline | null = null;

    public override duration = 4;

    constructor() {
        const container = findOrThrow<HTMLElement>('.js-demo-energy');

        super(container);

        const filter = findOrThrow<SVGFilterElement>('svg filter', container);

        this.displacementMap = findOrThrow('feDisplacementMap', filter);
        this.turbulence = findOrThrow('feTurbulence', filter);

        const canvas = findOrThrow('canvas', container);
        const context = canvas.getContext('2d');

        assertIsNotNull(context);

        this.canvas = canvas;
        this.context = context;
    }

    public override getProgressColours(): ProgressColours {
        return {
            foreground: pageMeta.theme.primaryContrast,
            background: pageMeta.theme.primary,
        };
    }

    public override start(): void {
        this.timeline?.play();
    }

    public override stop(): void {
        this.timeline?.pause(0);
    }

    public override pause(): void {
        this.timeline?.pause();
    }

    public override resize(): void {
        // Clean up previous state.

        this.kill();

        // Initialise.

        const canvas = this.canvas;
        const context = this.context;

        const dpr = getDevicePixelRatio({ max: 2 });
        const canvasRect = canvas.getBoundingClientRect();
        const headingRect = this.headingElement.getBoundingClientRect();

        canvas.width = canvasRect.width * dpr;
        canvas.height = canvasRect.height * dpr;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);

        const columnWidth = getColumnSize(canvasRect.width, 80);
        const totalColumns = canvasRect.width / columnWidth;
        const totalRows = Math.floor(canvasRect.height / columnWidth);
        const offsetY = (canvasRect.height - totalRows * columnWidth) / 2;

        const cells: Cell[] = [];

        const size = columnWidth / 2;
        const sizeHalf = size / 2;
        const tipSize = size / 4;

        context.strokeStyle = 'white';
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.lineWidth = size / 10;

        const renderArrow = () => {
            context.beginPath();
            context.moveTo(-sizeHalf, 0);
            context.lineTo(sizeHalf, 0);
            context.lineTo(sizeHalf - tipSize, -tipSize);
            context.moveTo(sizeHalf, 0);
            context.lineTo(sizeHalf - tipSize, tipSize);
            context.stroke();
        };

        for (let r = 0; r < totalRows; r++) {
            for (let c = 0; c < totalColumns; c++) {
                const x = columnWidth * c;
                const y = offsetY + columnWidth * r;

                const cellRect = DOMRectReadOnly.fromRect({
                    x: canvasRect.x + x,
                    y: canvasRect.y + y,
                    width: columnWidth,
                    height: columnWidth,
                });

                if (!isIntersecting(headingRect, cellRect)) {
                    const offsetX = x + columnWidth / 2;
                    const offsetY = y + columnWidth / 2;

                    const { angle, distance } = getAngleAndDistance(
                        headingRect,
                        canvasRect,
                        offsetX,
                        offsetY,
                    );

                    cells.push({
                        angleRadians: angle,
                        distance: distance,
                        x: offsetX,
                        y: offsetY,
                    });
                }
            }
        }

        const tweenProps = {
            scale: 0,
            glow: 0,
        };

        const timeline = gsap
            .timeline({
                onUpdate: () => {
                    context.clearRect(0, 0, canvas.width, canvas.height);

                    for (const { angleRadians, x, y } of cells) {
                        context.save();
                        context.translate(x, y);
                        context.rotate(angleRadians);
                        renderArrow();
                        context.restore();
                    }

                    this.headingElement.style.setProperty(
                        '--glow',
                        `${tweenProps.glow}`,
                    );

                    this.displacementMap.setAttribute(
                        'scale',
                        `${tweenProps.scale}`,
                    );

                    this.turbulence.setAttribute(
                        'baseFrequency',
                        `${Math.random() * 0.1}`,
                    );
                },
                repeat: 1,
                yoyo: true,
                defaults: {
                    duration: this.duration / 2,
                    delay: 0.2,
                    ease: 'expo.out',
                    easeReverse: true,
                },
            })
            .fromTo(
                tweenProps,
                {
                    scale: 0,
                    glow: 0,
                },
                {
                    scale: 15,
                    glow: 1,
                },
                0,
            )
            .fromTo(
                this.headingElement,
                {
                    opacity: 0.9,
                },
                {
                    opacity: 1,
                },
                0,
            )
            .pause();

        for (const cell of cells) {
            timeline.to(
                cell,
                {
                    angleRadians: cell.angleRadians + degreesToRadians(180),
                    ease: 'elastic.out',
                },
                0,
            );
        }

        this.timeline = timeline;
    }

    public override kill(): void {
        this.timeline?.kill();
        this.timeline = null;
    }
}

function getAngleAndDistance(
    headingRect: DOMRect,
    canvasRect: DOMRect,
    x: number,
    y: number,
): { angle: number; distance: number } {
    const targetX = headingRect.left + headingRect.width / 2 - canvasRect.left;

    const targetY = headingRect.top + headingRect.height / 2 - canvasRect.top;

    const dx = targetX - x;
    const dy = targetY - y;

    return {
        angle: Math.atan2(-dy, -dx), // Negative to point away.
        distance: Math.hypot(dx, dy),
    };
}

function getColumnSize(containerWidth: number, maxSize: number) {
    const columns = Math.floor(containerWidth / maxSize);

    return columns > 0 ? containerWidth / columns : containerWidth;
}

function isIntersecting(rectA: DOMRect, rectB: DOMRect): boolean {
    return (
        rectA.left < rectB.right &&
        rectA.right > rectB.left &&
        rectA.top < rectB.bottom &&
        rectA.bottom > rectB.top
    );
}

export { DemoEnergy };
