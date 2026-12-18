import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { setAccessToken } from "../../lib/tokenStore";
import { parseApiError, type ApiErrorInfo } from "../../lib/errors";
import * as authApi from "./authApi";
import type { LoginPayload, OnboardingPayload, SignupPayload, User } from "./types";

export type AuthStatus = "idle" | "loading" | "authenticated" | "unauthenticated";

export interface AuthState {
  status: AuthStatus;
  user: User | null;
}

const initialState: AuthState = { status: "idle", user: null };

interface ThunkConfig {
  state: { auth: AuthState };
  rejectValue: ApiErrorInfo;
}

// Page khulte hi refresh cookie se session wapas laata hai
export const bootstrapAuth = createAsyncThunk<User, void, ThunkConfig>(
  "auth/bootstrap",
  async (_, { rejectWithValue }) => {
    try {
      return (await authApi.refresh()).user;
    } catch (err) {
      return rejectWithValue(parseApiError(err));
    }
  },
  { condition: (_, { getState }) => getState().auth.status === "idle" },
);

export const signup = createAsyncThunk<User, SignupPayload, ThunkConfig>(
  "auth/signup",
  async (payload, { rejectWithValue }) => {
    try {
      const { user, accessToken } = await authApi.signup(payload);
      setAccessToken(accessToken);
      return user;
    } catch (err) {
      return rejectWithValue(parseApiError(err));
    }
  },
);

export const login = createAsyncThunk<User, LoginPayload, ThunkConfig>(
  "auth/login",
  async (payload, { rejectWithValue }) => {
    try {
      const { user, accessToken } = await authApi.login(payload);
      setAccessToken(accessToken);
      return user;
    } catch (err) {
      return rejectWithValue(parseApiError(err));
    }
  },
);

export const submitOnboarding = createAsyncThunk<User, OnboardingPayload, ThunkConfig>(
  "auth/submitOnboarding",
  async (payload, { rejectWithValue }) => {
    try {
      return await authApi.submitOnboardingStep(payload);
    } catch (err) {
      const error = parseApiError(err);
      // Server account hata deta hai, ab token ka koi kaam nahi
      if (error.code === "UNDERAGE") setAccessToken(null);
      return rejectWithValue(error);
    }
  },
);

export const logout = createAsyncThunk("auth/logout", async () => {
  try {
    await authApi.logout();
  } finally {
    setAccessToken(null);
  }
});

const signedIn = (state: AuthState, user: User) => {
  state.status = "authenticated";
  state.user = user;
};

const signedOut = (state: AuthState) => {
  state.status = "unauthenticated";
  state.user = null;
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionExpired: signedOut,
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapAuth.pending, (state) => {
        state.status = "loading";
      })
      .addCase(bootstrapAuth.fulfilled, (state, { payload }) => signedIn(state, payload))
      .addCase(bootstrapAuth.rejected, signedOut)
      .addCase(signup.fulfilled, (state, { payload }) => signedIn(state, payload))
      .addCase(login.fulfilled, (state, { payload }) => signedIn(state, payload))
      .addCase(submitOnboarding.fulfilled, (state, { payload }) => {
        state.user = payload;
      })
      .addCase(logout.fulfilled, signedOut)
      .addCase(logout.rejected, signedOut);
  },
});

export const { sessionExpired } = authSlice.actions;
export default authSlice.reducer;
