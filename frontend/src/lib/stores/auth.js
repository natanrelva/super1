import { writable } from 'svelte/store';
import { browser } from '$app/environment';

function createAuthStore() {
  const storedUser = browser ? localStorage.getItem('user') : null;
  const storedToken = browser ? localStorage.getItem('token') : null;

  const { subscribe, set, update } = writable({
    user: storedUser ? JSON.parse(storedUser) : null,
    token: storedToken
  });

  return {
    subscribe,
    login: (user, token) => {
      if (browser) {
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('token', token);
      }
      set({ user, token });
    },
    logout: () => {
      if (browser) {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
      set({ user: null, token: null });
    },
    updateUser: (user) => {
      if (browser) {
        localStorage.setItem('user', JSON.stringify(user));
      }
      update(state => ({ ...state, user }));
    }
  };
}

export const auth = createAuthStore();
