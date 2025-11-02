import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import bs58 from 'bs58';
import nacl from 'tweetnacl';

export interface X402ClientConfig {
  gatewayUrl: string;
  wallet: Keypair | { publicKey: PublicKey; secretKey: Uint8Array };
  rpcUrl?: string;
  operatorWallet?: string;
}

export interface Model {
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

export interface InferenceOptions {
  parameters?: Record<string, unknown>;
}

export interface X402AuthorizationPayload {
  amount: string;
  recipient: string;
  resourceId: string;
  resourceUrl: string;
  nonce: string;
  timestamp: number;
  expiry: number;
}

export interface FacilitatorNonceRecord extends X402AuthorizationPayload {
  clientPublicKey: string;
  usedAt: number | null;
  transactionSignature: string | null;
  createdAt: string;
}

export interface GatewayPaymentMeta {
  signature: string;
  verified: boolean;
  authorization?: X402AuthorizationPayload;
  facilitatorRecord?: FacilitatorNonceRecord;
  explorerUrl?: string;
  x402scanUrl?: string;
  refundNote?: string;
}

export interface InferenceResult {
  output: unknown;
  usage: {
    tokensUsed: number;
    costLamports: number;
    costSol: number;
    durationMs: number;
  };
  payment?: GatewayPaymentMeta;
}

export interface Balance {
  wallet: string;
  totalSpent: {
    lamports: number;
    sol: number;
  };
  totalRequests: number;
}

interface PaymentRequirements {
  scheme: string;
  network: string;
  amount: string;
  recipient: string;
  facilitatorUrl: string;
  resourceId: string;
  resourceUrl: string;
}

interface FieldDefinition {
  type?: string;
  required?: boolean | string[];
  description?: string;
  enum?: string[];
  properties?: Record<string, FieldDefinition>;
}

interface X402AcceptDescriptor {
  scheme?: string;
  network?: string;
  maxAmountRequired?: string;
  resource?: string;
  description?: string;
  mimeType?: string;
  payTo?: string;
  maxTimeoutSeconds?: number;
  asset?: string;
  outputSchema?: {
    input: {
      type: 'http';
      method: 'GET' | 'POST';
      bodyType?: string;
      queryParams?: Record<string, FieldDefinition>;
      bodyFields?: Record<string, FieldDefinition>;
      headerFields?: Record<string, FieldDefinition>;
    };
    output?: Record<string, unknown>;
  };
  extra?: Record<string, unknown>;
}

interface LegacyPaymentRequirements {
  scheme?: string;
  network?: string;
  amount?: string;
  recipient?: string;
  facilitatorUrl?: string;
  resourceId?: string;
  resourceUrl?: string;
}

interface X402ResponsePayload {
  x402Version?: number;
  error?: string;
  accepts?: X402AcceptDescriptor[];
  payer?: string;
  paymentRequirements?: LegacyPaymentRequirements;
}

interface PaymentRequestPayload {
  payload: X402AuthorizationPayload;
  signature: string;
  clientPublicKey: string;
  signedTransaction?: string;
}

interface FacilitatorVerifyResponse {
  isValid: boolean;
  error?: string;
}

interface FacilitatorSettleResponse {
  status: 'settled' | 'error';
  transactionSignature?: string;
  error?: string;
}

type WalletInput = Keypair | { publicKey: PublicKey; secretKey: Uint8Array };

export class X402Client {
  private gatewayUrl: string;
  private wallet: WalletInput;
  private connection: Connection;
  private operatorWallet: string | null = null;

  constructor(config: X402ClientConfig) {
    this.gatewayUrl = config.gatewayUrl.replace(/\/$/, '');
    this.wallet = config.wallet;
    const rpcUrl = config.rpcUrl || 'https://api.devnet.solana.com';
    this.connection = new Connection(rpcUrl, 'confirmed');

    if (config.operatorWallet) {
      this.operatorWallet = config.operatorWallet;
    }
  }

  private getWalletKeypair(): Keypair {
    return this.wallet instanceof Keypair
      ? this.wallet
      : Keypair.fromSecretKey(this.wallet.secretKey);
  }

  private async ensureOperatorWallet(): Promise<string> {
    if (this.operatorWallet) {
      return this.operatorWallet;
    }

    try {
      const response = await fetch(`${this.gatewayUrl}/health`);
      const health = await response.json() as { operatorWallet?: string };

      if (health.operatorWallet) {
        this.operatorWallet = health.operatorWallet;
        return health.operatorWallet;
      }
    } catch (error) {
      console.warn('Could not fetch operator wallet from gateway:', error);
    }

    throw new Error('Operator wallet not configured. Provide operatorWallet in config or ensure gateway health endpoint is reachable.');
  }

