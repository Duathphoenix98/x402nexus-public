# API Reference

Complete API documentation for x402 Nexus Gateway.

## Base URL

**Production:** `https://www.x402nexus.xyz`

## Authentication

All authenticated requests require these headers:

```
x-agent-wallet: <base58-public-key>
x-payment-signature: <base58-signature>
x-timestamp: <unix-timestamp>
x-nonce: <random-string>
```

### Signature Generation

Sign this challenge with your Solana keypair:

```
x402-auth|<timestamp>|<nonce>
```

**TypeScript Example:**

```typescript
import { Keypair } from '@solana/web3.js';
import * as nacl from 'tweetnacl';
import bs58 from 'bs58';

const timestamp = Math.floor(Date.now() / 1000);
const nonce = Math.random().toString(36).substring(7);
const challenge = `x402-auth|${timestamp}|${nonce}`;

const signature = nacl.sign.detached(
  Buffer.from(challenge),
  wallet.secretKey
);

const headers = {
  'x-agent-wallet': wallet.publicKey.toBase58(),
  'x-payment-signature': bs58.encode(signature),
  'x-timestamp': timestamp.toString(),
  'x-nonce': nonce,
};
```

## Endpoints

### GET /v1/models

List all available AI models.

**No authentication required.**

**Response:**
```json
[
  {
    "id": "sentiment-analysis",
    "displayName": "Sentiment Analysis",
    "description": "Analyze sentiment of text",
    "taskType": "text-classification",
    "huggingFaceModel": "distilbert/distilbert-base-uncased-finetuned-sst-2-english",
    "pricePerCall": {
      "lamports": 1000000,
      "sol": 0.001
    },
    "enabled": true
  }
]
```

### POST /v1/inference

Run AI inference on a model.

**Authentication required.**

**Request Body:**
```json
{
  "modelId": "sentiment-analysis",
  "inputs": "Solana is amazing!",
  "parameters": {}
}
```

**Response:**
```json
{
  "output": [
    { "label": "POSITIVE", "score": 0.9998 }
  ],
  "usage": {
    "tokensUsed": 24,
    "costLamports": 1000000,
    "costSol": 0.001,
    "durationMs": 152
  },
  "payment": {
    "signature": null,
    "verified": false
  }
}
```

### GET /v1/balance

Check agent balance.

**Authentication required.**

**Response:**
```json
{
  "wallet": "9GRqr...",
  "balance": {
    "lamports": 10000000,
    "sol": 0.01
  }
}
```

### GET /.well-known/x402

Get x402 protocol payment context.

**No authentication required.**

Returns x402 schema for all models.

## Error Responses

### 400 Bad Request
```json
{
  "error": "Model ID is required"
}
```

### 401 Unauthorized
```json
{
  "error": "Invalid signature"
}
```

### 402 Payment Required
```json
{
  "error": "Insufficient balance",
  "required": 1000000,
  "available": 0
}
```

### 404 Not Found
```json
{
  "error": "Model not found: invalid-id"
}
```

### 429 Too Many Requests
```json
{
  "error": "Rate limit exceeded"
}
```

### 500 Internal Server Error
```json
{
  "error": "Inference failed"
}
```

## Rate Limits

- **Default:** 100 requests/minute per wallet
- **Burst:** 20 requests/second

Response headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640000000
```

## Status Codes

- `200` - Success
- `400` - Bad Request
- `401` - Unauthorized
- `402` - Payment Required
- `404` - Not Found
- `429` - Rate Limited
- `500` - Server Error

## Model-Specific Inputs

### Sentiment Analysis
```typescript
{
  modelId: "sentiment-analysis",
  inputs: "text to analyze"
}
```

### Text Generation
```typescript
{
  modelId: "text-generation",
  inputs: "prompt text",
  parameters: {
    max_length: 100,
    temperature: 0.8
  }
}
```

### Translation
```typescript
{
  modelId: "translation-en-fr",
  inputs: "English text"
}
```

### Summarization
```typescript
{
  modelId: "summarization",
  inputs: "long article text..."
}
```

### Zero-Shot Classification
```typescript
{
  modelId: "zero-shot-classification",
  inputs: {
    sequences: ["text to classify"],
    candidate_labels: ["label1", "label2"]
  }
}
```

## Best Practices

1. **Cache model list** - Models don't change often
2. **Handle rate limits** - Implement exponential backoff
3. **Monitor costs** - Track `usage.costSol`
4. **Error handling** - Wrap calls in try-catch
5. **Check balance** - Before making expensive calls

## Resources

- **Website:** [www.x402nexus.xyz](https://www.x402nexus.xyz)
- **SDK:** [npm package](https://www.npmjs.com/package/@x402-nexus/sdk)
- **x402 Protocol:** [x402.org](https://x402.org)
