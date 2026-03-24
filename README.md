# CV AI Chat - Serverless RAG Application

A Retrieval-Augmented Generation (RAG) application that answers questions about a CV using LangChain + OpenAI, deployed to AWS Lambda + API Gateway.

## Architecture

```
User uploads CV to S3
         ↓
┌────────────────────────────┐
│ Embeddings Generator Lambda│
│  - Load PDF from S3        │
│  - Split into chunks       │
│  - Generate embeddings     │
│  - Store JSON to S3        │
└────────────────────────────┘
         ↓
    S3: embeddings/cv-embeddings.json
         ↓
User queries API Gateway
         ↓
┌────────────────────────────┐
│    Query Lambda            │
│  - Load embeddings from S3 │
│  - Build vector store      │
│  - Execute RAG chain       │
│  - Return answer           │
└────────────────────────────┘
```

## Installation

```bash
# Install dependencies
npm install

# Install Serverless Framework globally (if not already installed)
npm install -g serverless

# Configure AWS credentials
aws configure
```

## Configuration

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Add your OpenAI API key to `.env`:
```
OPENAI_API_KEY=sk-your-actual-key-here
```

## Deployment

### Deploy

```bash
npm run deploy
```

The deployment will output:
- API Gateway endpoint URL
- Lambda function names
- S3 bucket name

## Usage

### 1. Upload CV PDF

### 2. Query the API

## API Reference

### POST /api/cv/query

Query the CV using natural language.

**Request:**

```json
{
  "question": "What experience does the candidate have with React?"
}
```

**Response:**

```json
{
  "answer": "The candidate has 5+ years of experience with React...",
  "metadata": {
    "duration": 1234,
    "cached": true
  }
}
```

**Status Codes:**
- `200`: Success
- `400`: Invalid request (missing question field)
- `500`: Server error
