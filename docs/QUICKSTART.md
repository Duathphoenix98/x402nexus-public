# Quick Start Guide

Get started with x402 Nexus in 5 minutes!

## Prerequisites

- Node.js 18+ and npm
- Basic TypeScript knowledge
- A Solana wallet (or create one with the SDK)

## Installation

```bash
npm install @x402-nexus/sdk @solana/web3.js
```

## Your First Inference

### Step 1: Import Dependencies

```typescript
import { X402Client } from '@x402-nexus/sdk';
import { Keypair } from '@solana/web3.js';
```

### Step 2: Create or Load Wallet

```typescript
// Option 1: Create new wallet
const wallet = Keypair.generate();
console.log('Public Key:', wallet.publicKey.toBase58());

// Option 2: Load existing wallet
import fs from 'fs';
const secretKey = JSON.parse(fs.readFileSync('wallet.json', 'utf-8'));
const wallet = Keypair.fromSecretKey(Uint8Array.from(secretKey));
```

### Step 3: Initialize Client

```typescript
const client = new X402Client({
  gatewayUrl: 'https://www.x402nexus.xyz',
  wallet,
});
```

### Step 4: List Models

```typescript
const models = await client.listModels();
console.log('Available models:', models.length);

models.forEach(model => {
  console.log(`- ${model.displayName}: ${model.pricePerCall.sol} SOL`);
});
```

### Step 5: Run Inference

```typescript
const result = await client.analyzeSentiment(
  'Solana is the best blockchain for AI agents!'
);

console.log('Sentiment:', result.output[0].label);
console.log('Confidence:', result.output[0].score);
console.log('Cost:', result.usage.costSol, 'SOL');
```

## Complete Example

```typescript
import { X402Client } from '@x402-nexus/sdk';
import { Keypair } from '@solana/web3.js';

async function main() {
  // Create wallet
  const wallet = Keypair.generate();

  // Initialize client
  const client = new X402Client({
    gatewayUrl: 'https://www.x402nexus.xyz',
    wallet,
  });

  // Run sentiment analysis
  const sentiment = await client.analyzeSentiment(
    'This is an amazing project!'
  );
  console.log('Result:', sentiment.output[0]);

  // Generate text
  const story = await client.generateText(
    'Once upon a time in a blockchain world',
    { max_length: 50 }
  );
  console.log('Story:', story.output[0].generated_text);

  // Classify text
  const category = await client.classify(
    'The price of Bitcoin is rising',
    ['finance', 'sports', 'technology']
  );
  console.log('Category:', category.output.labels[0]);
}

main().catch(console.error);
```

## Next Steps

- **Check Balance:** `await client.getBalance()`
- **View Usage:** `await client.getUsage()`
- **Try Other Models:** See [API.md](API.md) for all models
- **Error Handling:** Wrap calls in try-catch
- **Integration:** Use with Solana Agent Kit or ElizaOS

## Common Issues

### "Insufficient balance"

Solution: Use testnet or add SOL to your wallet.

### "Invalid signature"

Solution: Check that your wallet is properly initialized.

### "Rate limit exceeded"

Solution: Wait 60 seconds or implement rate limiting.

## Resources

- [Full API Documentation](API.md)
- [Examples](../examples/)
- [Website](https://www.x402nexus.xyz)

## Support

Questions? Open an [issue](https://github.com/Duathphoenix98/x402nexus-sdk/issues) or email support@x402nexus.xyz