  private generateNonce(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
  }

  private createAuthorizationPayload(requirements: PaymentRequirements): X402AuthorizationPayload {
    const timestamp = Date.now();
    const expiry = timestamp + 15 * 60 * 1000;

    return {
      amount: requirements.amount,
      recipient: requirements.recipient,
      resourceId: requirements.resourceId,
      resourceUrl: requirements.resourceUrl,
      nonce: this.generateNonce(),
      timestamp,
      expiry,
    };
  }

  private createStructuredData(payload: X402AuthorizationPayload) {
    return {
      domain: {
        name: 'x402-solana-protocol',
        version: '1',
        chainId: 'devnet',
        verifyingContract: 'x402-sol',
      },
      types: {
        AuthorizationPayload: [
          { name: 'amount', type: 'string' },
          { name: 'recipient', type: 'string' },
          { name: 'resourceId', type: 'string' },
          { name: 'resourceUrl', type: 'string' },
          { name: 'nonce', type: 'string' },
          { name: 'timestamp', type: 'uint64' },
          { name: 'expiry', type: 'uint64' },
        ],
      },
      primaryType: 'AuthorizationPayload',
      message: {
        amount: payload.amount,
        recipient: payload.recipient,
        resourceId: payload.resourceId,
        resourceUrl: payload.resourceUrl,
        nonce: payload.nonce,
        timestamp: payload.timestamp,
        expiry: payload.expiry,
      },
    };
  }

  private signAuthorizationPayload(payload: X402AuthorizationPayload, walletKeypair: Keypair): string {
    const structuredData = this.createStructuredData(payload);
    const messageBytes = new TextEncoder().encode(JSON.stringify(structuredData));
    const signature = nacl.sign.detached(messageBytes, walletKeypair.secretKey);
    return bs58.encode(signature);
  }

