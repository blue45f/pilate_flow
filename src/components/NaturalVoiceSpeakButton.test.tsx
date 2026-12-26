import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NaturalVoiceSpeakButton } from './NaturalVoiceSpeakButton';
import { syntheticPlanningExercise } from '../test/planningFixtures';
import type { NaturalVoiceControllerEnv } from '../utils/naturalVoiceEngine';
import { buildNaturalExerciseScript } from '../utils/naturalVoiceScriptBuilder';

const exercise = syntheticPlanningExercise('mat', 'warmup');
const speechDisabled = {
  speechSynthesis: null,
  SpeechSynthesisUtterance: null,
  AudioContextCtor: null,
  enableCloud: false,
  enableStudioPack: false,
} satisfies NaturalVoiceControllerEnv;

function deviceVoice() {
  const speak = vi.fn();
  const synth = Object.assign(new EventTarget(), {
    speak,
    cancel: vi.fn(),
    getVoices: () => [
      {
        name: 'Synthetic Korean voice',
        lang: 'ko-KR',
        localService: true,
        default: true,
        voiceURI: 'synthetic-test',
      },
    ],
  }) as unknown as SpeechSynthesis;
  class Utterance {
    constructor(public text: string) {}
  }
  return {
    speak,
    env: {
      ...speechDisabled,
      speechSynthesis: synth,
      SpeechSynthesisUtterance: Utterance as unknown as typeof SpeechSynthesisUtterance,
    },
  };
}

afterEach(cleanup);

describe('optional silent voice transcript', () => {
  it('allows silent reading on a speech-capable device before playback, without speaking', () => {
    const { speak, env } = deviceVoice();
    render(<NaturalVoiceSpeakButton exercise={exercise} preferCloud={false} engineOptions={env} />);
    expect(screen.queryByRole('region', { name: '강사 음성 대본' })).not.toBeInTheDocument();
    const show = screen.getByRole('button', { name: /대본 보기/ });
    expect(show).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById(show.getAttribute('aria-controls')!)).toHaveAttribute('hidden');
    fireEvent.click(show);
    const region = screen.getByRole('region', { name: '강사 음성 대본' });
    expect(region.textContent).toBe(
      buildNaturalExerciseScript(exercise, { includeTip: true }).fullTextKo,
    );
    expect(show).toHaveAttribute('aria-expanded', 'true');
    expect(show).toHaveAttribute('aria-controls', region.id);
    fireEvent.click(screen.getByRole('button', { name: /대본 닫기/ }));
    expect(region).not.toBeVisible();
    expect(show).toHaveAttribute('aria-expanded', 'false');
    expect(speak).not.toHaveBeenCalled();
  });

  it('keeps text fallback accessible without speech and assigns unique disclosure IDs', () => {
    render(
      <>
        <NaturalVoiceSpeakButton
          exercise={exercise}
          preferCloud={false}
          engineOptions={speechDisabled}
        />
        <NaturalVoiceSpeakButton
          exercise={exercise}
          preferCloud={false}
          engineOptions={speechDisabled}
        />
      </>,
    );
    const [first, second] = screen.getAllByRole('button', { name: /대본 보기/ });
    expect(first.getAttribute('aria-controls')).not.toBe(second.getAttribute('aria-controls'));
    fireEvent.click(first);
    expect(screen.getAllByRole('region', { name: '강사 음성 대본' })).toHaveLength(1);
    expect(second).toHaveAttribute('aria-expanded', 'false');
  });
});
