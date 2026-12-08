import { describe, expect, it } from 'vitest';
import { assistantQuickAnswer } from '../src/lib/assistantQuickAnswers';
import { recognizeIntent } from '../src/lib/corrections';

describe('instant assistant answers', () => {
  it('answers general portal questions and a Bangla question without records', () => {
    expect(assistantQuickAnswer('How can I revoke access?')).toContain('Open Permissions');
    expect(assistantQuickAnswer('বাংলাদেশের রাজধানী কী?')).toContain('ঢাকা');
  });
  it('does simple arithmetic and leaves unfamiliar questions to the fallback', () => {
    expect(assistantQuickAnswer('What is 18 * 7?')).toBe('126');
    expect(assistantQuickAnswer('8/0')).toContain('undefined');
    expect(assistantQuickAnswer('Who discovered Jupiter’s moons?')).toBeUndefined();
  });
  it('preserves Bangla correction and tracking intents', () => {
    expect(recognizeIntent('আমার নামে বানান ভুল আছে')).toEqual({ type: 'correction', field: 'fullName' });
    expect(recognizeIntent('আমার অনুরোধের অবস্থা কী?').type).toBe('tracking');
  });
});
