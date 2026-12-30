import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Network,
  Zap,
  ArrowRight,
  RotateCcw,
  Coins,
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { Card, Button, Badge } from '../../common';
import styles from './RoutingSimulator.module.css';

// Network nodes with semantic theme colors
const NODES = [
  { id: 'alice', name: 'Alice', x: 55, y: 200, color: 'var(--bitcoin-orange)' },
  { id: 'bob', name: 'Bob', x: 200, y: 80, color: 'var(--info)' },
  { id: 'carol', name: 'Carol', x: 350, y: 55, color: 'var(--success)' },
  { id: 'dave', name: 'Dave', x: 200, y: 315, color: 'var(--purple)' },
  { id: 'eve', name: 'Eve', x: 350, y: 250, color: 'var(--node)' },
  { id: 'frank', name: 'Frank', x: 495, y: 150, color: 'var(--cyan)' },
];

// Channels between nodes with capacity (BTC) and forwarding fee (sats)
const CHANNELS = [
  { from: 'alice', to: 'bob', capacity: 0.5, feeRate: 1 },
  { from: 'alice', to: 'dave', capacity: 0.3, feeRate: 2 },
  { from: 'bob', to: 'carol', capacity: 0.2, feeRate: 1 },
  { from: 'bob', to: 'eve', capacity: 0.6, feeRate: 3 },
  { from: 'carol', to: 'frank', capacity: 0.5, feeRate: 1 },
  { from: 'dave', to: 'eve', capacity: 0.4, feeRate: 2 },
  { from: 'eve', to: 'frank', capacity: 0.7, feeRate: 2 },
];

const AMOUNT_OPTIONS = [0.1, 0.35, 0.55];

function getChannel(a, b, channels) {
  return channels.find(
    (ch) => (ch.from === a && ch.to === b) || (ch.to === a && ch.from === b)
  );
}

// In Lightning, only intermediate forwarding nodes charge routing fees.
// Direct 1-hop payments (path.length === 2) have 0 routing fees.
function calculateForwardingFees(path, channels) {
  if (!path || path.length <= 2) return 0;
  let totalFees = 0;
  // Each intermediate node path[i] (1 <= i <= path.length - 2) forwards along path[i] -> path[i+1]
  for (let i = 1; i < path.length - 1; i++) {
    const channel = getChannel(path[i], path[i + 1], channels);
    if (channel) {
      totalFees += channel.feeRate;
    }
  }
  return totalFees;
}

// Find cheapest valid route (respecting channel capacity) using Dijkstra
function findBestRoute(from, to, channels, amount) {
  const graph = {};
  channels.forEach((ch) => {
    if (ch.capacity < amount) return;
    if (!graph[ch.from]) graph[ch.from] = [];
    if (!graph[ch.to]) graph[ch.to] = [];
    graph[ch.from].push({ node: ch.to, channel: ch });
    graph[ch.to].push({ node: ch.from, channel: ch });
  });

  // Priority queue entries: { node, path, fee, hops }
  const queue = [{ node: from, path: [from], fee: 0, hops: 0 }];
  const best = new Map();

  while (queue.length > 0) {
    queue.sort((a, b) => a.fee - b.fee || a.hops - b.hops);
    const current = queue.shift();

    if (current.node === to) {
      return current.path;
    }

    const prevBest = best.get(current.node);
    if (
      prevBest &&
      (prevBest.fee < current.fee ||
        (prevBest.fee === current.fee && prevBest.hops <= current.hops))
    ) {
      continue;
    }
    best.set(current.node, { fee: current.fee, hops: current.hops });

    for (const { node: nextNode, channel } of graph[current.node] || []) {
      if (current.path.includes(nextNode)) continue;
      // Only intermediate nodes (hops >= 1) charge a forwarding fee
      const hopFee = current.hops >= 1 ? channel.feeRate : 0;
      queue.push({
        node: nextNode,
        path: [...current.path, nextNode],
        fee: current.fee + hopFee,
        hops: current.hops + 1,
      });
    }
  }

  return null;
}

