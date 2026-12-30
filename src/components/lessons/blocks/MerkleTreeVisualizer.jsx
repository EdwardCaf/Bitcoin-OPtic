import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  GitBranch,
  FileText,
  Hash,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import { Card, Button } from '../../common';
import { sha256 } from '../../../utils/hash';
import styles from './MerkleTreeVisualizer.module.css';

const INITIAL_TRANSACTIONS = [
  { id: 1, label: 'Tx1', data: 'Alice sends 1 BTC to Bob' },
  { id: 2, label: 'Tx2', data: 'Bob sends 0.5 BTC to Charlie' },
  { id: 3, label: 'Tx3', data: 'Charlie sends 0.2 BTC to Dave' },
  { id: 4, label: 'Tx4', data: 'Dave sends 0.1 BTC to Eve' }
];

const EXTRA_TX_TEMPLATES = [
  'Eve sends 0.05 BTC to Frank',
  'Frank sends 0.02 BTC to Grace',
  'Grace sends 0.01 BTC to Heidi',
  'Heidi sends 0.005 BTC to Ivan'
];

async function buildMerkleTreeAsync(transactions) {
  if (transactions.length === 0) return { levels: [], root: null };

  // Level 0: leaf hashes
  const leafLevel = await Promise.all(
    transactions.map(async (tx, idx) => ({
      id: `0-${idx}`,
      level: 0,
      index: idx,
      txId: tx.id,
      label: tx.label,
      fullHash: await sha256(tx.data),
      isLeaf: true,
      leftChildId: null,
      rightChildId: null,
    }))
  );

  const levels = [leafLevel];
  let currentLevel = leafLevel;
  let levelNum = 1;

  while (currentLevel.length > 1) {
    const nextLevel = [];
    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i];
      const right = currentLevel[i + 1] || currentLevel[i]; // Duplicate odd leaf per Bitcoin spec
      const fullHash = await sha256(left.fullHash + right.fullHash);
      nextLevel.push({
        id: `${levelNum}-${i / 2}`,
        level: levelNum,
        index: i / 2,
        label: currentLevel[i + 1] ? `${left.label}+${right.label}` : `${left.label}+${left.label}`,
        fullHash,
        isLeaf: false,
        leftChildId: left.id,
        rightChildId: currentLevel[i + 1] ? right.id : null,
      });
    }
    levels.push(nextLevel);
    currentLevel = nextLevel;
    levelNum++;
  }

  return { levels, root: currentLevel[0] };
}

// Compute the Merkle proof nodes for a given leaf index
function getProofHighlights(levels, selectedLeafIndex) {
  const pathIds = new Set();
  const siblingIds = new Set();
  if (selectedLeafIndex === null || levels.length === 0) {
    return { pathIds, siblingIds, siblingCount: 0 };
  }

  let idx = selectedLeafIndex;
  for (let lvl = 0; lvl < levels.length; lvl++) {
    const current = levels[lvl];
    if (!current || !current[idx]) break;
    pathIds.add(current[idx].id);

    // If not root, record sibling needed for proof
    if (lvl < levels.length - 1) {
      const siblingIdx = idx % 2 === 0 ? idx + 1 : idx - 1;
      const sibling = current[siblingIdx] || current[idx];
      if (sibling && sibling.id !== current[idx].id) {
        siblingIds.add(sibling.id);
      }
    }
    idx = Math.floor(idx / 2);
  }

  return { pathIds, siblingIds, siblingCount: levels.length - 1 };
}

