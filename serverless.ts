import 'dotenv/config';
import type { AWS } from '@serverless/typescript';

declare const module: { exports: AWS };

const sourceCvBucket = 'ahurynovich-cv-config';
const sourceCvKeyPrefix = 'assets/';
const sourceCvFileName = 'CV.pdf';
const embeddingsBucket = 'ahurynovich-cv-ai-chat-embeddings';

const serverlessConfiguration: AWS = {
    service: 'ahurynovich-cv-ai-chat',
    frameworkVersion: '3',

    provider: {
        name: 'aws',
        runtime: 'nodejs18.x',
        region: 'eu-west-1',
        memorySize: 512,
        timeout: 30,
        environment: {
            OPENAI_API_KEY: '${env:OPENAI_API_KEY}',
            EMBEDDINGS_BUCKET: embeddingsBucket,
            AWS_REGION_NAME: '${self:provider.region}',
        },
        iam: {
            role: {
                statements: [
                    {
                        Effect: 'Allow',
                        Action: ['s3:GetObject'],
                        Resource: [
                            `arn:aws:s3:::${sourceCvBucket}/${sourceCvKeyPrefix}${sourceCvFileName}`,
                        ],
                    },
                    {
                        Effect: 'Allow',
                        Action: ['s3:GetObject', 's3:PutObject'],
                        Resource: [`arn:aws:s3:::${embeddingsBucket}/*`],
                    },
                ],
            },
        },
    },

    functions: {
        embeddingsGenerator: {
            handler: 'src/handlers/embeddings-generator.handler',
            description: 'Generate embeddings from uploaded CV PDF',
            memorySize: 1024,
            timeout: 300,
            events: [
                {
                    s3: {
                        bucket: sourceCvBucket,
                        event: 's3:ObjectCreated:*',
                        rules: [
                            { prefix: sourceCvKeyPrefix },
                            { suffix: sourceCvFileName },
                        ],
                        existing: true,
                    },
                },
            ],
            environment: {
                CHUNK_SIZE: '200',
                CHUNK_OVERLAP: '20',
            },
        },
        query: {
            handler: 'src/handlers/query-handler.handler',
            description: 'Answer questions about the CV using RAG',
            memorySize: 512,
            timeout: 30,
            events: [
                {
                    http: {
                        path: 'api/cv/query',
                        method: 'post',
                        cors: {
                            origin: 'https://www.ahurynovich.com',
                            headers: ['Content-Type', 'X-Requested-With'],
                            allowCredentials: false,
                        },
                    },
                },
            ],
        },
    },

    resources: {
        Resources: {
            EmbeddingsBucket: {
                Type: 'AWS::S3::Bucket',
                Properties: {
                    BucketName: embeddingsBucket,
                    PublicAccessBlockConfiguration: {
                        BlockPublicAcls: true,
                        BlockPublicPolicy: true,
                        IgnorePublicAcls: true,
                        RestrictPublicBuckets: true,
                    },
                    VersioningConfiguration: {
                        Status: 'Enabled',
                    },
                },
            },
        },
    },

    plugins: ['serverless-esbuild', 'serverless-offline'],

    custom: {
        esbuild: {
            bundle: true,
            minify: false,
            sourcemap: true,
            exclude: ['aws-sdk'],
            target: 'node18',
            platform: 'node',
            concurrency: 10,
        },
    },
};

module.exports = serverlessConfiguration;
