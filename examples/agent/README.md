# Example Agent

This is a demo agent showcasing how to use the x402 Nexus SDK to access specialist AI models from HuggingFace.

## What This Agent Does

1. **Lists available models** - Discovers what specialist capabilities are available
2. **Manages balance** - Checks and tops up prepaid balance
3. **Runs inference** - Demonstrates three AI tasks:
   - Sentiment analysis on multiple texts
   - Zero-shot classification of news articles
   - Text summarization of long content
4. **Tracks usage** - Shows cost and performance metrics

## Setup

1. **Generate a Solana wallet:**
   ```bash
   solana-keygen new --no-bip39-passphrase
   ```

2. **Copy the secret key** and create `.env`:
   ```bash
   cp .env.example .env
   # Edit .env and add your secret key
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Make sure the gateway is running:**
   ```bash
   # In the root directory
   npm run dev:gateway
   ```

5. **Run the example:**
   ```bash
   npm run dev
   ```

## Expected Output

```
🤖 x402 Nexus Example Agent
============================
Wallet: 7xQ2...abc123
Gateway: http://localhost:3000

📡 Checking gateway health...
✓ Gateway: ok (network: devnet)

📚 Fetching available models...
✓ Found 5 models:

1. Sentiment Analysis (sentiment-analysis)
   Task: text-classification
   Price: 0.001 SOL per call
   ...

🎯 Example 1: Sentiment Analysis
================================

Analyzing: "Solana is the best blockchain for AI agents!"
→ POSITIVE (confidence: 99.8%)
  Cost: 0.001 SOL | Tokens: 24 | Time: 234ms
...
```

## Customization

Modify [src/index.ts](src/index.ts) to:
- Test different models
- Process your own data
- Integrate with other agent frameworks
- Build autonomous workflows

## Integration with Solana Agent Kit

```typescript
import { SolanaAgentKit } from '@sendai/solana-agent-kit';
import { X402Client } from '@x402-nexus/sdk';

const agent = new SolanaAgentKit(/* ... */);
const specialist = new X402Client({
  gatewayUrl: process.env.GATEWAY_URL,
  wallet: agent.wallet,
});

// Now your agent can use specialist models
const sentiment = await specialist.analyzeSentiment(userMessage);
```

## Next Steps

- Integrate into your own agent
- Build autonomous workflows with multiple models
- Implement caching and error handling
- Add monitoring and alerting
