import { useEffect, useState } from 'react';
import { playbackRates, type PlaybackRate } from '../../playback';
import type { PuzzleSession } from '../puzzleSession';
import type { GuideOptionsValue } from './GuideOptions';

const defaultOptions: GuideOptionsValue = {autoPlay: true, playbackRate: 1};
const storageKey = 'cubetorial.guide-options';

export function useGuideOptions(session: PuzzleSession) {
    const [options, setOptions] = useState(defaultOptions);

    useEffect(() => {
        const saved = localStorage.getItem(storageKey);
        if (!saved) return;

        try {
            const stored = JSON.parse(saved) as Partial<GuideOptionsValue>;
            const playbackRate = playbackRates.includes(stored.playbackRate as PlaybackRate)
                ? stored.playbackRate as PlaybackRate
                : defaultOptions.playbackRate;
            const restored = {
                autoPlay: stored.autoPlay ?? defaultOptions.autoPlay,
                playbackRate,
            };

            setOptions(restored);
            session.setPlaybackRate(restored.playbackRate);
        } catch {
            localStorage.removeItem(storageKey);
        }
    }, [session]);

    function updateOptions(next: GuideOptionsValue) {
        setOptions(next);
        session.setPlaybackRate(next.playbackRate);
        localStorage.setItem(storageKey, JSON.stringify(next));
    }

    return {options, updateOptions};
}
