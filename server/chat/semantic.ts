/**
 * Search by meaning. A small sentence-embedding model (all-MiniLM-L6-v2, about 25 MB) runs on
 * this server: no API key and no quota. Each piece of site content and each question becomes a
 * vector, and the closest vectors are the most related, even when they share no words
 * ("a tool for building dashboards" finds the VTAB Reporting Platform).
 *
 * The model is downloaded once into the cache folder on first use. If it cannot load, search
 * quietly falls back to keywords only.
 */
import path from 'node:path';

const MODEL = 'Xenova/all-MiniLM-L6-v2';

type Extractor = (text: string | string[], opts: { pooling: 'mean'; normalize: boolean }) => Promise<{ data: Float32Array; dims: number[] }>;

export class SemanticIndex {
  private extractor: Extractor | null = null;
  private loading: Promise<void> | null = null;
  private failed = false;
  private vectors = new Map<string, Float32Array>(); // doc id -> vector
  private texts = new Map<string, string>(); // doc id -> text the vector was made from
  private queryCache = new Map<string, Float32Array>();

  constructor(private cacheDir?: string) {}

  get ready() {
    return Boolean(this.extractor) && this.vectors.size > 0;
  }

  get status() {
    return this.failed ? 'off (model unavailable)' : this.ready ? `on (${this.vectors.size} items)` : 'loading';
  }

  private async load() {
    if (this.extractor || this.failed) return;
    this.loading ??= (async () => {
      try {
        const { pipeline, env } = await import('@huggingface/transformers');
        if (this.cacheDir) env.cacheDir = path.join(this.cacheDir, 'models');
        this.extractor = (await pipeline('feature-extraction', MODEL, { dtype: 'q8' })) as unknown as Extractor;
      } catch (e) {
        this.failed = true;
        console.warn('Chat semantic search unavailable, using keywords only:', (e as Error).message);
      }
    })();
    await this.loading;
  }

  private async embed(texts: string[]): Promise<Float32Array[]> {
    const out = await this.extractor!(texts, { pooling: 'mean', normalize: true });
    const dim = out.dims[out.dims.length - 1];
    return texts.map((_, i) => out.data.slice(i * dim, (i + 1) * dim));
  }

  /** Embeds new or changed documents; unchanged ones keep their vectors. */
  async index(docs: { id: string; text: string }[]) {
    await this.load();
    if (!this.extractor) return;
    const ids = new Set(docs.map(d => d.id));
    for (const id of [...this.vectors.keys()]) if (!ids.has(id)) { this.vectors.delete(id); this.texts.delete(id); }
    const todo = docs.filter(d => this.texts.get(d.id) !== d.text);
    for (let i = 0; i < todo.length; i += 16) {
      const batch = todo.slice(i, i + 16);
      const vecs = await this.embed(batch.map(d => d.text));
      batch.forEach((d, j) => { this.vectors.set(d.id, vecs[j]); this.texts.set(d.id, d.text); });
    }
  }

  /** Similarity (0 to 1) of every indexed document to the query, highest first. */
  async search(query: string, k: number): Promise<{ id: string; score: number }[]> {
    if (!this.ready) return [];
    const key = query.toLowerCase().trim();
    let q = this.queryCache.get(key);
    if (!q) {
      [q] = await this.embed([query]);
      if (this.queryCache.size > 500) this.queryCache.delete(this.queryCache.keys().next().value!);
      this.queryCache.set(key, q);
    }
    const scored: { id: string; score: number }[] = [];
    for (const [id, v] of this.vectors) {
      let dot = 0;
      for (let i = 0; i < v.length; i++) dot += v[i] * q[i];
      scored.push({ id, score: dot });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, k);
  }
}
