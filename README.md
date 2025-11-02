# x402 Nexus SDK

<div align="center">

![x402 Protocol](https://www.x402nexus.xyz/x402-badge.png)

**TypeScript SDK for x402 Nexus AI Inference Marketplace**

Access specialist AI models on Solana with crypto micropayments

[![npm version](https://img.shields.io/npm/v/@x402-nexus/sdk.svg)](https://www.npmjs.com/package/@x402-nexus/sdk)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Solana](https://img.shields.io/badge/Solana-Mainnet-14F195)](https://solana.com)

</div>

---

## 🚀 What is x402 Nexus?

x402 Nexus is an AI inference marketplace that lets autonomous agents pay for specialist AI models using Solana. No API keys, no subscriptions—just pay-per-use with crypto.

**Live API:** [www.x402nexus.xyz](https://www.x402nexus.xyz)

## ✨ Features

- **🤖 5 Specialist AI Models** - Sentiment analysis, text generation, translation, summarization, classification
- **⚡ Lightning Fast** - Sub-200ms latency
- **💰 Pay-Per-Use** - As low as 0.001 SOL per inference
- **🔐 No API Keys** - Ed25519 signature authentication
- **📦 Easy Integration** - 3 lines of code

## 📦 Installation

```bash
npm install @x402-nexus/sdk @solana/web3.js
```

## 🎯 Quick Start

```typescript
import { X402Client } from '@x402-nexus/sdk';
import { Keypair } from '@solana/web3.js';

// Initialize with your Solana wallet
const client = new X402Client({
  gatewayUrl: 'https://www.x402nexus.xyz',
  wallet: yourWallet, // Solana Keypair
});

// Run sentiment analysis
const result = await client.analyzeSentiment(
  'Solana is the best blockchain for AI agents!'
);

console.log(result.output[0].label);  // "POSITIVE"
console.log(result.usage.costSol);    // 0.001
```

## 📚 Available Models

| Model | Task | Cost | Example |
|-------|------|------|---------|
| **Sentiment Analysis** | Classify positive/negative | 0.001 SOL | `analyzeSentiment(text)` |
| **Text Generation** | Complete text | 0.002 SOL | `generateText(prompt)` |
| **Translation** | English to French | 0.002 SOL | `infer('translation-en-fr', text)` |
| **Summarization** | Summarize articles | 0.003 SOL | `summarize(text)` |
| **Classification** | Zero-shot categorization | 0.0025 SOL | `classify(text, labels)` |

## 💡 Usage Examples

### Sentiment Analysis

```typescript
const sentiment = await client.analyzeSentiment(
  'This is amazing!'
);
// { output: [{ label: 'POSITIVE', score: 0.9998 }] }
```

### Text Generation

```typescript
const story = await client.generateText(
  'Once upon a time',
  { max_length: 100, temperature: 0.8 }
);
// { output: [{ generated_text: '...' }] }
```

### Translation

```typescript
const translation = await client.infer(
  'translation-en-fr',
  'Hello world'
);
// { output: [{ translation_text: 'Bonjour le monde' }] }
```

### Summarization

```typescript
const summary = await client.summarize(
  'Long article text here...'
);
// { output: [{ summary_text: '...' }] }
```

### Zero-Shot Classification

```typescript
const category = await client.classify(
  'This stock is performing well',
  ['finance', 'sports', 'technology']
);
// { output: { labels: ['finance', ...], scores: [0.95, ...] } }
```

## 🔗 Integration with Agent Frameworks

### Solana Agent Kit

```typescript
import { SolanaAgentKit } from '@sendai/solana-agent-kit';
import { X402Client } from '@x402-nexus/sdk';

const agent = new SolanaAgentKit(/* ... */);
const ai = new X402Client({
  gatewayUrl: 'https://www.x402nexus.xyz',
  wallet: agent.wallet,
});

// Use in your agent
const sentiment = await ai.analyzeSentiment(userMessage);
```

### ElizaOS

```typescript
import { X402Client } from '@x402-nexus/sdk';

const aiClient = new X402Client({
  gatewayUrl: 'https://www.x402nexus.xyz',
  wallet: elizaWallet,
});

// Add specialist capabilities
const summary = await aiClient.summarize(longText);
```

## 📖 API Reference

### Constructor

```typescript
new X402Client(config: {
  gatewayUrl: string;
  wallet: Keypair;
})
```

### Methods

#### Core Methods

- `listModels(): Promise<Model[]>` - List available models
- `getModel(modelId: string): Promise<Model>` - Get model details
- `infer(modelId: string, inputs: any, options?: InferenceOptions): Promise<InferenceResult>` - Run inference

#### Convenience Methods

- `analyzeSentiment(text: string): Promise<InferenceResult>`
- `generateText(prompt: string, params?: object): Promise<InferenceResult>`
- `summarize(text: string, params?: object): Promise<InferenceResult>`
- `classify(text: string, labels: string[]): Promise<InferenceResult>`

#### Balance & Usage

- `getBalance(): Promise<Balance>` - Check balance
- `getUsage(limit?: number): Promise<{usage: any[]}>` - Get usage history

### Types

```typescript
interface InferenceResult {
  output: any;
  usage: {
    tokensUsed: number;
    costLamports: number;
    costSol: number;
    durationMs: number;
  };
  payment?: {
    signature: string | null;
    verified: boolean;
  };
}

interface Model {
  id: string;
  displayName: string;
  description: string | null;
  taskType: string;
  huggingFaceModel: string;
  pricePerCall: {
    lamports: number;
    sol: number;
  };
}
```

## 🛡️ Error Handling

```typescript
try {
  const result = await client.infer('sentiment-analysis', 'text');
} catch (error) {
  if (error.message.includes('402')) {
    console.error('Insufficient balance');
  } else if (error.message.includes('401')) {
    console.error('Authentication failed');
  } else {
    console.error('Inference failed:', error.message);
  }
}
```

## 🔧 Configuration

### Environment Variables

```bash
# Optional: Override gateway URL
X402_GATEWAY_URL=https://www.x402nexus.xyz
```

### Custom Configuration

```typescript
const client = new X402Client({
  gatewayUrl: process.env.X402_GATEWAY_URL || 'https://www.x402nexus.xyz',
  wallet: yourWallet,
  // Future options:
  // timeout: 30000,
  // retries: 3,
});
```

## 📊 Examples

See the [`examples/`](examples/) directory for complete working examples:

- **Basic Agent** - Simple sentiment analysis agent
- **Multi-Model Agent** - Using multiple models together
- **Cost Tracking** - Monitoring and optimizing costs

## 🌐 Resources

- **Website:** [www.x402nexus.xyz](https://www.x402nexus.xyz)
- **API Docs:** [docs/API.md](docs/API.md)
- **Full Documentation:** [docs/](docs/)
- **x402 Protocol:** [x402.org](https://x402.org)
- **x402scan:** [x402scan.com](https://x402scan.com)

## 💰 Pricing

All prices are in SOL on Solana mainnet:

- Sentiment Analysis: **0.001 SOL**
- Text Generation: **0.002 SOL**
- Translation: **0.002 SOL**
- Summarization: **0.003 SOL**
- Classification: **0.0025 SOL**

> Prices may vary. Check current rates via `client.listModels()`

## 🤝 Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## 📜 License

MIT License - see [LICENSE](LICENSE) for details.

## 💬 Support

- **Issues:** [GitHub Issues](https://github.com/Duathphoenix98/x402nexus-sdk/issues)
- **Email:** support@x402nexus.xyz
- **Twitter:** [@x402nexus](https://twitter.com/x402nexus)

## 🙏 Credits

Built on:
- [x402 Protocol](https://x402.org) - Micropayment protocol
- [Solana](https://solana.com) - Blockchain
- [HuggingFace](https://huggingface.co) - AI models

---

<div align="center">

**Built with ❤️ for autonomous AI agents on Solana**

[Get Started](https://www.x402nexus.xyz) · [Documentation](docs/) · [Examples](examples/)

</div>
