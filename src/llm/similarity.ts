/** Vectors are normalised, so the dot product is the cosine similarity. */
export const similarity = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)