export function RoutingSimulator() {
  const [selectedSource, setSelectedSource] = useState('alice');
  const [selectedDest, setSelectedDest] = useState('frank');
  const [paymentAmount, setPaymentAmount] = useState(0.1);
  const [animatingPayment, setAnimatingPayment] = useState(false);
  const [paymentProgress, setPaymentProgress] = useState(-1);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const runIdRef = useRef(0);
  const completeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, []);

  const nodesMap = useMemo(() => {
    const map = {};
    NODES.forEach((n) => {
      map[n.id] = n;
    });
    return map;
  }, []);

  const activePath = useMemo(() => {
    if (!selectedSource || !selectedDest) return null;
    return findBestRoute(selectedSource, selectedDest, CHANNELS, paymentAmount);
  }, [selectedSource, selectedDest, paymentAmount]);

  const handleNodeClick = (nodeId) => {
    if (animatingPayment) return;
    setPaymentComplete(false);

    if (!selectedSource) {
      setSelectedSource(nodeId);
    } else if (nodeId === selectedSource) {
      setSelectedSource(null);
      setSelectedDest(null);
    } else if (selectedDest && nodeId !== selectedDest) {
      setSelectedSource(nodeId);
      setSelectedDest(null);
    } else {
      setSelectedDest(nodeId);
    }
  };

  const handleAmountChange = (amt) => {
    if (animatingPayment) return;
    setPaymentAmount(amt);
    setPaymentComplete(false);
  };

  const sendPayment = async () => {
    if (!activePath || animatingPayment) return;

    const myRunId = ++runIdRef.current;
    if (completeTimerRef.current) clearTimeout(completeTimerRef.current);

    setAnimatingPayment(true);
    setPaymentComplete(false);

    for (let i = 0; i < activePath.length; i++) {
      if (runIdRef.current !== myRunId) return;
      setPaymentProgress(i);
      await new Promise((resolve) => setTimeout(resolve, 550));
    }

    if (runIdRef.current !== myRunId) return;
    await new Promise((resolve) => setTimeout(resolve, 350));

    if (runIdRef.current !== myRunId) return;
    setPaymentProgress(-1);
    setPaymentComplete(true);
    setAnimatingPayment(false);

    completeTimerRef.current = setTimeout(() => {
      if (runIdRef.current === myRunId) {
        setPaymentComplete(false);
      }
    }, 3000);
  };

  const reset = () => {
    runIdRef.current += 1;
    if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    setSelectedSource(null);
    setSelectedDest(null);
    setPaymentAmount(0.1);
    setPaymentProgress(-1);
    setAnimatingPayment(false);
    setPaymentComplete(false);
  };

  const totalFees = activePath ? calculateForwardingFees(activePath, CHANNELS) : 0;

  const isChannelActive = (channel) => {
    if (!activePath) return false;
    for (let i = 0; i < activePath.length - 1; i++) {
      if (
        (channel.from === activePath[i] && channel.to === activePath[i + 1]) ||
        (channel.to === activePath[i] && channel.from === activePath[i + 1])
      ) {
        return true;
      }
    }
    return false;
  };

  const paymentPos =
    paymentProgress >= 0 && activePath ? nodesMap[activePath[paymentProgress]] : null;

  return (
    <div className={styles.container}>
      <Card variant="elevated" padding="large">
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <div className={styles.iconWrapper}>
              <Network size={24} />
            </div>
            <div>
              <h3 className={styles.title}>Lightning Network Routing</h3>
              <p className={styles.subtitle}>
                Pick a source, destination, and payment size to see how Lightning routes around capacity and fees
              </p>
            </div>
          </div>

          <div className={styles.controls}>
            <Button
              variant="ghost"
              size="small"
              icon={<RotateCcw size={14} />}
              onClick={reset}
            >
              Reset
            </Button>
          </div>
        </div>

        {/* Amount Selector + Instructions */}
        <div className={styles.toolbar}>
          <div className={styles.amountSelector}>
            <span className={styles.amountLabel}>Payment Size:</span>
            {AMOUNT_OPTIONS.map((amt) => (
              <button
                key={amt}
                type="button"
                className={`${styles.amountBtn} ${paymentAmount === amt ? styles.amountBtnActive : ''}`}
                onClick={() => handleAmountChange(amt)}
                disabled={animatingPayment}
              >
                {amt} BTC
              </button>
            ))}
          </div>

          <div className={styles.instructions}>
            {!selectedSource && (
              <Badge variant="default">Step 1: Click a source node</Badge>
            )}
            {selectedSource && !selectedDest && (
              <Badge variant="default">Step 2: Click a destination node</Badge>
            )}
            {selectedSource && selectedDest && activePath && (
              <Badge variant="success">
                Route: {activePath.length - 1} hop{activePath.length > 2 ? 's' : ''} · {totalFees} sat{totalFees === 1 ? '' : 's'} fee
              </Badge>
            )}
            {selectedSource && selectedDest && !activePath && (
              <Badge variant="error">No route has {paymentAmount} BTC capacity</Badge>
            )}
          </div>
        </div>

        {/* Network Visualization */}
        <div className={styles.networkContainer}>
          <svg
            className={styles.networkSvg}
            viewBox="0 0 550 370"
            role="img"
            aria-label="Interactive Lightning Network routing graph"
          >
            {/* Channels */}
            {CHANNELS.map((channel, i) => {
              const from = nodesMap[channel.from];
              const to = nodesMap[channel.to];
              const isActive = isChannelActive(channel);
              const hasCapacity = channel.capacity >= paymentAmount;

              return (
                <g key={i}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    className={`${styles.channel} ${!hasCapacity ? styles.insufficientChannel : ''} ${isActive ? styles.activeChannel : ''} ${isActive && paymentComplete ? styles.successChannel : ''}`}
                    strokeWidth={isActive ? 4 : 2}
                  />
                  <text
                    x={(from.x + to.x) / 2}
                    y={(from.y + to.y) / 2 - 8}
                    className={`${styles.feeLabel} ${!hasCapacity ? styles.insufficientLabel : ''}`}
                  >
                    {channel.capacity} BTC · {channel.feeRate} sat
                  </text>
                </g>
              );
            })}

            {/* Smoothly animated payment packet */}
            <AnimatePresence>
              {paymentPos && (
                <motion.circle
                  key="payment-packet"
                  r={11}
                  className={styles.paymentPacket}
                  initial={{ cx: paymentPos.x, cy: paymentPos.y, scale: 0.4, opacity: 0 }}
                  animate={{ cx: paymentPos.x, cy: paymentPos.y, scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                />
              )}
            </AnimatePresence>

            {/* Nodes */}
            {NODES.map((node) => {
              const isSource = selectedSource === node.id;
              const isDest = selectedDest === node.id;
              const isInPath = activePath?.includes(node.id);

              return (
                <g
                  key={node.id}
                  className={styles.nodeGroup}
                  onClick={() => handleNodeClick(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleNodeClick(node.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${node.name} node`}
                >
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isSource || isDest ? 27 : 23}
                    fill={node.color}
                    className={`${styles.node} ${isSource ? styles.sourceNode : ''} ${isDest ? styles.destNode : ''} ${isInPath ? styles.pathNode : ''}`}
                  />
                  <text x={node.x} y={node.y + 6} className={styles.nodeLabel}>
                    {node.name[0]}
                  </text>
                  <text x={node.x} y={node.y + 44} className={styles.nodeName}>
                    {node.name}
                  </text>

                  {isSource && (
                    <text x={node.x} y={node.y - 34} className={styles.roleLabel}>
                      Source
                    </text>
                  )}
                  {isDest && (
                    <text x={node.x} y={node.y - 34} className={styles.roleLabelDest}>
                      Destination
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Route Details or No-Route Warning */}
        {selectedSource && selectedDest && !activePath && (
          <div className={styles.noRouteBox}>
            <AlertTriangle size={18} />
            <span>
              No path between <strong>{nodesMap[selectedSource].name}</strong> and{' '}
              <strong>{nodesMap[selectedDest].name}</strong> has at least{' '}
              <strong>{paymentAmount} BTC</strong> of single-channel capacity. Try a smaller payment size!
            </span>
          </div>
        )}

        {activePath && (
          <motion.div
            className={styles.routeDetails}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className={styles.routePath}>
              <h4>Cheapest Valid Route</h4>
              <div className={styles.pathSteps}>
                {activePath.map((nodeId, i) => (
                  <div key={nodeId} className={styles.pathStep}>
                    <span
                      className={styles.pathNodeBadge}
                      style={{ backgroundColor: nodesMap[nodeId].color }}
                    >
                      {nodesMap[nodeId].name}
                    </span>
                    {i < activePath.length - 1 && (
                      <ArrowRight size={16} className={styles.pathArrow} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.routeStats}>
              <div className={styles.stat}>
                <Clock size={16} />
                <span>
                  {activePath.length - 1} hop{activePath.length > 2 ? 's' : ''}
                </span>
              </div>
              <div className={styles.stat}>
                <Coins size={16} />
                <span>
                  {totalFees} sat{totalFees === 1 ? '' : 's'} routing fee
                  {activePath.length === 2 ? ' (direct channel)' : ''}
                </span>
              </div>
              <div className={styles.stat}>
                <Zap size={16} />
                <span>{paymentAmount} BTC payment</span>
              </div>
            </div>

            <Button
              variant="primary"
              icon={<Zap size={16} />}
              onClick={sendPayment}
              disabled={animatingPayment}
            >
              {animatingPayment ? 'Routing Payment...' : 'Send Payment'}
            </Button>

            <AnimatePresence>
              {paymentComplete && (
                <motion.div
                  className={styles.successMessage}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <CheckCircle size={20} />
                  <span>Payment routed and settled!</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Legend */}
        <div className={styles.legend}>
          <div className={styles.legendItem}>
            <div className={styles.legendLine} />
            <span>Available channel</span>
          </div>
          <div className={styles.legendItem}>
            <div className={styles.legendLineActive} />
            <span>Selected route</span>
          </div>
          <div className={styles.legendItem}>
            <div className={styles.legendLineInsufficient} />
            <span>Insufficient capacity</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default RoutingSimulator;
