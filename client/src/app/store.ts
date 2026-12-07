import { combineReducers, configureStore } from "@reduxjs/toolkit";
import authReducer, { sessionExpired } from "../features/auth/authSlice";
import { setAuthFailureHandler } from "../lib/axios";

const rootReducer = combineReducers({ auth: authReducer });

export type RootState = ReturnType<typeof rootReducer>;

export const createAppStore = (preloadedState?: Partial<RootState>) =>
  configureStore({ reducer: rootReducer, preloadedState });

export const store = createAppStore();

setAuthFailureHandler(() => store.dispatch(sessionExpired()));

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = typeof store.dispatch;
