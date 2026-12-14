import '@testing-library/jest-dom';

// Mock ResizeObserver for D3 and Canvas container tests
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