  private async createSignedTransaction(amountLamports: number, recipient: string, walletKeypair: Keypair, facilitatorPublicKey?: string): Promise<string> {
    const recipientKey = new PublicKey(recipient);
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: walletKeypair.publicKey,
        toPubkey: recipientKey,
        lamports: amountLamports,
      })
    );

    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;

    // For sponsored transactions, the facilitator (operator) is the fee payer
    // This allows the facilitator to pay gas fees while client pays for the service
    transaction.feePayer = facilitatorPublicKey
      ? new PublicKey(facilitatorPublicKey)
      : recipientKey; // Default to recipient (operator wallet) as facilitator

    transaction.sign(walletKeypair);

    return transaction.serialize({ requireAllSignatures: false }).toString('base64');
  }

  private serializePaymentRequest(request: PaymentRequestPayload): string {
    return JSON.stringify(request);
  }

  private async settlePayment(
    requirements: PaymentRequirements,
    authorization: X402AuthorizationPayload,
    authorizationSignature: string,
    signedTransaction: string,
    clientPublicKey: string
  ): Promise<string> {
    const paymentRequest: PaymentRequestPayload = {
      payload: authorization,
      signature: authorizationSignature,
      clientPublicKey,
      signedTransaction,
    };

    const serializedRequest = this.serializePaymentRequest(paymentRequest);
    const facilitatorBase = requirements.facilitatorUrl.replace(/\/$/, '');

    const verifyResponse = await fetch(`${facilitatorBase}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentRequest: serializedRequest }),
    });
    const verifyJson = await verifyResponse.json().catch(() => null) as FacilitatorVerifyResponse | null;

    if (!verifyJson || !verifyJson.isValid) {
      throw new Error(`Facilitator verification failed${verifyJson?.error ? `: ${verifyJson.error}` : ''}`);
    }

    const settleResponse = await fetch(`${facilitatorBase}/settle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentRequest: serializedRequest }),
    });
    const settleJson = await settleResponse.json().catch(() => null) as FacilitatorSettleResponse | null;

    if (!settleJson || settleJson.status !== 'settled' || !settleJson.transactionSignature) {
      throw new Error(`Facilitator settlement failed${settleJson?.error ? `: ${settleJson.error}` : ''}`);
    }

    return settleJson.transactionSignature;
  }

  private parsePaymentRequirements(payload: unknown): PaymentRequirements {
    const response = payload as X402ResponsePayload | null;
    const acceptRequirements = this.parseFromAccept(response);

    if (acceptRequirements) {
      return acceptRequirements;
    }

    const legacy = this.normalizeLegacyPaymentRequirements(
      (payload as { paymentRequirements?: unknown })?.paymentRequirements as Record<string, unknown> | undefined,
    );

    if (legacy) {
      return legacy;
    }

    throw new Error('Gateway response is missing payment requirements.');
  }

  private parseFromAccept(response: X402ResponsePayload | null | undefined): PaymentRequirements | null {
    if (!response) {
      return null;
    }

    const legacy = this.normalizeLegacyPaymentRequirements(
      response.paymentRequirements as Record<string, unknown> | undefined,
    );

    if (!response.accepts || response.accepts.length === 0) {
      return legacy;
    }

    const accept = response.accepts[0];
    const extra = (accept.extra ?? {}) as Record<string, unknown>;

    const amount = accept.maxAmountRequired ?? legacy?.amount;
    const recipient = accept.payTo ?? response.payer ?? legacy?.recipient;
    const facilitatorUrl = (extra.facilitatorUrl ?? legacy?.facilitatorUrl) as string | undefined;
    const resourceId = (extra.resourceId ?? accept.resource ?? legacy?.resourceId) as string | undefined;
    const resourceUrl = (extra.resourceUrl ?? legacy?.resourceUrl) as string | undefined;
    const scheme = accept.scheme ?? legacy?.scheme ?? 'exact';
    const network = accept.network ?? legacy?.network ?? 'solana';

    if (!amount || !recipient || !facilitatorUrl || !resourceId || !resourceUrl) {
      return legacy;
    }

    return {
      scheme: String(scheme),
      network: String(network),
      amount: String(amount),
      recipient: String(recipient),
      facilitatorUrl: String(facilitatorUrl),
      resourceId: String(resourceId),
      resourceUrl: String(resourceUrl),
    };
  }

  private normalizeLegacyPaymentRequirements(
    raw: Record<string, unknown> | LegacyPaymentRequirements | undefined,
  ): PaymentRequirements | null {
    if (!raw) {
      return null;
    }

    const data = raw as Record<string, unknown>;

    const amount = data.amount;
    const recipient = data.recipient;
    const facilitatorUrl = data.facilitatorUrl;
    const resourceId = data.resourceId;
    const resourceUrl = data.resourceUrl;
    const scheme = data.scheme ?? 'exact';
    const network = data.network ?? 'solana';

    if (!amount || !recipient || !facilitatorUrl || !resourceId || !resourceUrl) {
      return null;
    }

    return {
      scheme: String(scheme),
      network: String(network),
      amount: String(amount),
      recipient: String(recipient),
      facilitatorUrl: String(facilitatorUrl),
      resourceId: String(resourceId),
      resourceUrl: String(resourceUrl),
    };
  }

  private generateAuthHeaders(): Record<string, string> {
    const timestamp = Math.floor(Date.now() / 1000);
    const nonce = Math.random().toString(36).substring(2, 15);
    const message = `x402-auth:${timestamp}:${nonce}`;
    const walletKeypair = this.getWalletKeypair();
    const signature = nacl.sign.detached(new TextEncoder().encode(message), walletKeypair.secretKey);

    return {
      'x-agent-wallet': walletKeypair.publicKey.toBase58(),
      'x-payment-signature': bs58.encode(signature),
      'x-timestamp': timestamp.toString(),
      'x-nonce': nonce,
    };
  }

  private async fetchWithAuth(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...this.generateAuthHeaders(),
      ...(options.headers as Record<string, string> | undefined),
    };

    return fetch(`${this.gatewayUrl}${endpoint}`, {
      ...options,
      headers,
    });
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const response = await this.fetchWithAuth(endpoint, options);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({})) as { error?: string; details?: string };
      throw new Error(
        `Gateway error (${response.status}): ${errorData.error || response.statusText}${errorData.details ? ` - ${errorData.details}` : ''}`
      );
    }

    return response.json() as Promise<T>;
  }

  async listModels(): Promise<Model[]> {
    const response = await fetch(`${this.gatewayUrl}/v1/models`);
    if (!response.ok) {
      throw new Error(`Failed to fetch models: ${response.statusText}`);
    }
    const data = await response.json() as { models: Model[] };
    return data.models;
  }

  async getModel(modelId: string): Promise<Model> {
    const response = await fetch(`${this.gatewayUrl}/v1/models/${modelId}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch model: ${response.statusText}`);
    }
    return response.json() as Promise<Model>;
  }

  async infer(
    modelId: string,
    inputs: unknown,
    options?: InferenceOptions
  ): Promise<InferenceResult> {
    const model = await this.getModel(modelId);
    const costLamports = model.pricePerCall.lamports;
    const requestBody = JSON.stringify({
      modelId,
      inputs,
      parameters: options?.parameters,
    });

    console.log(`\n[x402] Running inference on model: ${model.name}`);
    console.log(`[x402] Cost: ${costLamports} lamports (${costLamports / LAMPORTS_PER_SOL} SOL)`);

    const initialResponse = await this.fetchWithAuth('/v1/inference', {
      method: 'POST',
      body: requestBody,
    });

    if (initialResponse.ok) {
      console.log('[x402] Inference completed without additional payment (cached or prepaid).');
      return initialResponse.json() as Promise<InferenceResult>;
    }

    if (initialResponse.status !== 402) {
      const errorData = await initialResponse.json().catch(() => ({})) as { error?: string; details?: string };
      throw new Error(
        `Gateway error (${initialResponse.status}): ${errorData.error || initialResponse.statusText}${errorData.details ? ` - ${errorData.details}` : ''}`
      );
    }

    const paymentPayload = await initialResponse.json().catch(() => null);
    if (!paymentPayload) {
      throw new Error('Failed to parse payment requirements from gateway.');
    }

    const requirements = this.parsePaymentRequirements(paymentPayload);
    const amountLamports = parseInt(requirements.amount, 10);

    if (Number.isNaN(amountLamports)) {
      throw new Error(`Invalid payment amount returned by gateway: ${requirements.amount}`);
    }

    const walletKeypair = this.getWalletKeypair();
    console.log(`[x402] Facilitator requires payment of ${amountLamports} lamports to ${requirements.recipient}`);

    const authorization = this.createAuthorizationPayload(requirements);
    const authorizationSignature = this.signAuthorizationPayload(authorization, walletKeypair);

    // In x402 protocol, the operator wallet (recipient) acts as both merchant and facilitator fee payer
    const facilitatorPublicKey = requirements.recipient;
    const signedTransaction = await this.createSignedTransaction(
      amountLamports,
      requirements.recipient,
      walletKeypair,
      facilitatorPublicKey
    );

    console.log('[x402] Settling payment via facilitator...');
    const settlementSignature = await this.settlePayment(
      requirements,
      authorization,
      authorizationSignature,
      signedTransaction,
      walletKeypair.publicKey.toBase58()
    );

    console.log(`[x402] Payment settled! Signature: ${settlementSignature}`);
    console.log(`[x402] View on x402scan: https://www.x402scan.com/tx/${settlementSignature}`);

    const paymentHeader = JSON.stringify({
      signature: settlementSignature,
      authorization,
      clientPublicKey: walletKeypair.publicKey.toBase58(),
    });

    console.log('[x402] Retrying inference with payment proof...');
    const result = await this.request<InferenceResult>('/v1/inference', {
      method: 'POST',
      headers: {
        'X-Payment': paymentHeader,
      },
      body: requestBody,
    });

    console.log('[x402] Inference complete!');
    return result;
  }

  async getBalance(): Promise<Balance> {
    return this.request<Balance>('/v1/balance', {
      method: 'GET',
    });
  }

  async getUsage(limit = 10, offset = 0) {
    return this.request<{ usage: unknown[] }>(
      `/v1/balance/usage?limit=${limit}&offset=${offset}`,
      {
        method: 'GET',
      }
    );
  }

  async getSolBalance(): Promise<number> {
    const walletKeypair = this.getWalletKeypair();
    const lamports = await this.connection.getBalance(walletKeypair.publicKey);
    return lamports / LAMPORTS_PER_SOL;
  }

  async analyzeSentiment(text: string) {
    return this.infer('sentiment-analysis', text);
  }

  async generateText(prompt: string, parameters?: Record<string, unknown>) {
    return this.infer('text-generation', prompt, { parameters });
  }

  async summarize(text: string, parameters?: Record<string, unknown>) {
    return this.infer('summarization', text, { parameters });
  }

  async classify(text: string, candidateLabels: string[]) {
    return this.infer('zero-shot-classification', {
      text,
      candidate_labels: candidateLabels,
    });
  }
}

export type ClientConfig = X402ClientConfig;
