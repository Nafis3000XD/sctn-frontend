import { describe, expect, it } from 'vitest';
import { demoAssistantAnswer } from '../src/lib/demoAssistant';
import { recognizeIntent } from '../src/lib/corrections';

describe('local demo assistant', () => {
  it('answers general portal questions and a Bangla question without records', () => {
    expect(demoAssistantAnswer('How can I revoke access?')).toContain('Open Permissions');
    expect(demoAssistantAnswer('বাংলাদেশের রাজধানী কী?')).toContain('ঢাকা');
  });
  it('does simple arithmetic and leaves unfamiliar questions to the fallback', () => {
    expect(demoAssistantAnswer('What is 18 * 7?')).toBe('126');
    expect(demoAssistantAnswer('8/0')).toContain('undefined');
    expect(demoAssistantAnswer('Who discovered Jupiter’s moons?')).toBeUndefined();
  });
  it('preserves Bangla correction and tracking intents', () => {
    expect(recognizeIntent('আমার নামে বানান ভুল আছে')).toEqual({ type: 'correction', field: 'fullName' });
    expect(recognizeIntent('আমার অনুরোধের অবস্থা কী?').type).toBe('tracking');
  });
});
