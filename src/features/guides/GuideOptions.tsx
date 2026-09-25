import { Settings } from 'lucide-react';
import { playbackRates, type PlaybackRate } from '../../playback';

export type GuideOptionsValue = {
    autoPlay: boolean;
    playbackRate: PlaybackRate;
};

type GuideOptionsProps = {
    value: GuideOptionsValue;
    onChange: (value: GuideOptionsValue) => void;
};

export function GuideOptions({value, onChange}: GuideOptionsProps) {
    return (
        <details className="guide-options">
            <summary aria-label="Guide options" title="Guide options">
                <Settings size={19}/>
            </summary>
            <div className="guide-options-panel">
                <label className="guide-option-toggle">
                    <span>Auto-play</span>
                    <input
                        type="checkbox"
                        checked={value.autoPlay}
                        onChange={(event) => onChange({...value, autoPlay: event.target.checked})}
                    />
                </label>
                <label>
                    <span>Playback speed</span>
                    <select
                        aria-label="Playback speed"
                        value={value.playbackRate}
                        onChange={(event) => onChange({
                            ...value,
                            playbackRate: Number(event.target.value) as PlaybackRate,
                        })}
                    >
                        {playbackRates.map((rate) => (
                            <option key={rate} value={rate}>{rate}x</option>
                        ))}
                    </select>
                </label>
            </div>
        </details>
    );
}
