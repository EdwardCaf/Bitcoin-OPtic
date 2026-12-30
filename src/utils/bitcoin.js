// Bitcoin-specific utility functions and constants

// Block reward schedule
export const HALVING_INTERVAL = 210000;
export const INITIAL_REWARD = 50;
export const MAX_SUPPLY = 21000000;

// Calculate block reward (in BTC) for a given block height using Bitcoin's integer satoshi bit-shift
export function getBlockReward(blockHeight) {
  const halvings = Math.floor(Math.max(0, blockHeight) / HALVING_INTERVAL);
  if (halvings >= 33) return 0; // Bitcoin's subsidy reaches 0 satoshis at halving 33 (block 6,930,000)
  const subsidySats = Number(5000000000n >> BigInt(halvings));
  return subsidySats / 1e8;
}

// Calculate total supply (in BTC) at a given block height
export function getTotalSupply(blockHeight) {
  let supplySats = 0n;
  let remaining = Math.max(0, Math.floor(blockHeight));
  let halving = 0;

  while (remaining > 0 && halving < 33) {
    const subsidySats = 5000000000n >> BigInt(halving);
    if (subsidySats === 0n) break;
    const blocksAtThisReward = Math.min(remaining, HALVING_INTERVAL);
    supplySats += BigInt(blocksAtThisReward) * subsidySats;
    remaining -= blocksAtThisReward;
    halving++;
  }

  return Math.min(Number(supplySats) / 1e8, MAX_SUPPLY);
}

// Get halving events up to a block height
export function getHalvingEvents(maxBlockHeight = 2100000) {
  const events = [];
  let blockHeight = 0;

  // Actual halving years (approximately every 4 years)
  // Genesis: 2009, then halvings in 2012, 2016, 2020, 2024, 2028, ...
  const halvingYears = [
    2009, 2012, 2016, 2020, 2024, 2028, 2032, 2036, 2040, 2044, 2048, 2052,
    2056, 2060, 2064, 2068, 2072, 2076, 2080, 2084, 2088, 2092, 2096, 2100,
    2104, 2108, 2112, 2116, 2120, 2124, 2128, 2132, 2136, 2140,
  ];
  let halvingIndex = 0;

  while (blockHeight <= maxBlockHeight && halvingIndex < 33) {
    const reward = getBlockReward(blockHeight);
    if (reward <= 0) break;
    events.push({
      blockHeight,
      reward,
      year: halvingYears[halvingIndex] || 2009 + halvingIndex * 4,
      supply: getTotalSupply(blockHeight),
    });
    blockHeight += HALVING_INTERVAL;
    halvingIndex++;
  }

  return events;
}

// Current block height (approximate, for demo purposes)
export const CURRENT_BLOCK_HEIGHT = 930000;

// Generate a fake Bitcoin address
export function generateAddress(type = "p2pkh") {
  const base58Chars = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const bech32Chars = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
  let address = "";
  let chars = base58Chars;

  switch (type) {
    case "p2pkh":
      address = "1";
      break;
    case "p2sh":
      address = "3";
      break;
    case "bech32":
      address = "bc1q";
      chars = bech32Chars;
      break;
    case "bech32m":
      address = "bc1p";
      chars = bech32Chars;
      break;
    default:
      address = "1";
  }

  const length = type === "bech32" ? 42 : type === "bech32m" ? 62 : 34;
  while (address.length < length) {
    address += chars[Math.floor(Math.random() * chars.length)];
  }

  return address;
}

// Generate a fake transaction ID
export function generateTxId() {
  const chars = "0123456789abcdef";
  let txid = "";
  for (let i = 0; i < 64; i++) {
    txid += chars[Math.floor(Math.random() * chars.length)];
  }
  return txid;
}

// Format BTC amount
export function formatBTC(satoshis, showUnit = true) {
  const btc = satoshis / 100000000;
  const formatted = btc.toFixed(8).replace(/\.?0+$/, "");
  return showUnit ? `${formatted} BTC` : formatted;
}

// Parse BTC to satoshis
export function parseBTC(btcString) {
  return Math.round(parseFloat(btcString) * 100000000);
}

// Format satoshis
export function formatSats(satoshis, showUnit = true) {
  const formatted = satoshis.toLocaleString();
  return showUnit ? `${formatted} sats` : formatted;
}

