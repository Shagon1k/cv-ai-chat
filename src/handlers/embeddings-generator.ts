import { S3Event, S3Handler } from "aws-lambda";
import { DocumentProcessorService } from "../services/document-processor.service";
import { EmbeddingService } from "../services/embedding.service";
import { S3Repository } from "../repositories/s3.repository";

/**
 * Lambda handler triggered by S3 events when a CV PDF is uploaded
 * Generates embeddings and stores them back to S3
 */
export const handler: S3Handler = async (event: S3Event): Promise<void> => {
    try {
        const embeddingsBucket = process.env.EMBEDDINGS_BUCKET;
        if (!embeddingsBucket) {
            throw new Error("EMBEDDINGS_BUCKET environment variable is not set");
        }

        for (const record of event.Records) {
            const bucket = record.s3.bucket.name;
            const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));

            console.log(`Processing S3 event: ${bucket}/${key}`);

            // 1. Download PDF from S3
            const s3Repo = new S3Repository();
            const pdfBuffer = await s3Repo.getObject(bucket, key);
            console.log(`Downloaded PDF: ${pdfBuffer.length} bytes`);

            // 2. Load and split PDF into chunks
            const docProcessor = new DocumentProcessorService();
            const documents = await docProcessor.loadPdfFromBuffer(pdfBuffer);
            console.log(`Loaded ${documents.length} documents`);

            const chunks = await docProcessor.splitDocuments(documents);
            console.log(`Split into ${chunks.length} chunks`);

            // 3. Generate embeddings
            const embeddingService = new EmbeddingService();
            const embeddingsData = await embeddingService.generateEmbeddings(chunks);
            console.log(
                `Generated ${embeddingsData.embeddings.length} embeddings using ${embeddingsData.model}`
            );

            // 4. Store embeddings back to S3
            const embeddingsKey = "embeddings/cv-embeddings.json";
            await s3Repo.putObject(
                embeddingsBucket,
                embeddingsKey,
                JSON.stringify(embeddingsData, null, 2)
            );
            console.log(`Embeddings stored at: ${embeddingsBucket}/${embeddingsKey}`);
        }
    } catch (error) {
        console.error("Error processing S3 event:", error);
        throw error;
    }
};
