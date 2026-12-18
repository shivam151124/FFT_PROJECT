import '@testing-library/jest-dom';

if (typeof globalThis.BroadcastChannel === 'undefined') {
  globalThis.BroadcastChannel = class {
    constructor(name) {
      this.name = name;
    }
    postMessage() {}
    close() {}
  };
}
