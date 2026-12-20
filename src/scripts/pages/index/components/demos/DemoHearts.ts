import RAPIER from '@dimforge/rapier2d-compat';
import { assertIsNotNull } from 'bossy-boots';
import { gsap } from 'gsap';
import {
    arrayOf,
    findOrThrow,
    getDevicePixelRatio,
    pickRandom,
} from 'spank-my-dom';
import heartSVGRaw from '../../../../../images/heart.svg?raw';
import { CanvasHelper } from '../../../../components/CanvasHelper';
import { defineBreakpointValues, getBreakpoints } from '../../../../utils';
import { Demo, type ProgressColours } from './Demo';

const parser = new DOMParser();
const serializer = new XMLSerializer();
const breakpoints = getBreakpoints();

const getHeartSize = defineBreakpointValues(breakpoints, {
    base: 30,
    sm: 40,
    md: 45,
    lg: 50,
    xl: 55,
    xxl: 60,
});

const HEART_SCALE_FACTOR = 0.9;
const HEART_COUNT = 50;

const HEART_COLOURS = [
    '#ffc8e4',
    '#bee6c2',
    '#c7b8dc',
    '#b7e2f4',
    '#fdf8b8',
    '#f9c4b4',
    '#f1f1f1',
];

interface MakeHeartSVGOptions {
    lines: string[];
    fontSize?: number;
    gap?: number;
    offsetY?: number;
}

function makeHeartSVG(options: MakeHeartSVGOptions): HTMLImageElement {
    const { lines, fontSize = 6, gap = 0, offsetY = 11 } = options;

    const doc = parser.parseFromString(heartSVGRaw, 'image/svg+xml');
    const textElement = findOrThrow('text', doc);

    textElement.setAttribute('y', `${offsetY}`);
    textElement.setAttribute('font-size', `${fontSize}`);

    const lineElements = lines.reduce<SVGTSpanElement[]>((acc, line, i) => {
        const tspan = document.createElementNS(
            'http://www.w3.org/2000/svg',
            'tspan',
        );

        tspan.textContent = line;
        tspan.setAttribute('x', '12');
        tspan.setAttribute('dy', `${i * gap}`);

        acc.push(tspan);

        return acc;
    }, []);

    textElement.append(...lineElements);

    const blob = new Blob([serializer.serializeToString(doc)], {
        type: 'image/svg+xml;charset=utf-8',
    });

    const url = URL.createObjectURL(blob);
    const image = new Image();

    image.src = url;

    // Revoke regardless of outcome.
    image.decode().finally(() => URL.revokeObjectURL(url));

    return image;
}

const heartImages: HTMLImageElement[] = [
    makeHeartSVG({
        lines: ['love', 'you'],
        fontSize: 5,
        gap: 4,
        offsetY: 9.5,
    }),
    makeHeartSVG({
        lines: ['text', 'me'],
        fontSize: 5,
        gap: 4,
        offsetY: 9.5,
    }),
    makeHeartSVG({
        lines: ['flash'],
    }),
    makeHeartSVG({
        lines: ['CSS'],
    }),
    makeHeartSVG({
        lines: ['JS'],
    }),
    makeHeartSVG({
        lines: ['lamp'],
    }),
];

function createPhysicsWorld(container: HTMLElement): RAPIER.World {
    const width = container.clientWidth;
    const height = container.clientHeight;
    const wallThickness = 100;
    const wallRestitution = 0.8;
    const world = new RAPIER.World({ x: 0, y: -9.81 * 100 });

    world.createCollider(
        RAPIER.ColliderDesc.cuboid(wallThickness / 2, height / 2)
            .setTranslation(width + wallThickness / 2, height / 2)
            .setRestitution(wallRestitution),
    );

    world.createCollider(
        RAPIER.ColliderDesc.cuboid(width / 2, wallThickness / 2)
            .setTranslation(width / 2, -wallThickness / 2)
            .setRestitution(wallRestitution),
    );

    world.createCollider(
        RAPIER.ColliderDesc.cuboid(wallThickness / 2, height / 2)
            .setTranslation(-wallThickness / 2, height / 2)
            .setRestitution(wallRestitution),
    );

    return world;
}

interface HeartOptions {
    world: RAPIER.World;
    canvasRect: DOMRect;
    heartSizeHalf: number;
}

class Heart {
    public readonly body: RAPIER.RigidBody;
    public readonly heartImage: OffscreenCanvas;

    private canvasRect: DOMRect;
    private heartSizeHalf: number;

    public readonly colour = pickRandom(HEART_COLOURS);

    constructor(options: HeartOptions) {
        const { world, canvasRect, heartSizeHalf } = options;

        const offscreen = new OffscreenCanvas(
            heartSizeHalf * 2 * HEART_SCALE_FACTOR,
            heartSizeHalf * 2 * HEART_SCALE_FACTOR,
        );

        const offscreenContext = offscreen.getContext('2d');

        assertIsNotNull(offscreenContext);

        offscreenContext.drawImage(
            pickRandom(heartImages),
            0,
            0,
            offscreen.width,
            offscreen.height,
        );

        const body = world.createRigidBody(
            RAPIER.RigidBodyDesc.dynamic()
                .setRotation(0)
                .setCcdEnabled(false)
                .setCanSleep(true)
                .setLinearDamping(0.1)
                .setAngularDamping(0.1),
        );

        world.createCollider(
            RAPIER.ColliderDesc.ball(heartSizeHalf)
                .setRestitution(0.8)
                .setFriction(0.5),
            body,
        );

        this.canvasRect = canvasRect;
        this.heartSizeHalf = heartSizeHalf;
        this.heartImage = offscreen;
        this.body = body;

        this.reset();
    }

