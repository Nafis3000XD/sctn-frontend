import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import CitizenDashboard from '../src/pages/CitizenDashboard';
import api from '../src/lib/axios';
import { useAuthStore } from '../src/store/useAuthStore';

vi.mock('../src/lib/axios', () => ({
  API_ORIGIN: '',
  default: { get: vi.fn(), post: vi.fn() }
}));

beforeEach(() => {
  vi.resetAllMocks();
  useAuthStore.setState({ user: { id: 'citizen-1', email: 'maya@example.test', role: 'Citizen' } });
  vi.mocked(api.get).mockImplementation(async path => ({
    data: path === '/citizen/profile' ? { fullName: 'Maya Tesst', dob: '2000-01-01T00:00:00.000Z' } : []
  }));
});

function citizenPortal() {
  render(<MemoryRouter initialEntries={['/citizen/profile']}>
    <Routes><Route path="/citizen/*" element={<CitizenDashboard />} /></Routes>
  </MemoryRouter>);
}

it('submits from the direct action without an AI request', async () => {
  vi.mocked(api.post)
    .mockResolvedValueOnce({ data: { id: 'attempt-1', step: 'FORM', risk: 'LOW', currentName: 'Maya Tesst' } })
    .mockResolvedValueOnce({ data: { id: 'request-1' } });
  const user = userEvent.setup();
  citizenPortal();
  await user.click(await screen.findByRole('button', { name: 'Request a name correction' }));
  expect(await screen.findByLabelText('Current name')).toHaveValue('Maya Tesst');
  await user.type(screen.getByLabelText('Proposed name'), 'Maya Test');
  await user.type(screen.getByLabelText('Reason for correction'), 'One letter is repeated.');
  await user.click(screen.getByRole('button', { name: 'Submit for review' }));
  expect(await screen.findByText('Request ID request-1')).toBeVisible();
  expect(api.post).toHaveBeenNthCalledWith(1, '/citizen/name-corrections/attempts');
  expect(api.post).toHaveBeenNthCalledWith(2, '/citizen/name-corrections/attempts/attempt-1/submit',
    { proposedName: 'Maya Test', reason: 'One letter is repeated.' });
});

it('recognizes Bangla in the Support Box and keeps the form locked until the server unlocks it', async () => {
  vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 'attempt-2', step: 'PASSWORD', risk: 'MEDIUM' } });
  const user = userEvent.setup();
  citizenPortal();
  await user.click(await screen.findByRole('button', { name: 'Open citizen chat' }));
  await user.click(screen.getByRole('button', { name: 'Support', exact: true }));
  await user.type(screen.getByPlaceholderText('Type your message...'), 'আমার নামে বানান ভুল আছে');
  await user.click(screen.getByRole('button', { name: 'Send', exact: true }));
  expect(await screen.findByLabelText('Current password')).toBeVisible();
  expect(screen.queryByLabelText('Proposed name')).toBeNull();
  expect(api.post).toHaveBeenCalledExactlyOnceWith('/citizen/name-corrections/attempts');
});

