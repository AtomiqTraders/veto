import { NextRequest, NextResponse } from "next/server";

interface RpcResponse<T> {
  result?: T;
  error?: { message?: string; code?: number };
}

export interface ClusterWallet {
  owner: string;
  pct: number;
}

export interface FundingCluster {
  funder: string;
  isDev: boolean;
  wallets: ClusterWallet[];
  combinedPct: number;
}

export interface ClusterAuditResult {
  mint: string;
  network: "mainnet" | "devnet";
  devWallet: string | null;
  devHoldingPct: number | null;
  top10Pct: number;
  checkedHolders: number;
  clusters: FundingCluster[];
  riskLevel: "CLEAN" | "WATCH" | "BUNDLED";
  summary: string;
}

function getRpcUrls(network: "mainnet" | "devnet"): string[] {
  const candidates =
    network === "devnet"
      ? [
          process.env.SOLANA_DEVNET_RPC_URL,
          process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL,
          "https://api.devnet.solana.com",
        ]
      : [
          process.env.HELIUS_RPC_URL,
          process.env.SOLANA_RPC_URL,
          process.env.NEXT_PUBLIC_SOLANA_RPC_URL,
          "https://rpc.magicblock.app/mainnet",
          "https://solana-rpc.publicnode.com",
          "https://api.mainnet-beta.solana.com",
        ];

  return [...new Set(candidates.filter((u): u is string => Boolean(u && u.trim())))];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function rpcCall<T>(
  urls: string[],
  method: string,
  params: unknown[],
  timeoutMs = 9000
): Promise<T | null> {
  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    const maxAttempts = i === 0 ? 2 : 1; // retry primary RPC once on 429 burst
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
          signal: controller.signal,
          cache: "no-store",
        });

        if (res.status === 429 && attempt + 1 < maxAttempts) {
          await sleep(850 + Math.floor(Math.random() * 250));
          continue;
        }
        if (!res.ok) break;

        const json = (await res.json()) as RpcResponse<T>;
        if (json.error || json.result === undefined) break;
        return json.result;
      } catch {
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  return null;
}

async function fetchCgTopHolders(mint: string): Promise<ClusterWallet[]> {
  const apiKey = process.env.COINGECKO_API_KEY?.trim() || "";
  const path = `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/top_holders?holders=20`;
  const targets: Array<{ url: string; headers: Record<string, string> }> = apiKey
    ? [
        {
          url: `https://pro-api.coingecko.com/api/v3${path}`,
          headers: { "x-cg-pro-api-key": apiKey, Accept: "application/json" },
        },
        {
          url: `https://api.coingecko.com/api/v3${path}`,
          headers: { "x-cg-demo-api-key": apiKey, Accept: "application/json" },
        },
      ]
    : [{ url: `https://api.coingecko.com/api/v3${path}`, headers: { Accept: "application/json" } }];

  for (const t of targets) {
    try {
      const res = await fetch(t.url, { headers: t.headers, cache: "no-store" });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        data?: {
          attributes?: {
            holders?: Array<{ address?: string; percentage?: string | number }>;
          };
        };
      };
      const raw = json?.data?.attributes?.holders;
      if (!Array.isArray(raw) || raw.length === 0) continue;
      return raw
        .slice(0, 10)
        .filter((h) => typeof h.address === "string" && h.address.length > 0)
        .map((h) => ({
          owner: String(h.address),
          pct: Number((Number(h.percentage) || 0).toFixed(2)),
        }))
        .sort((a, b) => b.pct - a.pct);
    } catch {
      continue;
    }
  }
  return [];
}