// Transaction fee rates (sats/vB)
export const FEE_RATES = {
  slow: { rate: 1, label: "Slow", time: "~1 hour" },
  medium: { rate: 10, label: "Medium", time: "~30 min" },
  fast: { rate: 25, label: "Fast", time: "~10 min" },
  urgent: { rate: 50, label: "Urgent", time: "Next block" },
};

// Estimate transaction size (simplified)
export function estimateTxSize(inputCount, outputCount) {
  // P2PKH: ~148 bytes per input, ~34 bytes per output, 10 bytes overhead
  return 10 + inputCount * 148 + outputCount * 34;
}

// Calculate fee for transaction
export function calculateFee(inputCount, outputCount, feeRate) {
  const size = estimateTxSize(inputCount, outputCount);
  return size * feeRate;
}

// Sample UTXOs for demo
export function generateSampleUTXOs() {
  return [
    {
      id: "utxo-1",
      txid: generateTxId(),
      vout: 0,
      amount: 50000000, // 0.5 BTC in sats
      address: generateAddress(),
      confirmations: 6,
      label: "Payment from Alice",
    },
    {
      id: "utxo-2",
      txid: generateTxId(),
      vout: 1,
      amount: 30000000, // 0.3 BTC
      address: generateAddress(),
      confirmations: 100,
      label: "Mining reward",
    },
    {
      id: "utxo-3",
      txid: generateTxId(),
      vout: 0,
      amount: 15000000, // 0.15 BTC
      address: generateAddress(),
      confirmations: 25,
      label: "Change from tx",
    },
    {
      id: "utxo-4",
      txid: generateTxId(),
      vout: 2,
      amount: 5000000, // 0.05 BTC
      address: generateAddress(),
      confirmations: 3,
      label: "Payment from Bob",
    },
  ];
}

// Sample recipients for demo
export const SAMPLE_RECIPIENTS = [
  { id: "alice", name: "Alice", address: generateAddress("bech32") },
  { id: "bob", name: "Bob", address: generateAddress("p2pkh") },
  { id: "charlie", name: "Charlie", address: generateAddress("p2sh") },
  { id: "custom", name: "Custom Address", address: "" },
];

// ============================================
// UTXO Management Utilities
// ============================================

// Dust threshold calculation
// A UTXO is considered "dust" if the cost to spend it exceeds its value
export const DUST_RELAY_FEE = 3; // sat/vB - minimum relay fee
export const INPUT_SIZE_VBYTES = 68; // Average input size for P2WPKH
export const OUTPUT_SIZE_VBYTES = 31; // Average output size for P2WPKH
export const TX_OVERHEAD_VBYTES = 10.5; // SegWit transaction overhead

export function calculateDustThreshold(feeRate) {
  // Economic dust threshold = cost to spend the input at current fee rate
  return INPUT_SIZE_VBYTES * feeRate;
}

// Classify UTXO health based on fee rate
export function classifyUTXO(utxoAmount, feeRate) {
  const dustThreshold = calculateDustThreshold(feeRate);
  const spendCost = calculateDustThreshold(feeRate);
  const costRatio = spendCost / utxoAmount;

  if (utxoAmount <= dustThreshold) {
    return {
      status: "dust",
      label: "Dust",
      color: "var(--error)",
      description: "Costs more to spend than it's worth",
    };
  } else if (costRatio > 0.1) {
    return {
      status: "warning",
      label: "Inefficient",
      color: "var(--warning)",
      description: "High fee ratio when spending",
    };
  } else {
    return {
      status: "healthy",
      label: "Healthy",
      color: "var(--success)",
      description: "Efficient to spend",
    };
  }
}

// Calculate consolidation cost and savings
export function calculateConsolidation(utxos, feeRate, futureFeeRate = feeRate * 4) {
  const inputCount = utxos.length;
  const outputCount = 1; // Consolidating to single UTXO

  // Transaction size for consolidation (P2WPKH)
  const txSize = Math.ceil(
    TX_OVERHEAD_VBYTES + inputCount * INPUT_SIZE_VBYTES + OUTPUT_SIZE_VBYTES * outputCount
  );
  const consolidationFee = txSize * feeRate;

  const totalValue = utxos.reduce((sum, u) => sum + u.amount, 0);
  const consolidatedValue = Math.max(0, totalValue - consolidationFee);

  // Calculate future savings when spending in a higher-fee environment (1 input vs many)
  const futureSpendCostBefore = inputCount * INPUT_SIZE_VBYTES * futureFeeRate;
  const futureSpendCostAfter = 1 * INPUT_SIZE_VBYTES * futureFeeRate;
  const futureSavings = futureSpendCostBefore - futureSpendCostAfter;

  return {
    inputCount,
    txSize,
    consolidationFee,
    totalValue,
    consolidatedValue,
    futureFeeRate,
    futureSpendCostBefore,
    futureSpendCostAfter,
    futureSavings,
    netBenefit: futureSavings - consolidationFee,
    worthIt: futureSavings > consolidationFee,
  };
}

