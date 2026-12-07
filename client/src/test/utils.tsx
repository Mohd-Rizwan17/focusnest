import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { Provider } from "react-redux";
import { MemoryRouter, type InitialEntry } from "react-router-dom";
import { createAppStore, type RootState } from "../app/store";

interface Options {
  route?: InitialEntry;
  preloaded?: Partial<RootState>;
}

export function renderWithProviders(ui: ReactElement, { route = "/", preloaded }: Options = {}) {
  const store = createAppStore(preloaded);
  const result = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </Provider>,
  );
  return { store, ...result };
}

export const signedOut: Partial<RootState> = { auth: { status: "unauthenticated", user: null } };
