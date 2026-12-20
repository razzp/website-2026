import { findOrThrow, randomNumber } from 'spank-my-dom';

const STORAGE_KEY = 'probablyCached';
const MIN_WAIT_MS = 2000;
const FONT_PATH = './fonts/StackSansText-Regular-subset.ttf';
const START_CLIP_PATH = 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)';

const probablyCached = sessionStorage.getItem(STORAGE_KEY);
const preloader = findOrThrow<HTMLElement>('.js-preloader');
const preloaderStyles = getComputedStyle(preloader);

// Set preloader text dynamically so that
// it's announced by screen readers.
preloader.innerText = 'loading';

const promises = Promise.all([
    import('./DefaultLayout'),
    (async () => {
        const [{ Font }, fontData] = await Promise.all([
            import('three/addons/loaders/FontLoader.js'),
            import('three/addons/loaders/TTFLoader.js').then(({ TTFLoader }) =>
                new TTFLoader().loadAsync(FONT_PATH),
            ),
        ]);

        return new Font(fontData);
    })(),
    (async () => {
        const [{ pageRoutes }, { getPageMeta }] = await Promise.all([
            import('../../config/runtime'),
            import('../utils'),
        ]);

        const pageMeta = getPageMeta();
        const pageRoute = pageRoutes[pageMeta.route];
        const pageModule = await pageRoute.loadModule();

        return { pageMeta, pageRoute, pageModule };
    })(),
    document.fonts.ready,
    probablyCached
        ? Promise.resolve()
        : new Promise<void>((resolve) =>
              window.setTimeout(() => resolve(), MIN_WAIT_MS),
          ),
]);

let currentAnimation: Animation | undefined;

const makePolygon = () =>
    ((a, b) =>
        `polygon(${a()}% ${a()}%, ${b()}% ${a()}%, ${b()}% ${b()}%, ${a()}% ${b()}%)`)(
        () => randomNumber(0, 20),
        () => randomNumber(80, 100),
    );

function createAnimation(previousClipPath?: string): void {
    const animation = preloader.animate(
        [
            { clipPath: previousClipPath ?? START_CLIP_PATH },
            { clipPath: makePolygon() },
        ],
        {
            duration: 400,
            fill: 'forwards',
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        },
    );

    animation.onfinish = () => {
        animation.commitStyles();
        animation.cancel();
        createAnimation(preloaderStyles.clipPath);
    };

    currentAnimation = animation;
}

if (!probablyCached) {
    document.documentElement.classList.add('-show-preloader');

    createAnimation();
}

const [{ init }, threeJsFont, { pageMeta, pageRoute, pageModule }] =
    await promises;

if (!probablyCached) {
    if (currentAnimation) {
        currentAnimation.onfinish = null;
        await currentAnimation.finished;
    }

    await preloader.animate(
        [{ clipPath: preloaderStyles.clipPath }, { clipPath: START_CLIP_PATH }],
        {
            duration: 400,
            endDelay: 200,
            fill: 'forwards',
            easing: 'cubic-bezier(0.7, 0, 0.84, 0)',
        },
    ).finished;

    document.documentElement.classList.remove('-show-preloader');
}

await init({ threeJsFont, pageMeta, pageModule, pageRoute });

sessionStorage.setItem(STORAGE_KEY, 'true');