// Coin selection algorithms
export const COIN_SELECTION_STRATEGIES = {
  largestFirst: {
    id: "largestFirst",
    name: "Largest First",
    description:
      "Uses biggest UTXOs first. Minimizes input count but may leave dust.",
    privacy: "low",
    efficiency: "high",
    select: (utxos, targetAmount, feeRate) => {
      const sorted = [...utxos].sort((a, b) => b.amount - a.amount);
      return selectGreedy(sorted, targetAmount, feeRate);
    },
  },
  smallestFirst: {
    id: "smallestFirst",
    name: "Smallest First",
    description:
      "Uses smallest UTXOs first. Cleans up small coins but higher fees.",
    privacy: "low",
    efficiency: "low",
    select: (utxos, targetAmount, feeRate) => {
      const sorted = [...utxos].sort((a, b) => a.amount - b.amount);
      return selectGreedy(sorted, targetAmount, feeRate);
    },
  },
  exactMatch: {
    id: "exactMatch",
    name: "Exact Match",
    description:
      "Tries to find UTXOs that exactly match the target. Minimizes change output.",
    privacy: "high",
    efficiency: "high",
    select: (utxos, targetAmount, feeRate) => {
      return selectExactMatch(utxos, targetAmount, feeRate);
    },
  },
  random: {
    id: "random",
    name: "Random Selection",
    description:
      "Randomly selects UTXOs. Better privacy but unpredictable fees.",
    privacy: "medium",
    efficiency: "medium",
    select: (utxos, targetAmount, feeRate) => {
      const shuffled = [...utxos].sort(() => Math.random() - 0.5);
      return selectGreedy(shuffled, targetAmount, feeRate);
    },
  },
};

// Helper: compute P2WPKH tx vSize, fee, and change for a given selection
function finalizeSelection(selected, targetAmount, feeRate) {
  const inputCount = selected.length;
  const total = selected.reduce((sum, u) => sum + u.amount, 0);
  const dustLimit = calculateDustThreshold(feeRate);

  // Check if there is enough left over to justify a change output
  const sizeTwoOutputs = Math.ceil(
    TX_OVERHEAD_VBYTES + inputCount * INPUT_SIZE_VBYTES + OUTPUT_SIZE_VBYTES * 2
  );
  const feeTwoOutputs = sizeTwoOutputs * feeRate;
  const potentialChange = total - targetAmount - feeTwoOutputs;

  if (potentialChange > dustLimit) {
    return {
      selected,
      total,
      fee: feeTwoOutputs,
      change: potentialChange,
      txSize: sizeTwoOutputs,
      sufficient: true,
    };
  }

  // Single output (no change — any leftover below dust goes to miner fee)
  const sizeOneOutput = Math.ceil(
    TX_OVERHEAD_VBYTES + inputCount * INPUT_SIZE_VBYTES + OUTPUT_SIZE_VBYTES
  );
  const minFeeOneOutput = sizeOneOutput * feeRate;
  const sufficient = total >= targetAmount + minFeeOneOutput;
  const fee = sufficient ? total - targetAmount : minFeeOneOutput;

  return {
    selected,
    total,
    fee,
    change: 0,
    txSize: sizeOneOutput,
    sufficient,
  };
}

// Helper: Greedy coin selection
function selectGreedy(sortedUtxos, targetAmount, feeRate) {
  const selected = [];
  let total = 0;

  for (const utxo of sortedUtxos) {
    selected.push(utxo);
    total += utxo.amount;
    const minSize = Math.ceil(
      TX_OVERHEAD_VBYTES + selected.length * INPUT_SIZE_VBYTES + OUTPUT_SIZE_VBYTES
    );
    if (total >= targetAmount + minSize * feeRate) break;
  }

  return finalizeSelection(selected, targetAmount, feeRate);
}

