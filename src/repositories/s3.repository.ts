import {
    S3Client,
    GetObjectCommand,
    PutObjectCommand,
} from "@aws-sdk/client-s3";

/**
 * Repository for S3 operations
 */
export class S3Repository {
    private s3Client: S3Client;

    constructor() {
        this.s3Client = new S3Client({ region: process.env.AWS_REGION_NAME || "eu-west-1" });
    }

    async getObject(bucket: string, key: string): Promise<Buffer> {
        const command = new GetObjectCommand({ Bucket: bucket, Key: key });
        const response = await this.s3Client.send(command);

        if (!response.Body) {
            throw new Error(`No body in S3 response for ${bucket}/${key}`);
        }

        return Buffer.from(await response.Body.transformToByteArray());
    }

    async putObject(bucket: string, key: string, body: string): Promise<void> {
        const command = new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: body,
            ContentType: "application/json",
        });
        await this.s3Client.send(command);
    }
}
