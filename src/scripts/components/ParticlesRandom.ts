import { getDevicePixelRatio, pickRandom, randomNumber } from 'spank-my-dom';
import { CanvasHelper } from './CanvasHelper';

const EPSILON = 0.01;

interface ParticleOptions {
    canvasRect: DOMRect;
    colours: string[];
    onDeath?: (particle: Particle) => void;
}

class Particle {
    private readonly onDeath?: (particle: Particle) => void;

    private readonly vx = randomNumber(-0.5, 0.5);
    private readonly vy = randomNumber(-0.1, -0.5);
    private readonly birth = performance.now();
    private readonly lifetime = randomNumber(1000, 4000);

    public x: number;
    public y: number;

    private readonly rotationSpeed: number;

    public readonly colour: string;

    public alpha = 1;
    public rotation = Math.random() * Math.PI * 2;
    public size = randomNumber(2, 12);
    public thickness = randomNumber(1, 2);

    constructor(options: ParticleOptions) {
        const { canvasRect, colours, onDeath } = options;

        const rotationSpeed = randomNumber(-0.01, -0.05);

        this.x = Math.random() * canvasRect.width;
        this.y = Math.random() * canvasRect.height;

        this.rotationSpeed =
            Math.random() < 0.5 ? rotationSpeed : -rotationSpeed;

        this.colour = pickRandom(colours);

        this.onDeath = onDeath;
    }

    public step(time: DOMHighResTimeStamp): void {
        const age = time - this.birth;
        const progress = age / this.lifetime;
        const alpha = Math.max(0, 1 - progress);

        if (Math.abs(alpha) < EPSILON) {
            return void this.onDeath?.(this);
        }

        this.x += this.vx;
        this.y += this.vy;
        this.alpha = alpha;
        this.rotation += this.rotationSpeed;
    }
}

interface Options {
    canvas: HTMLCanvasElement;
    colours: string[];
    maxParticles: number;
}

class ParticlesRandom extends CanvasHelper {
    private requestId?: number;
    private canvasRect: DOMRect;
    private readonly colours: string[];
    private readonly maxParticles: number;

    private readonly particles = new Set<Particle>();
    private isRunning = false;

    constructor(options: Options) {
        const { canvas, colours, maxParticles } = options;

        super({
            canvas,
            dpr: () => getDevicePixelRatio({ max: 2 }),
        });

        this.canvasRect = canvas.getBoundingClientRect();
        this.colours = colours;
        this.maxParticles = maxParticles;
    }

    public override resizeCanvas(): DOMRect {
        this.particles.clear();

        const canvasRect = super.resizeCanvas();

        this.canvasRect = canvasRect;

        return canvasRect;
    }

    private render(time: DOMHighResTimeStamp): void {
        const context = this.canvasContext;

        this.clearCanvas();

        for (let i = 0; i < this.maxParticles - this.particles.size; i++) {
            this.particles.add(
                new Particle({
                    canvasRect: this.canvasRect,
                    colours: this.colours,
                    onDeath: (particle) => {
                        this.particles.delete(particle);
                    },
                }),
            );
        }

        for (const particle of this.particles) {
            const { thickness, size } = particle;

            particle.step(time);

            context.globalAlpha = particle.alpha;
            context.fillStyle = particle.colour;

            context.save();
            context.translate(particle.x, particle.y);
            context.rotate(particle.rotation);
            context.fillRect(-size / 2, -thickness / 2, size, thickness);
            context.fillRect(-thickness / 2, -size / 2, thickness, size);
            context.restore();
        }

        if (this.isRunning) {
            this.requestId = requestAnimationFrame((time) => this.render(time));
        }
    }

    public start(): void {
        if (!this.isRunning) {
            this.requestId = requestAnimationFrame((time) => this.render(time));
            this.isRunning = true;
        }
    }

    public stop(): void {
        this.requestId && cancelAnimationFrame(this.requestId);
        this.isRunning = false;
    }

    public kill(): void {
        this.stop();
        this.particles.clear();
    }
}

export { ParticlesRandom };
