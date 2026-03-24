import { Document } from "@langchain/core/documents";
import { OpenAIEmbeddings } from "@langchain/openai";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { EmbeddingData } from "../models/embedding-data.model";

/**
 * Service for creating and managing vector stores
 */
export class VectorStoreService {
  /**
   * Create a vector store from pre-computed embeddings data
   * This avoids calling the OpenAI API during query processing
   */
  async fromEmbeddingsData(
    embeddingsData: EmbeddingData
  ): Promise<MemoryVectorStore> {
    const embeddings = new OpenAIEmbeddings({
      model: "text-embedding-3-small",
      dimensions: 1024,
    });

    // Create an empty vector store
    const vectorStore = new MemoryVectorStore(embeddings);

    // Manually populate with pre-computed embeddings
    // This avoids re-computing embeddings via the OpenAI API
    for (const item of embeddingsData.embeddings) {
      await vectorStore.addVectors(
        [item.embedding],
        [
          new Document({
            pageContent: item.content,
            metadata: item.metadata,
          }),
        ]
      );
    }

    return vectorStore;
  }
}
