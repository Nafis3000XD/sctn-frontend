import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  role: string;
  profilePicture?: string;
  citizenProfile?: any;
}

interface AuthState {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  updateProfilePicture: (url: string) => void;
}

function restoreUser(): User | null {
  try {
    const user = JSON.parse(sessionStorage.getItem('user') ?? 'null') as Partial<User> | null;
    return sessionStorage.getItem('token') && user && typeof user.id === 'string'
      && typeof user.email === 'string' && typeof user.role === 'string' ? user as User : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: restoreUser(),
  token: sessionStorage.getItem('token') || null,
  login: (user, token) => {
    sessionStorage.setItem('user', JSON.stringify(user));
    sessionStorage.setItem('token', token);
    set({ user, token });
  },
  logout: () => {
    const token = sessionStorage.getItem('token');
    if (token) void import('../lib/axios').then(({ API_BASE_URL }) => fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + token }, keepalive: true,
    })).catch(() => undefined);
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('token');
    set({ user: null, token: null });
  },
  updateProfilePicture: (url) => {
    set((state) => {
      if (!state.user) return state;
      const updatedUser = { ...state.user, profilePicture: url };
      sessionStorage.setItem('user', JSON.stringify(updatedUser));
      return { user: updatedUser };
    });
  }
}));
