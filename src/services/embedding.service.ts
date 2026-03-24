import { Document } from "@langchain/core/documents";
import { OpenAIEmbeddings } from "@langchain/openai";
import { EmbeddingData } from "../models/embedding-data.model";

/**
 * Service for generating OpenAI embeddings from document chunks
 */
export class EmbeddingService {
  /**
   * Generate embeddings for document chunks and return structured data
   */
  async generateEmbeddings(chunks: Document[]): Promise<EmbeddingData> {
    const embeddings = new OpenAIEmbeddings({
      model: "text-embedding-3-small",
      dimensions: 1024,
    });

    // Generate embeddings for all chunks
    const vectors = await embeddings.embedDocuments(
      chunks.map((c) => c.pageContent)
    );

    // Structure the data for storage
    return {
      version: "1.0",
      model: "text-embedding-3-small",
      generatedAt: new Date().toISOString(),
      embeddings: chunks.map((chunk, i) => ({
        id: `chunk-${i}`,
        content: chunk.pageContent,
        embedding: vectors[i],
        metadata: chunk.metadata,
      })),
    };
  }
}
