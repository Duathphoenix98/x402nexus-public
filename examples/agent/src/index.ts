import { X402Client } from '@x402-nexus/sdk';
import { Keypair } from '@solana/web3.js';
import { config } from 'dotenv';
import bs58 from 'bs58';

config();

const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:3000';
const AGENT_SECRET_KEY = process.env.AGENT_SECRET_KEY;
const SOLANA_RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

type SentimentOutput = Array<{ label: string; score: number }>;
interface ZeroShotOutput {
  labels: string[];
  scores: number[];
  sequence: string;
}
type SummaryOutput = Array<{ summary_text: string }>;

function asSentimentOutput(data: unknown): SentimentOutput {
  if (!Array.isArray(data)) {
    throw new Error('Unexpected sentiment output format');
  }
  return data as SentimentOutput;
}

function asZeroShotOutput(data: unknown): ZeroShotOutput {
  if (!data || typeof data !== 'object') {
    throw new Error('Unexpected zero-shot output format');
  }
  const { labels, scores } = data as ZeroShotOutput;
  if (!Array.isArray(labels) || !Array.isArray(scores)) {
    throw new Error('Unexpected zero-shot output format');
  }
  return data as ZeroShotOutput;
}

function asSummaryOutput(data: unknown): SummaryOutput {
  if (!Array.isArray(data)) {
    throw new Error('Unexpected summary output format');
  }
  return data as SummaryOutput;
}

if (!AGENT_SECRET_KEY) {
  console.error('Error: AGENT_SECRET_KEY environment variable not set');
  console.error('Generate a key with: solana-keygen new --no-bip39-passphrase');
  console.error('Then set AGENT_SECRET_KEY to the base58 secret key');
  process.exit(1);
}

async function main() {
  try {
    // Initialize wallet from secret key
    const secretKey = bs58.decode(AGENT_SECRET_KEY!);
    const wallet = Keypair.fromSecretKey(secretKey);

    console.log('🤖 x402 Nexus Example Agent');
    console.log('============================');
    console.log(`Wallet: ${wallet.publicKey.toBase58()}`);
    console.log(`Gateway: ${GATEWAY_URL}\n`);

    // Initialize client
    const client = new X402Client({
      gatewayUrl: GATEWAY_URL,
      wallet,
      rpcUrl: SOLANA_RPC_URL,
    });

    // Check health
    console.log('📡 Checking gateway health...');
    const healthResponse = await fetch(`${GATEWAY_URL}/health`);
    const health = await healthResponse.json() as { status: string; network: string };
    console.log(`✓ Gateway: ${health.status} (network: ${health.network})\n`);

    // List available models
    console.log('📚 Fetching available models...');
    const models = await client.listModels();
    console.log(`✓ Found ${models.length} models:\n`);

    models.forEach((model, idx) => {
      console.log(`${idx + 1}. ${model.name} (${model.id})`);
      console.log(`   Task: ${model.taskType}`);
      console.log(`   Price: ${model.pricePerCall.sol} SOL per call`);
      if (model.description) {
        console.log(`   ${model.description}`);
      }
      console.log('');
    });

    // Check SOL balance
    console.log('💰 Checking SOL balance...');
    const solBalance = await client.getSolBalance();
    console.log(`SOL Balance: ${solBalance.toFixed(4)} SOL\n`);

    if (solBalance < 0.01) {
      console.warn('⚠️  Warning: Low SOL balance. You need SOL to pay for inference.');
      if (health.network === 'devnet') {
        console.warn('   Get devnet SOL at: https://faucet.solana.com/\n');
      } else {
        console.warn('   Buy SOL from an exchange (Coinbase, Binance, etc.) and send to your wallet.\n');
      }
    }

    // Example 1: Sentiment Analysis
    console.log('🎯 Example 1: Sentiment Analysis');
    console.log('================================');
    const testTexts = [
      'Solana is the best blockchain for AI agents!',
      'This is terrible and I hate it.',
      'The weather is okay today.',
    ];

    for (const text of testTexts) {
      console.log(`\nAnalyzing: "${text}"`);
      const result = await client.analyzeSentiment(text);
      const sentimentOutput = asSentimentOutput(result.output);
      const sentiment = sentimentOutput[0];
      console.log(`→ ${sentiment.label} (confidence: ${(sentiment.score * 100).toFixed(1)}%)`);
      console.log(`  Cost: ${result.usage.costSol} SOL | Tokens: ${result.usage.tokensUsed} | Time: ${result.usage.durationMs}ms`);
    }

    // Example 2: Zero-Shot Classification
    console.log('\n\n🎯 Example 2: Zero-Shot Classification');
    console.log('=======================================');
    const classificationText = 'Breaking news: Major cryptocurrency exchange announces new AI trading features';
    const categories = ['technology', 'finance', 'sports', 'politics'];

    console.log(`\nClassifying: "${classificationText}"`);
    console.log(`Categories: ${categories.join(', ')}`);

    const classResult = await client.classify(classificationText, categories);
    const zeroShotOutput = asZeroShotOutput(classResult.output);
    console.log('\nResults:');
    zeroShotOutput.labels.forEach((label: string, idx: number) => {
      const score = zeroShotOutput.scores[idx];
      const bar = '█'.repeat(Math.floor(score * 20));
      console.log(`  ${label.padEnd(12)} ${bar} ${(score * 100).toFixed(1)}%`);
    });
    console.log(`\n  Cost: ${classResult.usage.costSol} SOL | Time: ${classResult.usage.durationMs}ms`);

    // Example 3: Text Summarization
    console.log('\n\n🎯 Example 3: Text Summarization');
    console.log('=================================');
    const longText = `
      Artificial intelligence agents are increasingly being integrated into blockchain networks,
      particularly on high-performance chains like Solana. These agents can perform complex tasks
      autonomously, from trading to social media engagement. However, most onchain agents are
      generalists and lack access to specialized AI models. The x402 protocol bridges this gap
      by providing a payment standard that allows agents to discover and pay for specialist
      AI capabilities from providers like HuggingFace. This creates a marketplace where agents
      can enhance their abilities on-demand, paying only for what they use.
    `.trim();

    console.log(`\nOriginal text (${longText.length} chars):`);
    console.log(longText);
    console.log('\nGenerating summary...');

    const summaryResult = await client.summarize(longText);
    const summaryOutput = asSummaryOutput(summaryResult.output);
    console.log(`\nSummary: ${summaryOutput[0].summary_text}`);
    console.log(`Cost: ${summaryResult.usage.costSol} SOL | Time: ${summaryResult.usage.durationMs}ms`);

    // Check final usage and payments
    console.log('\n\n📊 Final Statistics');
    console.log('===================');
    const stats = await client.getBalance();
    console.log(`Total Spent: ${stats.totalSpent.sol} SOL (${stats.totalRequests} requests)`);

    const usage = await client.getUsage(5);
    console.log(`\nRecent transactions (last ${usage.usage.length}):`);
    usage.usage.forEach((log: any, idx: number) => {
      console.log(`${idx + 1}. ${log.modelId} - ${log.status} - ${log.cost.sol} SOL`);
      if (log.payment?.signature) {
        console.log(`   TX: ${log.payment.signature}`);
        console.log(`   🔍 ${log.payment.x402scanUrl}`);
      }
    });

    console.log('\n✨ Demo complete!\n');
  } catch (error) {
    console.error('\n❌ Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

main();
