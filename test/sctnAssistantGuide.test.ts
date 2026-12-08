import { describe, expect, it } from 'vitest';
import { assistantTranscriptText, sctnGuide } from '../src/lib/sctnAssistantGuide';

describe('SCTN assistant guide', () => {
  it('shows the actual typed question and redacts common secrets', () => {
    expect(assistantTranscriptText('  How do I use this webapp?  ')).toBe('How do I use this webapp?');
    expect(assistantTranscriptText('How do I choose a password?')).toBe('How do I choose a password?');
    expect(assistantTranscriptText('My OTP is 123456')).toBe('Private information removed');
    expect(assistantTranscriptText('Track SCTN-CR-12345678-aaaa-aaaa-aaaa-123456789012'))
      .toBe('Track SCTN-CR-12345678-aaaa-aaaa-aaaa-123456789012');
  });

  it('explains SCTN in English, Bangla and Banglish', () => {
    expect(sctnGuide('What is SCTN?')?.text).toContain('Smart Citizen Trust Network');
    expect(sctnGuide('Who made SCTN?')?.text).toContain('The Challengers');
    expect(sctnGuide('এসসিটিএন কী?')?.text).toContain('বাংলাদেশের');
    expect(sctnGuide('SCTN ki?')?.text).toContain('SCTN mane');
  });

  it('distinguishes planned government connections and consent from demo actions', () => {
    expect(sctnGuide('Is the SCTN passport integration live?')?.text).toContain('don’t have confirmation');
    expect(sctnGuide('How does SCTN work?')?.text).toContain('Over 18: Yes');
    expect(sctnGuide('Who approves my correction?')?.text).toContain('human reviewer');
  });

  it('links the walkthrough to the actual citizen screens', () => {
    const guide = sctnGuide('How do I use this webapp?');
    expect(guide?.text).toContain('Preview it before submitting');
    expect(guide?.links.map(link => link.to)).toEqual([
      '/citizen/profile', '/citizen/corrections', '/citizen/permissions'
    ]);
    expect(sctnGuide('sctn kivabe use kore')?.text).toContain('Profile theke nijer record dekhun');
    expect(sctnGuide('sctn kivabe use kore')?.links[0].to).toBe('/citizen/profile');
    expect(sctnGuide('What causes the tides?')).toBeUndefined();
  });
});