// Helper: Try to find exact/near-exact match (simplified branch and bound over subsets)
function selectExactMatch(utxos, targetAmount, feeRate) {
  const dustLimit = calculateDustThreshold(feeRate);
  let bestChangeless = null;
  let bestSingleOrSmallChange = null;

  // Search subsets (UTXO list is small in demo, <= 12)
  const limit = Math.min(utxos.length, 12);
  const pool = utxos.slice(0, limit);
  const totalMasks = 1 << limit;

  for (let mask = 1; mask < totalMasks; mask++) {
    const subset = [];
    for (let i = 0; i < limit; i++) {
      if (mask & (1 << i)) subset.push(pool[i]);
    }
    const result = finalizeSelection(subset, targetAmount, feeRate);
    if (!result.sufficient) continue;

    // Prefer a true changeless match (excess within dust limit)
    if (result.change === 0) {
      const waste = result.fee;
      if (
        !bestChangeless ||
        waste < bestChangeless.fee ||
        (waste === bestChangeless.fee && subset.length < bestChangeless.selected.length)
      ) {
        bestChangeless = result;
      }
    } else if (
      !bestSingleOrSmallChange ||
      result.change < bestSingleOrSmallChange.change ||
      (result.change === bestSingleOrSmallChange.change && result.fee < bestSingleOrSmallChange.fee)
    ) {
      bestSingleOrSmallChange = result;
    }
  }

  if (bestChangeless && bestChangeless.fee <= bestChangeless.txSize * feeRate + dustLimit) {
    return bestChangeless;
  }

  if (bestSingleOrSmallChange) {
    return bestSingleOrSmallChange;
  }

  // Fallback to greedy largest-first
  return selectGreedy(
    [...utxos].sort((a, b) => b.amount - a.amount),
    targetAmount,
    feeRate,
  );
}

// Generate varied UTXOs for UTXO management demos
export function generateManagementUTXOs() {
  return [
    {
      id: "utxo-large-1",
      txid: generateTxId(),
      vout: 0,
      amount: 25000000, // 0.25 BTC
      address: generateAddress("bech32"),
      confirmations: 144,
      label: "Exchange withdrawal",
      age: 30,
    },
    {
      id: "utxo-med-1",
      txid: generateTxId(),
      vout: 1,
      amount: 5000000, // 0.05 BTC
      address: generateAddress("bech32"),
      confirmations: 72,
      label: "Payment received",
      age: 14,
    },
    {
      id: "utxo-med-2",
      txid: generateTxId(),
      vout: 0,
      amount: 1500000, // 0.015 BTC
      address: generateAddress("bech32"),
      confirmations: 288,
      label: "Change from purchase",
      age: 60,
    },
    {
      id: "utxo-small-1",
      txid: generateTxId(),
      vout: 2,
      amount: 504000, // 504,000 sats (pairs with 1.5M for near-exact 2M match)
      address: generateAddress("bech32"),
      confirmations: 50,
      label: "Small payment",
      age: 10,
    },
    {
      id: "utxo-small-2",
      txid: generateTxId(),
      vout: 0,
      amount: 100000, // 100,000 sats
      address: generateAddress("bech32"),
      confirmations: 20,
      label: "Tip received",
      age: 5,
    },
    {
      id: "utxo-tiny-1",
      txid: generateTxId(),
      vout: 1,
      amount: 8000, // 8,000 sats — inefficient at normal fees, dust at high fees
      address: generateAddress("bech32"),
      confirmations: 100,
      label: "Leftover change",
      age: 45,
    },
    {
      id: "utxo-tiny-2",
      txid: generateTxId(),
      vout: 0,
      amount: 3000, // 3,000 sats — inefficient at 20 sat/vB, dust at 50 sat/vB
      address: generateAddress("bech32"),
      confirmations: 80,
      label: "Dust from split",
      age: 30,
    },
    {
      id: "utxo-dust-1",
      txid: generateTxId(),
      vout: 3,
      amount: 900, // 900 sats — dust at 20 sat/vB
      address: generateAddress("bech32"),
      confirmations: 200,
      label: "Legacy dust",
      age: 90,
    },
    {
      id: "utxo-dust-2",
      txid: generateTxId(),
      vout: 0,
      amount: 350, // 350 sats — dust at >=6 sat/vB
      address: generateAddress("bech32"),
      confirmations: 150,
      label: "Micro change",
      age: 60,
    },
  ];
}
