export interface EmbeddingData {
  version: string;
  model: string;
  generatedAt: string;
  embeddings: Array<{
    id: string;
    content: string;
    embedding: number[];
    metadata: any;
  }>;
}
