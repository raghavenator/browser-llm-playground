// Kept apart from writer.ts so the page doesn't load the model library.
/** How adventurous the AI is when it picks a word. */
export const TEMPERATURES = { Low: 0.3, Medium: 0.8, High: 1.2 }
export type Temperature = keyof typeof TEMPERATURES
export const VOCABULARY = 32000
