import { createSlice, PayloadAction } from '@reduxjs/toolkit';

import { AuthState, User } from '../redux.types';

const getInitialState = (): AuthState => {
  if (typeof window !== 'undefined') {
    const storedUser = localStorage.getItem('auth_user');
    const storedToken = localStorage.getItem('auth_access_token');
    if (storedUser && storedToken) {
      try {
        return {
          user: JSON.parse(storedUser),
          accessToken: storedToken,
          isAuthenticated: true,
        };
      } catch {
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_access_token');
      }
    }
  }
  return { user: null, accessToken: null, isAuthenticated: false };
};

const authSlice = createSlice({
  name: 'auth',
  initialState: getInitialState(),
  reducers: {
    setCredentials(state, action: PayloadAction<{ user: User; accessToken: string }>) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.isAuthenticated = true;
      localStorage.setItem('auth_user', JSON.stringify(action.payload.user));
      localStorage.setItem('auth_access_token', action.payload.accessToken);
    },
    setAccessToken(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
      localStorage.setItem('auth_access_token', action.payload);
    },
    logOut(state) {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_access_token');
    },
  },
});

export const { setCredentials, setAccessToken, logOut } = authSlice.actions;
export default authSlice.reducer;
