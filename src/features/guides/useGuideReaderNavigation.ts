import { useEffect, useRef } from 'react';
import type { GuideController } from './guideController';

const scrollSettleMilliseconds = 150;

export function useGuideReaderNavigation(controller: GuideController, autoPlay: boolean, viewKey: string) {
    const reader = useRef<HTMLDivElement>(null);
    const blockElements = useRef<(HTMLElement | null)[]>([]);
    const suppressScroll = useRef(false);
    const navigationTarget = useRef<number>();
    const scrollTimer = useRef<ReturnType<typeof setTimeout>>();

    useEffect(() => {
        const container = reader.current;
        if (!container) return;

        const observer = new ResizeObserver(() => {
            updateScrollBuffers(container, blockElements.current);
            suppressScroll.current = true;
            centerBlock(container, blockElements.current[controller.getSnapshot().block]);
            releaseScrollSuppression();
        });

        observer.observe(container);
        blockElements.current.forEach((element) => {
            if (element) observer.observe(element);
        });

        return () => observer.disconnect();
    }, [controller, viewKey]);

    useEffect(() => () => clearTimeout(scrollTimer.current), []);

    function releaseScrollSuppression() {
        clearTimeout(scrollTimer.current);
        scrollTimer.current = setTimeout(() => {
            suppressScroll.current = false;
        }, scrollSettleMilliseconds);
    }

    function navigateToBlock(index: number) {
        const nextIndex = clamp(index, 0, controller.blocks.length - 1);

        // Centering a block also fires a scroll event; suppress that echo.
        suppressScroll.current = true;
        navigationTarget.current = nextIndex;
        void controller.navigate(nextIndex, autoPlay).finally(() => {
            if (navigationTarget.current === nextIndex) navigationTarget.current = undefined;
        });

        if (reader.current) {
            centerBlock(reader.current, blockElements.current[nextIndex]);
        }
        releaseScrollSuppression();
    }

    function handleReaderScroll() {
        const container = reader.current;
        if (suppressScroll.current || !container) return;

        const readingPosition = container.getBoundingClientRect().top + container.clientHeight / 2;
        const closestBlock = findClosestBlock(blockElements.current, readingPosition);
        if (closestBlock === controller.getSnapshot().block || closestBlock === navigationTarget.current) return;

        navigationTarget.current = closestBlock;
        void controller.navigate(closestBlock, autoPlay).finally(() => {
            if (navigationTarget.current === closestBlock) navigationTarget.current = undefined;
        });
    }

    return {
        reader,
        blockElements,
        navigateToBlock,
        handleReaderScroll,
    };
}

function updateScrollBuffers(container: HTMLElement, elements: (HTMLElement | null)[]) {
    const visible = elements.filter((element): element is HTMLElement => !!element);
    const first = visible[0];
    const last = visible[visible.length - 1];
    if (!first || !last) return;

    const halfHeight = container.clientHeight / 2;
    const previousShortcut = container.querySelector<HTMLElement>('.guide-section-shortcut.is-previous');
    const nextShortcut = container.querySelector<HTMLElement>('.guide-section-shortcut.is-next');
    container.style.setProperty('--start-buffer', `${Math.max(0, halfHeight - first.offsetHeight / 2 - (previousShortcut?.offsetHeight ?? 0))}px`);
    container.style.setProperty('--end-buffer', `${Math.max(0, halfHeight - last.offsetHeight / 2 - (nextShortcut?.offsetHeight ?? 0))}px`);
}

function findClosestBlock(elements: (HTMLElement | null)[], readingPosition: number) {
    let closestIndex = 0;
    let closestDistance = Infinity;

    elements.forEach((element, index) => {
        if (!element) return;
        const bounds = element.getBoundingClientRect();
        const distance = Math.abs(bounds.top + bounds.height / 2 - readingPosition);
        if (distance < closestDistance) {
            closestIndex = index;
            closestDistance = distance;
        }
    });

    return closestIndex;
}

function centerBlock(container: HTMLElement, element: HTMLElement | null) {
    if (!element) return;

    const bounds = element.getBoundingClientRect();
    const readingPosition = container.getBoundingClientRect().top + container.clientHeight / 2;
    container.scrollTop += bounds.top + bounds.height / 2 - readingPosition;
}

function clamp(value: number, minimum: number, maximum: number) {
    return Math.max(minimum, Math.min(maximum, value));
}
