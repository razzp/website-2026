import { gsap } from 'gsap';
import { findOrThrow } from 'spank-my-dom';
import { Demo } from './Demo';

const MAX_OFFSET = 200;

class DemoTypographic extends Demo {
    private textElement: HTMLElement;

    private elements = new Set<Element>();
    private timeline: gsap.core.Timeline | null = null;

    public override duration = 4;

    constructor() {
        const container = findOrThrow<HTMLElement>('.js-demo-typographic');

        super(container);

        const template = findOrThrow('template', container).content;
        const textElement = findOrThrow('span', template);

        textElement.innerHTML = this.headingElement.innerHTML;
        this.textElement = textElement;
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
        // Clear up previous state.

        this.kill();

        this.elements.forEach((element) => {
            element.remove();
        });

        this.elements.clear();

        // Initialise.

        const { width: headingWidth, height: headingHeight } =
            this.headingElement.getBoundingClientRect();

        const { width: containerWidth, height: containerHeight } =
            this.container.getBoundingClientRect();

        const totalColumns = roundUpToEven(
            (containerWidth - headingWidth) / headingWidth,
        );

        const totalRows = Math.min(
            10,
            roundToEven((containerHeight - headingHeight) / headingHeight),
        );

        const rowMidIndex = totalRows / 2;
        const columnMidIndex = totalColumns / 2;
        const elementsByRow = new Map<number, HTMLElement[]>();

        for (let r = 0; r <= totalRows; r++) {
            const row = elementsByRow.getOrInsert(r, []);

            for (let c = 0; c <= totalColumns; c++) {
                // Ignore the cell taken up by the main heading.
                if (c === columnMidIndex && r === rowMidIndex) continue;

                const element = clone(this.textElement);

                element.style.setProperty(
                    'top',
                    `${(-rowMidIndex + r) * 100}%`,
                );

                element.style.setProperty(
                    'left',
                    `${(-columnMidIndex + c) * 100}%`,
                );

                row.push(element);
                this.elements.add(element);
            }
        }

        const rows = [...elementsByRow.values()];

        const rowsBefore = rows
            .slice(0, Math.floor(elementsByRow.size / 2))
            .reverse();

        const rowsAfter = rows.slice(Math.ceil(elementsByRow.size / 2));

        const timeline = gsap
            .timeline({
                defaults: {
                    duration: this.duration,
                    ease: 'none',
                },
            })
            .pause();

        const add = (elements: HTMLElement[], offset: number) => {
            timeline.fromTo(
                elements,
                {
                    x: offset,
                },
                {
                    x: -offset,
                },
                0,
            );
        };

        rowsBefore.forEach((elements, i, { length }) => {
            add(elements, (i + 1) * (MAX_OFFSET / length));
        });

        rowsAfter.forEach((elements, i, { length }) => {
            add(elements, 0 - (i + 1) * (MAX_OFFSET / length));
        });

        this.headingElement.append(...rows.flat());

        this.timeline = timeline;
    }

    public override kill(): void {
        this.timeline?.kill();
        this.timeline = null;
    }
}

function clone<T extends Node>(node: T): T {
    return node.cloneNode(true) as T;
}

function roundUpToEven(value: number): number {
    return Math.ceil(value / 2) * 2;
}

function roundToEven(value: number): number {
    return Math.round(value / 2) * 2;
}

export { DemoTypographic };