    public reset(): void {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 1000;

        this.body.setTranslation(
            {
                x:
                    this.heartSizeHalf +
                    Math.random() *
                        (this.canvasRect.width - this.heartSizeHalf * 2),
                y:
                    this.heartSizeHalf +
                    this.canvasRect.height +
                    Math.random() *
                        (this.canvasRect.height - this.heartSizeHalf * 2),
            },
            true,
        );

        this.body.setLinvel(
            {
                x: Math.cos(angle) * speed,
                y: Math.sin(angle) * speed,
            },
            true,
        );

        this.body.setAngvel((Math.random() - 0.5) * 10, true);
    }
}

class DemoHearts extends Demo {
    private readonly canvasHelper: CanvasHelper;
    private gradient: CanvasGradient;
    private heartSizeHalf: number;

    private world: RAPIER.World | null = null;
    private ticker: gsap.core.Tween | null = null;

    private hearts = new Set<Heart>();

    public override duration = 6;

    constructor() {
        const container = findOrThrow<HTMLElement>('.js-demo-hearts');

        super(container);

        this.canvasHelper = new CanvasHelper({
            canvas: findOrThrow('canvas', container),
            dpr: () => getDevicePixelRatio({ max: 2 }),
        });

        this.heartSizeHalf = getHeartSize();
        this.gradient = this.createGradient();
    }

    private createGradient(): CanvasGradient {
        const gradient = this.canvasHelper.canvasContext.createLinearGradient(
            0,
            0,
            this.heartSizeHalf,
            this.heartSizeHalf,
        );

        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.2)');

        return gradient;
    }

    public override getProgressColours(): ProgressColours {
        return {
            foreground: '#ff0044',
            background: pickRandom(HEART_COLOURS),
        };
    }

    public override async ready(): Promise<void> {
        await Promise.all([
            RAPIER.init(),
            ...heartImages.map((x) => x.decode()),
        ]);
    }

    public override start(): void {
        this.ticker?.play();
    }

    public override stop(): void {
        this.ticker?.pause(0);

        this.hearts.forEach((heart) => {
            heart.reset();
        });
    }

    public override pause(): void {
        this.ticker?.pause();
    }

    public override resize(): void {
        // Clean up previous state.

        this.kill();

        // Initialise.

        const canvasRect = this.canvasHelper.resizeCanvas();
        const world = createPhysicsWorld(this.canvasHelper.canvas);

        this.canvasHelper.canvasContext.lineWidth = 6;
        this.heartSizeHalf = getHeartSize();
        this.gradient = this.createGradient();

        arrayOf(
            HEART_COUNT,
            () =>
                new Heart({
                    world,
                    canvasRect,
                    heartSizeHalf: this.heartSizeHalf,
                }),
        ).forEach((heart) => {
            this.hearts.add(heart);
        });

        const headingRect = this.headingElement.getBoundingClientRect();

        const body = world.createRigidBody(
            RAPIER.RigidBodyDesc.fixed()
                .setTranslation(canvasRect.width / 2, canvasRect.height / 2)
                .setLinearDamping(0.1)
                .setAngularDamping(0.1),
        );

        world.createCollider(
            RAPIER.ColliderDesc.cuboid(
                headingRect.width / 2,
                headingRect.height / 2,
            )
                .setRestitution(0.8)
                .setFriction(0.2),
            body,
        );

        const ticker = gsap
            .to(
                {},
                {
                    duration: this.duration,
                    onUpdate: () => {
                        const context = this.canvasHelper.canvasContext;

                        world.step();
                        this.canvasHelper.clearCanvas();

                        for (const heart of this.hearts) {
                            const size =
                                this.heartSizeHalf * HEART_SCALE_FACTOR;
                            const translation = heart.body.translation();
                            const angle = heart.body.rotation();

                            context.save();

                            context.fillStyle = heart.colour;
                            context.strokeStyle = this.gradient;

                            context.translate(translation.x, translation.y);

                            context.beginPath();
                            context.arc(
                                0,
                                0,
                                this.heartSizeHalf,
                                0,
                                2 * Math.PI,
                            );
                            context.fill();
                            context.clip();
                            context.stroke();

                            context.rotate(-angle);

                            context.drawImage(
                                heart.heartImage,
                                -size,
                                -size,
                                size * 2,
                                size * 2,
                            );

                            context.restore();
                        }
                    },
                },
            )
            .pause();

        this.world = world;
        this.ticker = ticker;
    }

    public override kill(): void {
        this.hearts.clear();

        this.world?.free();
        this.world = null;

        this.ticker?.kill();
        this.ticker = null;
    }
}

export { DemoHearts };