async function getFirstFunder(
  urls: string[],
  wallet: string
): Promise<string | null> {
  const sigs = await rpcCall<Array<{ signature: string }>>(
    urls,
    "getSignaturesForAddress",
    [wallet, { limit: 25 }],
    5000
  );
  if (!sigs || sigs.length === 0) return null;

  const oldestSig = sigs[sigs.length - 1]?.signature;
  if (!oldestSig) return null;

  const tx = await rpcCall<{
    transaction?: {
      message?: {
        accountKeys?: Array<string | { pubkey: string; signer?: boolean }>;
      };
    };
  }>(
    urls,
    "getTransaction",
    [oldestSig, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0 }],
    5000
  );

  const keys = tx?.transaction?.message?.accountKeys;
  if (!keys || keys.length === 0) return null;

  const firstKey = keys[0];
  const feePayer = typeof firstKey === "string" ? firstKey : firstKey?.pubkey;
  if (!feePayer || feePayer === wallet) return null;
  return feePayer;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ mint: string }> }
) {
  const { mint } = await context.params;
  const networkParam = req.nextUrl.searchParams.get("network");
  const network: "mainnet" | "devnet" =
    networkParam === "devnet" ? "devnet" : "mainnet";

  if (!mint || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) {
    return NextResponse.json({ error: "Invalid mint address" }, { status: 400 });
  }

  const rpcUrls = getRpcUrls(network);

  // 1. Fetch total supply & top 20 token accounts in parallel
  const [supplyRes, largestRes] = await Promise.all([
    rpcCall<{ value?: { uiAmount?: number | null; amount?: string; decimals?: number } }>(
      rpcUrls,
      "getTokenSupply",
      [mint]
    ),
    rpcCall<{
      value?: Array<{
        address: string;
        uiAmount: number | null;
        amount: string;
      }>;
    }>(rpcUrls, "getTokenLargestAccounts", [mint], 10000),
  ]);

  const totalSupply =
    supplyRes?.value?.uiAmount ??
    (supplyRes?.value?.amount && supplyRes?.value?.decimals !== undefined
      ? Number(supplyRes.value.amount) / 10 ** supplyRes.value.decimals
      : 0);

  const largestAccounts = largestRes?.value ?? [];
  let holders: ClusterWallet[] = [];

  if (totalSupply > 0 && largestAccounts.length > 0) {
    // 2. Resolve owners for top 10 token accounts in ONE batched getMultipleAccounts call
    const top10Accounts = largestAccounts.slice(0, 10);
    const accountInfos = await rpcCall<{
      value?: Array<{
        data?: {
          parsed?: {
            info?: {
              owner?: string;
              tokenAmount?: { uiAmount?: number | null };
            };
          };
        };
      } | null>;
    }>(rpcUrls, "getMultipleAccounts", [
      top10Accounts.map((a) => a.address),
      { encoding: "jsonParsed" },
    ]);

    const ownerMap = new Map<string, number>();
    const infos = accountInfos?.value ?? [];

    top10Accounts.forEach((acc, idx) => {
      const owner = infos[idx]?.data?.parsed?.info?.owner || acc.address;
      const amt =
        acc.uiAmount ??
        infos[idx]?.data?.parsed?.info?.tokenAmount?.uiAmount ??
        0;
      const pct = totalSupply > 0 ? (amt / totalSupply) * 100 : 0;
      ownerMap.set(owner, (ownerMap.get(owner) ?? 0) + pct);
    });

    holders = [...ownerMap.entries()]
      .map(([owner, pct]) => ({ owner, pct: Number(pct.toFixed(2)) }))
      .sort((a, b) => b.pct - a.pct);
  } else if (network === "mainnet") {
    // Fallback to CoinGecko Analyst /top_holders if RPC is throttled on large mints
    holders = await fetchCgTopHolders(mint);
  }

  if (holders.length === 0) {
    const fallback: ClusterAuditResult = {
      mint,
      network,
      devWallet: null,
      devHoldingPct: null,
      top10Pct: 0,
      checkedHolders: 0,
      clusters: [],
      riskLevel: "WATCH",
      summary: "Could not read holder accounts from RPC right now. Try re-scanning.",
    };
    return NextResponse.json(fallback, { status: 200 });
  }

  const top10Pct = Number(
    holders.reduce((sum, h) => sum + h.pct, 0).toFixed(2)
  );

  // 3. Identify deployer (fee payer on mint tx)
  const devWallet = await getFirstFunder(rpcUrls, mint);
  const devMatch = devWallet
    ? holders.find((h) => h.owner === devWallet)
    : undefined;
  const devHoldingPct = devWallet ? (devMatch ? devMatch.pct : 0) : null;

  // 4. Trace funding source for top 6 holders in pairs of 2 to avoid bursting free-tier RPS
  const sample = holders.slice(0, 6);
  const funders: Array<{ wallet: ClusterWallet; funder: string | null }> = [];
  for (let i = 0; i < sample.length; i += 2) {
    const batch = sample.slice(i, i + 2);
    const res = await Promise.all(
      batch.map(async (h) => ({
        wallet: h,
        funder: await getFirstFunder(rpcUrls, h.owner),
      }))
    );
    funders.push(...res);
  }

  const funderGroups = new Map<string, ClusterWallet[]>();
  for (const { wallet, funder } of funders) {
    if (!funder) continue;
    const list = funderGroups.get(funder) ?? [];
    list.push(wallet);
    funderGroups.set(funder, list);
  }

  const clusters: FundingCluster[] = [];
  for (const [funder, wallets] of funderGroups.entries()) {
    if (wallets.length >= 2 || (devWallet && funder === devWallet)) {
      const combinedPct = Number(
        wallets.reduce((sum, w) => sum + w.pct, 0).toFixed(2)
      );
      clusters.push({
        funder,
        isDev: Boolean(devWallet && funder === devWallet),
        wallets,
        combinedPct,
      });
    }
  }

  clusters.sort((a, b) => b.combinedPct - a.combinedPct);

  const maxClusterPct = clusters[0]?.combinedPct ?? 0;
  let riskLevel: "CLEAN" | "WATCH" | "BUNDLED" = "CLEAN";
  let summary =
    "No shared funding clusters detected among the top holder wallets.";

  if (
    maxClusterPct >= 15 ||
    (devHoldingPct !== null && devHoldingPct >= 15) ||
    clusters.some((c) => c.isDev && c.combinedPct >= 10)
  ) {
    riskLevel = "BUNDLED";
    summary = `Detected ${clusters.length} linked funding cluster${clusters.length === 1 ? "" : "s"} controlling up to ${maxClusterPct}% of supply.`;
  } else if (
    clusters.length > 0 ||
    (devHoldingPct !== null && devHoldingPct >= 5) ||
    top10Pct >= 50
  ) {
    riskLevel = "WATCH";
    summary =
      clusters.length > 0
        ? `Found ${clusters.length} shared funding source${clusters.length === 1 ? "" : "s"} among top holders (${maxClusterPct}% combined).`
        : `Top 10 wallets hold ${top10Pct}% of supply—monitor concentration.`;
  }

  const result: ClusterAuditResult = {
    mint,
    network,
    devWallet,
    devHoldingPct,
    top10Pct,
    checkedHolders: holders.length,
    clusters,
    riskLevel,
    summary,
  };

  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
  });
}
