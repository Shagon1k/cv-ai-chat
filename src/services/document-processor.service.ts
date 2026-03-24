import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import pdfParse from "pdf-parse";

/**
 * Service for loading and processing PDF documents
 */
export class DocumentProcessorService {
  /**
   * Load PDF from a buffer and convert to LangChain Document
   */
  async loadPdfFromBuffer(buffer: Buffer): Promise<Document[]> {
    const data = await pdfParse(buffer);
    return [
      new Document({
        pageContent: data.text,
        metadata: { source: "cv.pdf" },
      }),
    ];
  }

  /**
   * Split documents into smaller chunks with overlap
   */
  async splitDocuments(docs: Document[]): Promise<Document[]> {
    const chunkSize = parseInt(process.env.CHUNK_SIZE || "200");
    const chunkOverlap = parseInt(process.env.CHUNK_OVERLAP || "20");

    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize,
      chunkOverlap,
    });

    const chunks: Document[] = [];
    for (const doc of docs) {
      const splitDocs = await splitter.splitDocuments([doc]);
      chunks.push(...splitDocs);
    }

    return chunks;
  }
}
