import {
    APIGatewayProxyHandler,
    APIGatewayProxyResult,
    APIGatewayProxyEvent,
} from "aws-lambda";
import { VectorStoreService } from "../services/vector-store.service";
import { RagService } from "../services/rag.service";
import { S3Repository } from "../repositories/s3.repository";
import { EmbeddingData } from "../models/embedding-data.model";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";

// GLOBAL CACHE - persists across warm Lambda invocations
let cachedEmbeddings: EmbeddingData | null = null;
let cachedVectorStore: MemoryVectorStore | null = null;

/**
 * Lambda handler for processing CV queries via API Gateway
 * Uses caching to optimize warm start performance
 */
export const handler: APIGatewayProxyHandler = async (
    event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
    const startTime = Date.now();

    try {
        // 1. Parse and validate request
        const body = JSON.parse(event.body || "{}");
        if (!body.question || typeof body.question !== "string") {
            return createResponse(400, { error: 'Missing or invalid "question" field' });
        }

        const isColdStart = !cachedVectorStore;
        console.log(`Query: "${body.question}", Cold start: ${isColdStart}`);

        // 2. Load embeddings from S3 (cached on warm starts)
        if (!cachedEmbeddings) {
            console.log("Loading embeddings from S3");
            const s3Repo = new S3Repository();
            const embeddingsBuffer = await s3Repo.getObject(
                process.env.EMBEDDINGS_BUCKET!,
                "embeddings/cv-embeddings.json"
            );
            cachedEmbeddings = JSON.parse(embeddingsBuffer.toString());
            console.log(`Loaded ${cachedEmbeddings!.embeddings.length} embeddings`);
        } else {
            console.log("Using cached embeddings");
        }

        // 3. Build vector store (cached on warm starts)
        if (!cachedVectorStore) {
            console.log("Building vector store");
            const vectorStoreService = new VectorStoreService();
            cachedVectorStore = await vectorStoreService.fromEmbeddingsData(
                cachedEmbeddings!
            );
            console.log("Vector store ready");
        } else {
            console.log("Using cached vector store");
        }

        // 4. Execute RAG query
        const ragService = new RagService(cachedVectorStore);
        const answer = await ragService.query(body.question);

        const duration = Date.now() - startTime;
        console.log(`Completed in ${duration}ms`);

        return createResponse(200, {
            answer,
            metadata: {
                duration,
                cached: !isColdStart,
            },
        });
    } catch (error) {
        console.error("Error processing query:", error);
        return createResponse(500, {
            error: "Query processing failed",
            message: error instanceof Error ? error.message : "Unknown error",
        });
    }
};

/**
 * Create API Gateway response with CORS headers
 */
function createResponse(statusCode: number, body: any): APIGatewayProxyResult {
    return {
        statusCode,
        headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "https://www.ahurynovich.com",
            "Access-Control-Allow-Headers": "Content-Type,X-Requested-With",
            "Access-Control-Allow-Methods": "POST,OPTIONS",
        },
        body: JSON.stringify(body),
    };
}
