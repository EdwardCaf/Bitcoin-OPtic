import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Zap, Box } from 'lucide-react';
import { Card, Slider } from '../../common';
import styles from './FeeVisualizer.module.css';

const TYPICAL_SEGWIT_VBYTES = 141; // 1-in, 2-out Native SegWit (P2WPKH)

// Quick fee presets (busy-mempool example)
const PRESETS = [
  { key: 'high', label: 'High Priority', rate: 60, range: '50+ sat/vB', color: 'var(--success)' },
  { key: 'medium', label: 'Medium Priority', rate: 30, range: '25–49 sat/vB', color: 'var(--warning)' },
  { key: 'economy', label: 'Economy', rate: 15, range: '10–24 sat/vB', color: 'var(--warning)' },
  { key: 'low', label: 'Low Priority', rate: 5, range: '1–9 sat/vB', color: 'var(--error)' },
];

// Upcoming blocks with sample transactions
const UPCOMING_BLOCKS = [
  {
    id: 1,
    label: 'Next Block',
    subtitle: '~10 min',
    txCount: 4,
    feeRange: '50+ sat/vB',
    tier: 'high',
  },
  {
    id: 2,
    label: 'Block +2',
    subtitle: '~20 min',
    txCount: 5,
    feeRange: '25–49 sat/vB',
    tier: 'medium',
  },
  {
    id: 3,
    label: 'Block +3',
    subtitle: '~30 min',
    txCount: 5,
    feeRange: '10–24 sat/vB',
    tier: 'medium',
  },
  {
    id: 4,
    label: 'Block +4+',
    subtitle: '1+ hour',
    txCount: 6,
    feeRange: '1–9 sat/vB',
    tier: 'low',
  },
];

function getFeeTier(rate) {
  if (rate >= 50) {
    return {
      key: 'high',
      targetBlock: 1,
      time: '~10 minutes',
      color: 'var(--success)',
      bg: 'var(--success-bg)',
      description:
        'Your transaction jumps to the front of the mempool queue and is likely included in the very next block.',
    };
  }
  if (rate >= 25) {
    return {
      key: 'medium',
      targetBlock: 2,
      time: '~20 minutes',
      color: 'var(--warning)',
      bg: 'var(--warning-bg)',
      description:
        'Your transaction sits right behind top-paying bids and should confirm within roughly 2 blocks.',
    };
  }
  if (rate >= 10) {
    return {
      key: 'economy',
      targetBlock: 3,
      time: '~30 minutes',
      color: 'var(--warning)',
      bg: 'var(--warning-bg)',
      description:
        'A balanced fee rate during moderate demand—expect confirmation in around 3 blocks.',
    };
  }
  return {
    key: 'low',
    targetBlock: 4,
    time: '1+ hours',
    color: 'var(--error)',
    bg: 'var(--error-bg)',
    description:
      'Your transaction waits near the back of a busy mempool. Great for non-urgent transfers or consolidations.',
  };
}

