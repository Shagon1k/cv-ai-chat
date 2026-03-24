# Deployment Guide

## Prerequisites Checklist

- [ ] Node.js 18.x or later installed
- [ ] AWS CLI configured with credentials (`aws configure`)
- [ ] OpenAI API key ready
- [ ] Serverless Framework installed globally (`npm install -g serverless`)

## Step-by-Step Deployment

### 1. Configure Environment Variables

Create a `.env` file (for local testing only):

```bash
cp .env.example .env
```

Edit `.env` and add your OpenAI API key:

```
OPENAI_API_KEY=sk-your-actual-key-here
```

**Important:** The `.env` file is only for local development. For Lambda, you'll need to set the OpenAI API key in `serverless.yml` or use AWS Systems Manager Parameter Store.

### 2. Verify AWS Credentials

```bash
aws sts get-caller-identity
```

This should return your AWS account information. Make sure you're using the correct account and have permissions to create:
- Lambda functions
- API Gateway
- S3 buckets
- IAM roles
- CloudWatch logs

### 3. Deploy to AWS

```bash
npm run deploy:dev
```

The deployment will:
- Create an S3 bucket: `cv-ai-chat-embeddings-dev`
- Deploy two Lambda functions: `embeddingsGenerator` and `query`
- Create an API Gateway endpoint
- Set up IAM roles and CloudWatch log groups

**Expected output:**

```
✔ Service deployed to stack cv-ai-chat-serverless-dev (XXs)

endpoints:
  POST - https://xxxxxxxxxx.execute-api.eu-west-1.amazonaws.com/dev/api/cv/query
functions:
  embeddingsGenerator: cv-ai-chat-serverless-dev-embeddingsGenerator
  query: cv-ai-chat-serverless-dev-query
```

**Save the API endpoint URL** - you'll need it to test queries!

### 4. Upload CV PDF

Upload your CV to trigger the embeddings generation:

```bash
aws s3 cp ./cv.pdf s3://cv-ai-chat-embeddings-dev/cv-files/cv.pdf
```

### 5. Monitor Embeddings Generation

Watch the logs to ensure embeddings are generated successfully:

```bash
npm run logs:embeddings
```

You should see output like:

```
Processing S3 event: cv-ai-chat-embeddings-dev/cv-files/cv.pdf
Downloaded PDF: XXXXX bytes
Loaded 1 documents
Split into XX chunks
Generated XX embeddings using text-embedding-3-small
Embeddings stored at: cv-ai-chat-embeddings-dev/embeddings/cv-embeddings.json
```

### 6. Verify Embeddings Were Created

```bash
aws s3 ls s3://cv-ai-chat-embeddings-dev/embeddings/
```

You should see `cv-embeddings.json` listed.

### 7. Test the Query Endpoint

Set your API endpoint:

```bash
export API_URL="https://xxxxxxxxxx.execute-api.eu-west-1.amazonaws.com/dev"
```

Test a query:

```bash
curl -X POST $API_URL/api/cv/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What programming languages does the candidate know?"}'
```

Expected response:

```json
{
  "answer": "Based on the CV, the candidate is proficient in JavaScript, TypeScript, Python...",
  "metadata": {
    "duration": 1234,
    "cached": false
  }
}
```

### 8. Test Cold Start vs Warm Start

Run the same query again immediately:

```bash
curl -X POST $API_URL/api/cv/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What programming languages does the candidate know?"}'
```

The second response should have:
- Lower `duration` (< 1500ms)
- `"cached": true` in metadata

## Production Deployment

When ready for production:

```bash
npm run deploy:prod
```

This creates a separate stack with:
- S3 bucket: `cv-ai-chat-embeddings-prod`
- Separate Lambda functions
- New API Gateway endpoint

## Monitoring

### View Query Logs

```bash
npm run logs:query
```

### View Embeddings Generator Logs

```bash
npm run logs:embeddings
```

### CloudWatch Logs Console

Navigate to AWS CloudWatch Logs and look for:
- `/aws/lambda/cv-ai-chat-serverless-dev-query`
- `/aws/lambda/cv-ai-chat-serverless-dev-embeddingsGenerator`

## Troubleshooting

### Issue: Deployment fails with "Access Denied"

**Solution:** Ensure your AWS credentials have sufficient permissions. You need:
- `iam:CreateRole`, `iam:PutRolePolicy`
- `lambda:CreateFunction`, `lambda:UpdateFunctionCode`
- `apigateway:*`
- `s3:CreateBucket`, `s3:PutObject`, `s3:GetObject`
- `logs:CreateLogGroup`, `logs:PutRetentionPolicy`

### Issue: Query returns "Query processing failed"

**Diagnosis:**

```bash
npm run logs:query
```

**Common causes:**
1. Embeddings not generated yet - upload CV first
2. Invalid OpenAI API key - check environment variables
3. Embeddings JSON corrupted - regenerate by re-uploading CV

### Issue: Embeddings generation times out

**Solution:** Increase timeout in `serverless.yml`:

```yaml
functions:
  embeddingsGenerator:
    timeout: 600  # 10 minutes instead of 5
```

### Issue: CORS errors

**Diagnosis:** Check browser console for CORS errors

**Solution:** Update `serverless.yml` to allow your domain:

```yaml
cors:
  origin: 'https://yourdomain.com'
```

## Updating the Deployment

After making code changes:

```bash
npm run deploy:dev
```

Serverless Framework will:
- Update Lambda function code
- Keep existing resources (S3 bucket, API Gateway)
- Update IAM roles if needed

## Cleanup

To remove all AWS resources:

```bash
npm run remove
```

**Warning:** This will:
- Delete Lambda functions
- Delete API Gateway
- **NOT** delete the S3 bucket (by default, to prevent data loss)

To delete the S3 bucket manually:

```bash
aws s3 rm s3://cv-ai-chat-embeddings-dev --recursive
aws s3 rb s3://cv-ai-chat-embeddings-dev
```

## Cost Monitoring

Track costs in AWS Cost Explorer:
- Filter by service: Lambda, API Gateway, S3
- Filter by tag: `SERVERLESS:cv-ai-chat-serverless`

Expected costs: ~$0.22/month for 100 queries/day (covered by AWS Free Tier)

## Security Best Practices

1. **OpenAI API Key:** Store in AWS Systems Manager Parameter Store instead of environment variables:

```yaml
environment:
  OPENAI_API_KEY: ${ssm:/cv-ai-chat/openai-api-key}
```

2. **S3 Bucket:** Enable versioning and encryption (already configured in `serverless.yml`)

3. **API Gateway:** Add API key authentication if needed:

```yaml
events:
  - http:
      path: api/cv/query
      method: post
      private: true
```

4. **Lambda:** Monitor CloudWatch metrics for unusual activity

## Next Steps

- [ ] Set up custom domain name in API Gateway
- [ ] Add API key authentication
- [ ] Set up CloudWatch alarms for errors
- [ ] Configure AWS WAF for DDoS protection
- [ ] Set up CI/CD pipeline (GitHub Actions, etc.)