export function MerkleTreeVisualizer() {
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [tree, setTree] = useState({ levels: [], root: null });
  const [selectedLeafIdx, setSelectedLeafIdx] = useState(0);
  const [lines, setLines] = useState([]);
  const nextIdRef = useRef(5);
  const treeWrapperRef = useRef(null);
  const nodeRefs = useRef({});

  // Recompute real SHA-256 Merkle tree whenever transactions change
  useEffect(() => {
    let cancelled = false;
    buildMerkleTreeAsync(transactions).then((built) => {
      if (!cancelled) {
        setTree(built);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [transactions]);

  // Keep selected leaf index in bounds
  const safeSelectedIdx =
    selectedLeafIdx !== null && selectedLeafIdx < transactions.length
      ? selectedLeafIdx
      : null;

  const { pathIds, siblingIds, siblingCount } = getProofHighlights(
    tree.levels,
    safeSelectedIdx
  );

  // Measure DOM node positions and compute SVG connecting lines
  const measureLines = useCallback(() => {
    const wrapper = treeWrapperRef.current;
    if (!wrapper || tree.levels.length === 0) {
      setLines([]);
      return;
    }

    const wrapperRect = wrapper.getBoundingClientRect();
    const scrollLeft = wrapper.scrollLeft;
    const scrollTop = wrapper.scrollTop;
    const nextLines = [];

    for (let lvl = 1; lvl < tree.levels.length; lvl++) {
      for (const parent of tree.levels[lvl]) {
        const parentEl = nodeRefs.current[parent.id];
        if (!parentEl) continue;
        const pRect = parentEl.getBoundingClientRect();
        const x1 = pRect.left - wrapperRect.left + scrollLeft + pRect.width / 2;
        const y1 = pRect.bottom - wrapperRect.top + scrollTop;

        const childIds = [parent.leftChildId, parent.rightChildId].filter(Boolean);
        for (const childId of childIds) {
          const childEl = nodeRefs.current[childId];
          if (!childEl) continue;
          const cRect = childEl.getBoundingClientRect();
          const x2 = cRect.left - wrapperRect.left + scrollLeft + cRect.width / 2;
          const y2 = cRect.top - wrapperRect.top + scrollTop;

          const isPath = pathIds.has(parent.id) && pathIds.has(childId);
          const isSibling = pathIds.has(parent.id) && siblingIds.has(childId);
          nextLines.push({
            id: `${parent.id}->${childId}`,
            x1,
            y1,
            x2,
            y2,
            isPath,
            isSibling,
          });
        }
      }
    }

    setLines(nextLines);
  }, [tree.levels, pathIds, siblingIds]);

  useLayoutEffect(() => {
    const rafId = requestAnimationFrame(() => measureLines());
    const wrapper = treeWrapperRef.current;
    if (!wrapper || typeof ResizeObserver === 'undefined') {
      return () => cancelAnimationFrame(rafId);
    }
    const ro = new ResizeObserver(() => measureLines());
    ro.observe(wrapper);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [measureLines]);

  const handleUpdateTx = (id, newData) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...tx, data: newData } : tx))
    );
  };

  const handleAddTx = () => {
    if (transactions.length >= 6) return;
    const num = nextIdRef.current++;
    const template = EXTRA_TX_TEMPLATES[(num - 5) % EXTRA_TX_TEMPLATES.length];
    setTransactions((prev) => [
      ...prev,
      { id: num, label: `Tx${prev.length + 1}`, data: template }
    ]);
  };

  const handleRemoveTx = (id) => {
    if (transactions.length <= 2) return;
    setTransactions((prev) =>
      prev
        .filter((tx) => tx.id !== id)
        .map((tx, idx) => ({ ...tx, label: `Tx${idx + 1}` }))
    );
  };

  const handleReset = () => {
    setTransactions(INITIAL_TRANSACTIONS);
    setSelectedLeafIdx(0);
    nextIdRef.current = 5;
  };

  return (
    <div className={styles.container}>
      <Card variant="elevated" padding="large">
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <div className={styles.iconWrapper}>
              <GitBranch size={24} />
            </div>
            <div>
              <h3 className={styles.title}>Merkle Tree Visualizer</h3>
              <p className={styles.subtitle}>
                Edit transactions to watch the SHA-256 root change, or click a leaf to inspect its Merkle proof
              </p>
            </div>
          </div>

          <div className={styles.controls}>
            <Button
              variant="secondary"
              size="small"
              icon={<Plus size={14} />}
              onClick={handleAddTx}
              disabled={transactions.length >= 6}
            >
              Add Tx
            </Button>
            <Button
              variant="ghost"
              size="small"
              icon={<RotateCcw size={14} />}
              onClick={handleReset}
            >
              Reset
            </Button>
          </div>
        </div>

        {/* Editable Transactions List */}
        <div className={styles.transactionsList}>
          <label className={styles.listLabel}>
            Transactions in Block ({transactions.length}) — Edit any transaction or click to prove inclusion
          </label>
          <div className={styles.txGrid}>
            {transactions.map((tx, idx) => {
              const isSelected = safeSelectedIdx === idx;
              return (
                <div
                  key={tx.id}
                  className={`${styles.txItem} ${isSelected ? styles.txItemSelected : ''}`}
                >
                  <div className={styles.txInfo}>
                    <button
                      type="button"
                      className={styles.txLabelBtn}
                      onClick={() => setSelectedLeafIdx(isSelected ? null : idx)}
                    >
                      <span className={styles.txLabel}>{tx.label}</span>
                      {isSelected && <span className={styles.provingTag}>Proving</span>}
                    </button>
                    <input
                      type="text"
                      className={styles.txInput}
                      value={tx.data}
                      onChange={(e) => handleUpdateTx(tx.id, e.target.value)}
                      aria-label={`${tx.label} data`}
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.txRemove}
                    onClick={() => handleRemoveTx(tx.id)}
                    disabled={transactions.length <= 2}
                    title="Remove transaction"
                    aria-label={`Remove ${tx.label}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tree Visualization */}
        <div className={styles.treeSection}>
          <div className={styles.treeHeaderRow}>
            <label className={styles.listLabel}>SHA-256 Merkle Tree</label>
            {safeSelectedIdx !== null && (
              <span className={styles.proofHint}>
                <CheckCircle2 size={14} />
                Proving <strong>{transactions[safeSelectedIdx]?.label}</strong> requires only{' '}
                <strong>{siblingCount}</strong> sibling {siblingCount === 1 ? 'hash' : 'hashes'}
              </span>
            )}
          </div>

          <div className={styles.treeWrapper} ref={treeWrapperRef}>
            {/* Real SVG Connecting Lines */}
            <svg className={styles.connections} aria-hidden="true">
              {lines.map((line) => (
                <line
                  key={line.id}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  className={`${styles.connectionLine} ${
                    line.isPath
                      ? styles.connectionPath
                      : line.isSibling
                        ? styles.connectionSibling
                        : ''
                  }`}
                />
              ))}
            </svg>

            <div className={styles.tree}>
              {tree.levels
                .slice()
                .reverse()
                .map((level) => (
                  <div key={level[0]?.level ?? 0} className={styles.level}>
                    {level.map((node) => {
                      const isPath = pathIds.has(node.id);
                      const isSibling = siblingIds.has(node.id);
                      const Tag = node.isLeaf ? 'button' : 'div';
                      return (
                        <motion.div
                          key={node.id}
                          ref={(el) => {
                            if (el) nodeRefs.current[node.id] = el;
                            else delete nodeRefs.current[node.id];
                          }}
                          layout
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.2 }}
                        >
                          <Tag
                            type={node.isLeaf ? 'button' : undefined}
                            onClick={
                              node.isLeaf
                                ? () =>
                                    setSelectedLeafIdx(
                                      safeSelectedIdx === node.index ? null : node.index
                                    )
                                : undefined
                            }
                            className={`${styles.node} ${node.isLeaf ? styles.leaf : ''} ${
                              isPath ? styles.highlighted : ''
                            } ${isSibling ? styles.sibling : ''}`}
                          >
                            <div className={styles.nodeIcon}>
                              {node.isLeaf ? <FileText size={14} /> : <Hash size={14} />}
                            </div>
                            <div className={styles.nodeContent}>
                              <span className={styles.nodeLabel}>
                                {node.label}
                                {isSibling && <span className={styles.siblingPill}>Proof</span>}
                              </span>
                              <code className={styles.nodeHash}>
                                {node.fullHash.slice(0, 8)}...
                              </code>
                            </div>
                          </Tag>
                        </motion.div>
                      );
                    })}
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Merkle Root */}
        {tree.root && (
          <div className={styles.rootSection}>
            <div className={styles.rootLabel}>
              <Hash size={16} />
              <span>Merkle Root (SHA-256)</span>
            </div>
            <div className={styles.rootValue}>
              <code>{tree.root.fullHash}</code>
            </div>
            <p className={styles.rootNote}>
              This single 256-bit hash commits to all {transactions.length} transactions.
              Change even a single character above and the Merkle root completely transforms.
            </p>
          </div>
        )}
      </Card>

      {/* Benefits Card */}
      <div className={styles.benefitsGrid}>
        <Card padding="medium" className={styles.benefitCard}>
          <h4>Efficient Verification</h4>
          <p>
            To prove a transaction is in a block, you only need log₂(n) sibling hashes
            instead of downloading every transaction.
          </p>
        </Card>
        <Card padding="medium" className={styles.benefitCard}>
          <h4>Tamper Detection</h4>
          <p>
            Changing any transaction changes its hash all the way up to the Merkle root,
            making tampering immediately detectable.
          </p>
        </Card>
        <Card padding="medium" className={styles.benefitCard}>
          <h4>Lightweight Verification</h4>
          <p>
            SPV wallets verify inclusion using just block headers and a Merkle proof
            (while Neutrino uses BIP 157/158 compact block filters for better privacy).
          </p>
        </Card>
      </div>
    </div>
  );
}

export default MerkleTreeVisualizer;
