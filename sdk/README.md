# @x402-nexus/sdk

TypeScript SDK for x402 Nexus - AI endpoint marketplace for onchain agents.

## Installation

```bash
npm install @x402-nexus/sdk @solana/web3.js
```

## Quick Start

```typescript
import { X402Client } from '@x402-nexus/sdk';
import { Keypair } from '@solana/web3.js';

// Initialize with your agent's Solana wallet
const wallet = Keypair.fromSecretKey(/* your secret key */);

const client = new X402Client({
  gatewayUrl: 'http://localhost:3000',
  wallet,
});

// List available models
const models = await client.listModels();
console.log('Available models:', models);

// Top up balance (for testing)
await client.topUpBalance(10_000_000); // 0.01 SOL

// Run inference
const result = await client.infer('sentiment-analysis',
  'Solana is the best blockchain for AI agents!'
);

console.log('Result:', result.output);
console.log('Cost:', result.usage.costSol, 'SOL');
```

## API Reference

### Constructor

```typescript
new X402Client(config: X402ClientConfig)
```

**Parameters:**
- `config.gatewayUrl` - URL of the x402 gateway
- `config.wallet` - Solana Keypair for authentication

### Methods

#### `listModels(): Promise<Model[]>`
List all available models in the marketplace.

#### `getModel(modelId: string): Promise<Model>`
Get details for a specific model.

#### `infer(modelId: string, inputs: any, options?: InferenceOptions): Promise<InferenceResult>`
Run inference on a model.

**Example:**
```typescript
const result = await client.infer('sentiment-analysis',
  'This is amazing!',
  { parameters: { top_k: 5 } }
);
```

#### `getBalance(): Promise<Balance>`
Get current balance for the authenticated agent.

#### `topUpBalance(lamports: number): Promise<Balance>`
Top up balance (for MVP testing - will be replaced with real Solana transactions).

#### `getUsage(limit?: number, offset?: number): Promise<{usage: any[]}>`
Get usage history.

### Convenience Methods

#### `analyzeSentiment(text: string)`
Shorthand for sentiment analysis.

```typescript
const result = await client.analyzeSentiment('I love this!');
// { output: [{ label: 'POSITIVE', score: 0.9998 }], ... }
```

#### `generateText(prompt: string, parameters?: object)`
Shorthand for text generation.

```typescript
const result = await client.generateText('Once upon a time', {
  max_length: 50,
  temperature: 0.8,
});
```

#### `summarize(text: string, parameters?: object)`
Shorthand for summarization.

```typescript
const result = await client.summarize('Long article text here...');
```

#### `classify(text: string, candidateLabels: string[])`
Shorthand for zero-shot classification.

```typescript
const result = await client.classify(
  'This stock is performing well',
  ['finance', 'sports', 'technology']
);
```

## Error Handling

All methods throw errors on failure. Wrap in try-catch:

```typescript
try {
  const result = await client.infer('sentiment-analysis', 'text');
} catch (error) {
  if (error.message.includes('402')) {
    console.error('Insufficient balance');
  } else {
    console.error('Inference failed:', error.message);
  }
}
```

## Integration with Solana Agent Kit

```typescript
import { SolanaAgentKit } from '@sendai/solana-agent-kit';
import { X402Client } from '@x402-nexus/sdk';

const agent = new SolanaAgentKit(/* ... */);
const specialist = new X402Client({
  gatewayUrl: process.env.X402_GATEWAY_URL,
  wallet: agent.wallet,
});

// Agent can now use specialist models
const sentiment = await specialist.analyzeSentiment(userMessage);
if (sentiment.output[0].label === 'NEGATIVE') {
  // Handle negative sentiment
}
```

## Types

```typescript
interface Model {
  id: string;
  name: string;
  description: string | null;
  taskType: string;
  hfModel: string;
  pricePerCall: {
    lamports: number;
    sol: number;
  };
}

interface InferenceResult {
  output: any;
  usage: {
    tokensUsed: number;
    costLamports: number;
    costSol: number;
    durationMs: number;
  };
}

interface Balance {
  wallet: string;
  balance: {
    lamports: number;
    sol: number;
  };
}
```

## License

MIT
