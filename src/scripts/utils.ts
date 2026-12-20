import { gsap } from 'gsap';
import { find, findOrThrow } from 'spank-my-dom';
import type * as THREE from 'three';
import { pageRoutes, type Route } from '../config/runtime';
import type { PageMeta, PageTheme } from '../lib/config';
import type { State } from './layouts/DefaultLayout';

function createTimelineEndToggle(options: {
    onReachEnd?: () => void;
    onLeaveEnd?: () => void;
}) {
    let previousProgress = 0;

    return (timeline: gsap.core.Timeline) => {
        const progress = timeline.progress();

        if (previousProgress < 1 && progress === 1) {
            options.onReachEnd?.();
        }

        if (previousProgress === 1 && progress < 1) {
            options.onLeaveEnd?.();
        }

        previousProgress = progress;
    };
}

type Breakpoints = {
    [K in 'sm' | 'md' | 'lg' | 'xl' | 'xxl']: {
        value: number;
        matches: () => boolean;
    };
};

function getBreakpoints(): Breakpoints {
    const makeBreakpoint = (value: number) => {
        const mq = window.matchMedia(`(width >= ${value}rem)`);

        return {
            value,
            matches: () => mq.matches,
        };
    };

    return {
        sm: makeBreakpoint(40),
        md: makeBreakpoint(48),
        lg: makeBreakpoint(64),
        xl: makeBreakpoint(80),
        xxl: makeBreakpoint(96),
    };
}

function defineBreakpointValues<T extends { base: unknown }>(
    breakpoints: Breakpoints,
    values: T & { [K in keyof Breakpoints]?: unknown },
): () => T[keyof T] {
    const { base, xxl, xl, lg, md, sm } = values;

    return (() => {
        if (xxl && breakpoints.xxl.matches()) return xxl;
        if (xl && breakpoints.xl.matches()) return xl;
        if (lg && breakpoints.lg.matches()) return lg;
        if (md && breakpoints.md.matches()) return md;
        if (sm && breakpoints.sm.matches()) return sm;

        return base;
    }) as () => T[keyof T];
}

function degreesToRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
}

function dispatchPageRequestRelative(path: string): void {
    document.dispatchEvent(
        new CustomEvent('app:page-request-relative', {
            detail: path,
        }),
    );
}

function expoInWithInitialVelocity(
    velocity: number,
    acceleration: number = 8,
): (position: number) => number {
    return (position: number) =>
        velocity * position +
        ((1 - velocity) * (Math.exp(acceleration * position) - 1)) /
            (Math.exp(acceleration) - 1);
}

function getCameraOffsetY(
    containerRect: DOMRect,
    placeholderRect: DOMRect,
): number {
    const heightDiff = containerRect.height / 2 - placeholderRect.height / 2;
    const offsetDiff = placeholderRect.top - containerRect.top;

    return heightDiff - offsetDiff;
}

function getPageMeta(source = document): PageMeta {
    return JSON.parse(findOrThrow('#page-meta', source).textContent);
}

function getScrollPaddingTop(element: Element): number {
    return parseFloat(getComputedStyle(element).scrollPaddingTop) || 0;
}

function getThemeVarsAsStyles(theme: PageTheme): string[] {
    return Object.entries(theme).map(
        ([key, value]) =>
            `--theme-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${value}`,
    );
}

function* infiniteIterator<T>(array: T[]): Generator<T, never> {
    while (true) {
        for (const value of array) {
            yield value;
        }
    }
}

function isRoute(input: string): input is Route {
    return Object.keys(pageRoutes).includes(input);
}

function isSpecialClick(event: PointerEvent): boolean {
    return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

function mapNormalisedToRange(value: number, from: number, to: number): number {
    return from + value * (to - from);
}

function pixelsToWorldUnits(
    value: number,
    camera: THREE.PerspectiveCamera,
    renderer: THREE.WebGLRenderer,
) {
    const visibleHeight =
        2 * camera.position.z * Math.tan(degreesToRadians(camera.fov * 0.5));

    const worldUnitsPerPixel = visibleHeight / renderer.domElement.clientHeight;

    return value * worldUnitsPerPixel;
}

function preloadModulesWhenIdle(routes: typeof pageRoutes): void {
    const connection = navigator.connection;

    // Don't preload on slow or metered connections.
    if (
        connection?.saveData ||
        connection?.effectiveType === 'slow-2g' ||
        connection?.effectiveType === '2g'
    ) {
        return;
    }

    const preload = () => {
        for (const { loadModule } of Object.values(routes)) {
            void loadModule().catch(() => {});
        }
    };

    if ('requestIdleCallback' in window) {
        requestIdleCallback(preload, { timeout: 5000 });
    } else {
        setTimeout(preload, 1000);
    }
}

function restoreScrollPosition(state: State): void {
    const { enableTransitions, lenis } = state;

    // Ensure Lenis is up to date, as this is likely being
    // called very early on in the page's lifecycle.
    lenis.resize();

    const navigation = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined;

    const savedScrollY = sessionStorage.getItem('scrollPosition');

    sessionStorage.removeItem('scrollPosition');

    if (navigation?.type === 'reload' && savedScrollY) {
        const scrollY = parseFloat(savedScrollY);

        if (!Number.isNaN(scrollY) && scrollY > 0) {
            lenis.scrollTo(scrollY, {
                duration: 0.8,
                immediate: !enableTransitions,
                easing: gsap.parseEase('expo.inOut'),
            });

            return;
        }
    }

    const hash = window.location.hash;

    if (hash) {
        const anchorElement = find<HTMLElement>(hash);

        if (anchorElement) {
            lenis.scrollTo(anchorElement, {
                duration: 0.8,
                immediate: !enableTransitions,
                offset: -getScrollPaddingTop(anchorElement),
                easing: gsap.parseEase('expo.inOut'),
            });
        }
    }
}

function toggleScrollbar(enabled: boolean): void {
    if (enabled) {
        document.documentElement.classList.remove('-no-scrollbar');
    } else {
        document.documentElement.classList.add('-no-scrollbar');
    }
}

export {
    type Breakpoints,
    createTimelineEndToggle,
    defineBreakpointValues,
    degreesToRadians,
    dispatchPageRequestRelative,
    expoInWithInitialVelocity,
    getBreakpoints,
    getCameraOffsetY,
    getPageMeta,
    getScrollPaddingTop,
    getThemeVarsAsStyles,
    infiniteIterator,
    isRoute,
    isSpecialClick,
    mapNormalisedToRange,
    pixelsToWorldUnits,
    preloadModulesWhenIdle,
    restoreScrollPosition,
    toggleScrollbar,
};
