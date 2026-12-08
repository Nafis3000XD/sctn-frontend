import { describe, expect, it } from 'vitest';
import { recognizeIntent, describeStatus, type CorrectionSummary } from '../src/lib/corrections';

describe('citizen assistant intents', () => {
  it.each([
    ["My father's name is incorrect", 'fathersName'],
    ['My mother’s name is wrong', 'mothersName'],
    ['Please correct my full name', 'fullName'],
    ['The birth date on my profile is wrong', 'dob'],
    ['Change my present address', 'address'],
    ['Correct my university', 'university'],
    ['Fix my qualification', 'degree'],
    ['Update my passport', 'passport'],
    ['My driving licence is incorrect', 'drivingLicense'],
  ])('recognizes %s', (message, field) => {
    expect(recognizeIntent(message)).toEqual({ type: 'correction', field });
  });

  it('routes support, guidelines, out-of-scope and sensitive text appropriately', () => {
    expect(recognizeIntent('Contact support').type).toBe('support');
    expect(recognizeIntent('View correction guidelines').type).toBe('guidelines');
    expect(recognizeIntent('Fix my NID').type).toBe('unsupported');
    expect(recognizeIntent('My OTP is 123456').type).toBe('private');
    expect(recognizeIntent('What do I do?').type).toBe('clarify');
    expect(recognizeIntent("Correct my father's name and date of birth")).toEqual({ type: 'correction', field: undefined });
  });

  it.each(['What is climate change?', 'How do I change my bike tire?', 'What is HTTP status 404?', 'What is a passport?'])(
    'routes a general question to the local model path: %s',
    question => expect(recognizeIntent(question).type).toBe('clarify')
  );

  it('finds requests by intent, field or reference and uses the stored rejection note', () => {
    expect(recognizeIntent("What's the status of my name correction?")).toMatchObject({ type: 'tracking', field: 'fullName' });
    const id = 'SCTN-CR-1b8fbc53-9afa-4ef7-bf39-86e35dc72c58';
    expect(recognizeIntent(id)).toMatchObject({ type: 'tracking', id });
    expect(describeStatus({ label: 'Full name', status: 'REJECTED', reviewNote: 'Evidence was insufficient.' } as CorrectionSummary))
      .toBe('Full name was rejected. Reason: Evidence was insufficient.');
  });
});
