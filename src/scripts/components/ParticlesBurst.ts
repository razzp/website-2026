import { arrayOf, getDevicePixelRatio, randomNumber } from 'spank-my-dom';
import { CanvasHelper } from './CanvasHelper';

const EPSILON = 0.01;

interface ParticleOptions {
    x: number;
    y: number;
    onDeath?: (particle: Particle) => void;
}

class Particle {
    private readonly onDeath?: (particle: Particle) => void;

    public x: number;
    public y: number;

    private vx: number;
    private vy: number;

    private readonly originalSize: number;
    public size: number;

    private readonly birth = performance.now();
    private readonly phase = randomNumber(0, Math.PI * 2);
    private readonly amplitude = randomNumber(1, 5);
    private readonly lifetime = randomNumber(1000, 2000);

    constructor(options: ParticleOptions) {
        const { x, y, onDeath } = options;

        const angle = Math.random() * Math.PI * 2;
        const speed = randomNumber(1, 2);
        const size = randomNumber(1, 2);

        this.x = x;
        this.y = y;

        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;

        this.originalSize = size;
        this.size = size;

        this.onDeath = onDeath;
    }

    public step(time: DOMHighResTimeStamp): void {
        const age = time - this.birth;
        const progress = age / this.lifetime;
        const decay = Math.max(0, 1 - progress);

        const wiggleX = Math.sin(progress + this.phase);
        const wiggleY = Math.cos(progress + this.phase);

        if (Math.abs(decay) < EPSILON) {
            return void this.onDeath?.(this);
        }

        this.vx += wiggleX * this.amplitude * 0.025;
        this.vy += wiggleY * this.amplitude * 0.025;

        this.x += this.vx;
        this.y += this.vy;

        this.vx *= 0.99;
        this.vy *= 0.99;

        this.size = this.originalSize * decay;
    }
}

interface Options {
    canvas: HTMLCanvasElement;
    colour: string;
}

interface BurstOptions {
    amount: number;
    x: number | (() => number);
    y: number | (() => number);
}

class ParticlesBurst extends CanvasHelper {
    private requestId?: number;
    private readonly colour: string;

    private readonly particles = new Set<Particle>();
    private isRunning = false;

    constructor(options: Options) {
        const { canvas, colour } = options;

        super({
            canvas,
            dpr: () => getDevicePixelRatio({ max: 2 }),
        });

        this.colour = colour;
    }

    private render(time: DOMHighResTimeStamp): void {
        const context = this.canvasContext;

        this.clearCanvas();
        this.canvasContext.fillStyle = this.colour;

        for (const particle of this.particles) {
            const { x, y, size } = particle;

            particle.step(time);

            context.beginPath();
            context.arc(x, y, size, 0, Math.PI * 2);
            context.fill();
        }

        if (this.particles.size > 0) {
            this.isRunning = true;
            this.requestId = requestAnimationFrame((time) => this.render(time));
        } else {
            this.isRunning = false;
        }
    }

    public burst(options: BurstOptions): void {
        const { amount, x, y } = options;

        const particles = arrayOf(
            amount,
            () =>
                new Particle({
                    x: typeof x === 'function' ? x() : x,
                    y: typeof y === 'function' ? y() : y,
                    onDeath: (particle) => this.particles.delete(particle),
                }),
        );

        particles.forEach((particle) => {
            this.particles.add(particle);
        });

        if (!this.isRunning) {
            this.requestId = requestAnimationFrame((time) => this.render(time));
        }
    }

    public override resizeCanvas(): DOMRect {
        this.kill();

        return super.resizeCanvas();
    }

    public kill(): void {
        this.requestId && cancelAnimationFrame(this.requestId);
        this.particles.clear();
    }
}

export { ParticlesBurst };