export function FeeVisualizer() {
  const [feeRate, setFeeRate] = useState(30);

  const tier = getFeeTier(feeRate);
  const targetBlock = tier.targetBlock;
  const totalSats = feeRate * TYPICAL_SEGWIT_VBYTES;

  return (
    <div className={styles.container}>
      <Card variant="elevated" padding="large">
        <h3 className={styles.title}>How Fees Affect Confirmation Time</h3>
        <p className={styles.description}>
          Adjust your fee rate (sat/vB) during a busy mempool to see which upcoming block includes your transaction.
        </p>

        {/* Priority Preset Buttons */}
        <div className={styles.priorityButtons}>
          {PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              className={`${styles.priorityButton} ${tier.key === preset.key ? styles.selected : ''}`}
              onClick={() => setFeeRate(preset.rate)}
              style={{ '--priority-color': preset.color }}
            >
              <span className={styles.priorityLabel}>{preset.label}</span>
              <span className={styles.priorityFee}>{preset.range}</span>
            </button>
          ))}
        </div>

        {/* Interactive Fee Rate Slider */}
        <div className={styles.sliderRow}>
          <div className={styles.sliderHeader}>
            <span>Custom Fee Rate</span>
            <strong className={styles.sliderValue}>
              {feeRate} sat/vB (~{totalSats.toLocaleString()} sats for a 141 vB SegWit tx)
            </strong>
          </div>
          <Slider min={1} max={80} value={feeRate} onChange={setFeeRate} />
        </div>

        {/* Status Cards */}
        <div className={styles.statusGrid}>
          <div className={styles.statusCard}>
            <div className={styles.statusIcon} style={{ background: tier.bg, color: tier.color }}>
              <Box size={20} />
            </div>
            <div className={styles.statusInfo}>
              <span className={styles.statusLabel}>Target Block</span>
              <span className={styles.statusValue}>
                {targetBlock === 1 ? 'Next Block' : targetBlock >= 4 ? 'Block +4+' : `Block +${targetBlock}`}
              </span>
            </div>
          </div>

          <div className={styles.statusCard}>
            <div className={styles.statusIcon} style={{ background: tier.bg, color: tier.color }}>
              <Clock size={20} />
            </div>
            <div className={styles.statusInfo}>
              <span className={styles.statusLabel}>Est. Confirmation</span>
              <span className={styles.statusValue}>{tier.time}</span>
            </div>
          </div>

          <div className={styles.statusCard}>
            <div className={styles.statusIcon} style={{ background: tier.bg, color: tier.color }}>
              <Zap size={20} />
            </div>
            <div className={styles.statusInfo}>
              <span className={styles.statusLabel}>Est. Total Fee</span>
              <span className={styles.statusValue}>{totalSats.toLocaleString()} sats</span>
            </div>
          </div>
        </div>

        {/* Explanation */}
        <motion.div
          className={styles.explanation}
          key={tier.key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ borderColor: tier.color }}
        >
          <p>{tier.description}</p>
        </motion.div>

        {/* Blocks Visualization */}
        <div className={styles.blocksSection}>
          <div className={styles.blocksHeader}>
            <h4>Upcoming Blocks</h4>
            <span className={styles.blocksNote}>Higher fee rate = earlier block</span>
          </div>

          <div className={styles.blocksContainer}>
            {UPCOMING_BLOCKS.map((block) => {
              const isTarget = block.id === targetBlock;
              const isPast = block.id < targetBlock;

              return (
                <motion.div
                  key={block.id}
                  className={`${styles.block} ${styles[block.tier]} ${isTarget ? styles.targetBlock : ''} ${isPast ? styles.pastBlock : ''}`}
                  initial={false}
                  animate={{ scale: isTarget ? 1.02 : 1 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className={styles.blockHeader}>
                    <span className={styles.blockLabel}>{block.label}</span>
                    <span className={styles.blockTime}>{block.subtitle}</span>
                  </div>

                  <div className={styles.blockContent}>
                    <div className={styles.blockTxs}>
                      {Array.from({ length: block.txCount }).map((_, i) => (
                        <div
                          key={i}
                          className={`${styles.blockTx} ${
                            isTarget && i === Math.floor(block.txCount / 2) ? styles.userTx : ''
                          }`}
                        >
                          {isTarget && i === Math.floor(block.txCount / 2) && (
                            <motion.span
                              className={styles.youIndicator}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              key={targetBlock}
                            >
                              YOU
                            </motion.span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className={styles.blockFeeRange}>{block.feeRange}</div>
                  </div>

                  {isTarget && (
                    <motion.div
                      className={styles.targetIndicator}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      key={`target-${targetBlock}`}
                    >
                      Your TX Here
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Connection line / flow indicator */}
          <div className={styles.flowIndicator}>
            <span className={styles.flowArrow}>Mined first</span>
            <div className={styles.flowLine} />
            <span className={styles.flowArrow}>Mined later</span>
          </div>
        </div>
      </Card>

      {/* Legend */}
      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <div className={`${styles.legendColor} ${styles.legendHigh}`} />
          <span>High priority</span>
        </div>
        <div className={styles.legendItem}>
          <div className={`${styles.legendColor} ${styles.legendMedium}`} />
          <span>Medium / Economy</span>
        </div>
        <div className={styles.legendItem}>
          <div className={`${styles.legendColor} ${styles.legendLow}`} />
          <span>Low priority</span>
        </div>
        <div className={styles.legendItem}>
          <div className={`${styles.legendColor} ${styles.legendUser}`} />
          <span>Your transaction</span>
        </div>
      </div>
    </div>
  );
}

export default FeeVisualizer;
