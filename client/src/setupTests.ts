import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// jsdom mein <dialog> ke showModal/close nahi hote
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

// No test talks to a real socket server
vi.mock("./lib/socket", async () => ({
  createSocket: (await import("./test/fakeSocket")).createFakeSocket,
}));
