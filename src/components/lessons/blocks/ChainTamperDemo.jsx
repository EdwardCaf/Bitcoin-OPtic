import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  RotateCcw,
  Link as LinkIcon,
  Unlink,
  Pickaxe
} from 'lucide-react';
import { Card, Button } from '../../common';
import styles from './ChainTamperDemo.module.css';

const GENESIS_PREV = '000000000000';
const POW_PREFIX = '00';

// Fast deterministic non-trivial hash returning 12 hex characters
function computeBlockHash(prevHash, data, nonce) {
  const input = `${prevHash}|${data}|${nonce}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return (part1 + part2).slice(0, 12);
}

function mineNonce(prevHash, data) {
  let nonce = 0;
  while (nonce < 100000) {
    const hash = computeBlockHash(prevHash, data, nonce);
    if (hash.startsWith(POW_PREFIX)) {
      return { nonce, hash };
    }
    nonce++;
  }
  return { nonce: 0, hash: computeBlockHash(prevHash, data, 0) };
}

function buildInitialBlocks() {
  const templates = [
    { id: 1, data: 'Genesis Block' },
    { id: 2, data: 'Alice pays Bob 5 BTC' },
    { id: 3, data: 'Bob pays Charlie 2 BTC' },
  ];

  let prevHash = GENESIS_PREV;
  return templates.map((tpl) => {
    const { nonce, hash } = mineNonce(prevHash, tpl.data);
    const block = {
      id: tpl.id,
      data: tpl.data,
      originalData: tpl.data,
      prevHash,
      nonce,
    };
    prevHash = hash;
    return block;
  });
}

const INITIAL_BLOCKS = buildInitialBlocks();

export function ChainTamperDemo() {
  const [blocks, setBlocks] = useState(INITIAL_BLOCKS);
  const [editingBlock, setEditingBlock] = useState(null);
  const [editValue, setEditValue] = useState('');

  // Evaluate each block's hash, PoW validity, and link to previous block's actual hash
  const chainData = useMemo(() => {
    const evaluated = [];
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const currentData = editingBlock === block.id ? editValue : block.data;
      const hash = computeBlockHash(block.prevHash, currentData, block.nonce);
      const hasValidPoW = hash.startsWith(POW_PREFIX);
      const expectedPrevHash = i === 0 ? GENESIS_PREV : evaluated[i - 1].hash;
      const prevHashMatches = block.prevHash === expectedPrevHash;
      const prevChainValid = i === 0 ? true : evaluated[i - 1].isValid;
      const isValid = hasValidPoW && prevHashMatches && prevChainValid;

      let statusLabel = 'Valid';
      if (!hasValidPoW) {
        statusLabel = 'Invalid PoW';
      } else if (!prevHashMatches) {
        statusLabel = 'Broken Link';
      } else if (!prevChainValid) {
        statusLabel = 'Invalid Parent';
      }

      evaluated.push({
        ...block,
        currentData,
        hash,
        hasValidPoW,
        prevHashMatches,
        isValid,
        statusLabel,
      });
    }
    return evaluated;
  }, [blocks, editingBlock, editValue]);

  const isChainBroken = chainData.some((b) => !b.isValid);

  const startEditing = (block) => {
    setEditingBlock(block.id);
    setEditValue(block.data);
  };

  const saveEdit = (id) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, data: editValue } : b)));
    setEditingBlock(null);
  };

  const cancelEdit = () => {
    setEditingBlock(null);
    setEditValue('');
  };

  // Re-mine a single block using the actual current hash of the preceding block
  const remineBlock = (index) => {
    setEditingBlock(null);
    setBlocks((prev) => {
      const expectedPrevHash = index === 0 ? GENESIS_PREV : chainData[index - 1].hash;
      const target = prev[index];
      const { nonce } = mineNonce(expectedPrevHash, target.data);
      return prev.map((b, i) =>
        i === index ? { ...b, prevHash: expectedPrevHash, nonce } : b
      );
    });
  };

  const resetChain = () => {
    setBlocks(INITIAL_BLOCKS);
    setEditingBlock(null);
    setEditValue('');
  };

  return (
    <div className={styles.container}>
      <Card variant="elevated" padding="large">
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <div className={styles.iconWrapper}>
              <Shield size={24} />
            </div>
            <div>
              <h3 className={styles.title}>Blockchain Immutability Demo</h3>
              <p className={styles.subtitle}>
                Edit any block to see how tampering cascades down the entire chain
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="small"
            icon={<RotateCcw size={14} />}
            onClick={resetChain}
          >
            Reset
          </Button>
        </div>

        {/* Chain Status */}
        <div className={`${styles.statusBar} ${isChainBroken ? styles.broken : styles.valid}`}>
          {isChainBroken ? (
            <>
              <AlertTriangle size={20} />
              <span>Chain Integrity Broken! Tampering invalidates this block and every block after it.</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={20} />
              <span>Chain Integrity Valid — All hashes start with {POW_PREFIX} and every link matches</span>
            </>
          )}
        </div>

        {/* Blockchain */}
        <div className={styles.blockchain}>
          {chainData.map((block, index) => {
            const nextBlock = chainData[index + 1];
            const linkBroken = nextBlock && (!block.isValid || !nextBlock.prevHashMatches);

            return (
              <div key={block.id} className={styles.blockWrapper}>
                <motion.div
                  className={`${styles.block} ${!block.isValid ? styles.tampered : ''}`}
                  animate={!block.isValid ? { x: [0, -4, 4, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className={styles.blockHeader}>
                    <span className={styles.blockNumber}>Block {block.id}</span>
                    {!block.isValid ? (
                      <span className={styles.tamperedBadge}>
                        <AlertTriangle size={12} />
                        {block.statusLabel}
                      </span>
                    ) : (
                      <span className={styles.validBadge}>
                        <CheckCircle2 size={12} />
                        Valid
                      </span>
                    )}
                  </div>

                  <div className={styles.blockContent}>
                    <div className={styles.field}>
                      <span className={styles.fieldLabel}>Data:</span>
                      {editingBlock === block.id ? (
                        <div className={styles.editField}>
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit(block.id);
                              if (e.key === 'Escape') cancelEdit();
                            }}
                            className={styles.editInput}
                            autoFocus
                          />
                          <Button size="small" onClick={() => saveEdit(block.id)}>
                            Save
                          </Button>
                          <Button size="small" variant="ghost" onClick={cancelEdit}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className={styles.dataField}>
                          <span className={styles.fieldValue}>{block.data}</span>
                          <button
                            className={styles.editButton}
                            onClick={() => startEditing(block)}
                            title="Edit block data"
                            aria-label={`Edit Block ${block.id} data`}
                          >
                            <Edit3 size={14} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className={styles.field}>
                      <span className={styles.fieldLabel}>Nonce:</span>
                      <code className={styles.hashValue}>{block.nonce}</code>
                    </div>

                    <div className={styles.field}>
                      <span className={styles.fieldLabel}>Prev Hash:</span>
                      <code className={`${styles.hashValue} ${!block.prevHashMatches ? styles.changed : ''}`}>
                        {block.prevHash}
                      </code>
                    </div>

                    <div className={styles.field}>
                      <span className={styles.fieldLabel}>This Hash (target: {POW_PREFIX}...):</span>
                      <code className={`${styles.hashValue} ${!block.hasValidPoW ? styles.changed : ''}`}>
                        {block.hash}
                      </code>
                    </div>

                    {!block.isValid && (index === 0 || chainData[index - 1].isValid) && (
                      <div className={styles.remineRow}>
                        <Button
                          size="small"
                          variant="secondary"
                          icon={<Pickaxe size={14} />}
                          onClick={() => remineBlock(index)}
                          fullWidth
                        >
                          Re-mine Block {block.id}
                        </Button>
                      </div>
                    )}
                  </div>
                </motion.div>

                {index < chainData.length - 1 && (
                  <div className={`${styles.chainLink} ${linkBroken ? styles.broken : ''}`}>
                    {linkBroken ? <Unlink size={20} /> : <LinkIcon size={20} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Explanation */}
        {isChainBroken && (
          <motion.div
            className={styles.explanation}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h4>What Happened?</h4>
            <p>
              Changing a block&apos;s data immediately changes its hash—breaking its proof-of-work
              (it no longer starts with <code>{POW_PREFIX}</code>) and invalidating the next
              block&apos;s <strong>Prev Hash</strong> reference. Even if you re-mine the altered
              block, its new valid hash still mismatches the next block, forcing you to re-mine
              every single block after it in order.
            </p>
            <p>
              On Bitcoin, an attacker would have to redo that proof-of-work faster than the rest
              of the world&apos;s miners combined—making historical blocks computationally immutable.
            </p>
          </motion.div>
        )}
      </Card>
    </div>
  );
}

export default ChainTamperDemo;
