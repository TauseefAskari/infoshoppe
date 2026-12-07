// Until the backend exists the homepage runs on the bundled sample data.
// Set VITE_USE_MOCK=false to switch every service to the real API.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

/** Resolve after a short delay so loading states behave like a real request. */
export const mockResponse = (data, delay = 250) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), delay));
