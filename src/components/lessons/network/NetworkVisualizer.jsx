import { useState, useRef, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Network,
  RotateCcw,
  Send
} from 'lucide-react';
import { Card, Button } from '../../common';
import styles from './NetworkVisualizer.module.css';

// Node positions in a circular layout
const generateNodePositions = (count, centerX, centerY, radius) => {
  const positions = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
    positions.push({
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle)
    });
  }
  return positions;
};

const NODE_TYPES = [
  { type: 'full', label: 'Full Node', color: 'var(--success)' },
  { type: 'mining', label: 'Mining Node', color: 'var(--bitcoin-orange)' },
  { type: 'spv', label: 'Light Wallet (Leaf)', color: 'var(--info)' },
];

const NODE_COUNT = 8;
const CENTER = 200;
const RADIUS = 140;

// Deterministic network topology:
// Nodes 0 (mining) & 1-4 (full) form the P2P gossip backbone;
// Nodes 5-7 (light wallets) connect as leaves to full nodes (they send/receive, not relay).
const generateInitialNodes = () => {
  const positions = generateNodePositions(NODE_COUNT, CENTER, CENTER, RADIUS);
  const nodes = positions.map((pos, i) => ({
    id: i,
    x: pos.x,
    y: pos.y,
    type: i === 0 ? 'mining' : i < 5 ? 'full' : 'spv',
    label: i === 0 ? 'Mining Node' : i < 5 ? `Full Node ${i}` : `Light Wallet ${i - 4}`,
    hasMessage: false,
    connections: []
  }));

  const connectionPairs = [
    // P2P full/mining backbone
    [0, 1], [0, 4], [0, 2],
    [1, 2], [1, 3],
    [2, 3], [2, 4],
    [3, 4],
    // Light wallets connected only to full nodes
    [5, 3], [5, 4],
    [6, 4], [6, 0],
    [7, 1], [7, 0]
  ];

  connectionPairs.forEach(([a, b]) => {
    if (!nodes[a].connections.includes(b)) {
      nodes[a].connections.push(b);
      nodes[b].connections.push(a);
    }
  });

  return nodes;
};

export function NetworkVisualizer() {
  const [nodes, setNodes] = useState(() => generateInitialNodes());
  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState({ propagated: 0, total: NODE_COUNT });
  const [originLabel, setOriginLabel] = useState(null);
  const timeoutsRef = useRef([]);

  const clearAllTimeouts = useCallback(() => {
    timeoutsRef.current.forEach((id) => clearTimeout(id));
    timeoutsRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimeouts();
  }, [clearAllTimeouts]);

  const schedule = useCallback((fn, delay) => {
    const id = setTimeout(fn, delay);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  // Broadcast a transaction starting from any clicked node
  const broadcastTransaction = useCallback(
    (sourceId) => {
      clearAllTimeouts();

      const freshNodes = generateInitialNodes();
      freshNodes[sourceId].hasMessage = true;
      setNodes(freshNodes);
      setMessages([]);
      setStats({ propagated: 1, total: NODE_COUNT });
      setOriginLabel(freshNodes[sourceId].label);

      const visited = new Set([sourceId]);

      const propagate = (nodeId, depth = 0) => {
        const node = freshNodes.find((n) => n.id === nodeId);
        if (!node) return;

        // Light wallets can originate a tx to their connected full nodes,
        // but they do not relay incoming P2P transactions to other peers.
        if (node.type === 'spv' && depth > 0) return;

        node.connections.forEach((targetId, index) => {
          if (!visited.has(targetId)) {
            visited.add(targetId);
            const delay = depth * 350 + index * 120;

            schedule(() => {
              setMessages((prev) => [
                ...prev,
                {
                  id: `${nodeId}-${targetId}-${Date.now()}-${Math.random()}`,
                  from: nodeId,
                  to: targetId
                }
              ]);

              setNodes((prev) =>
                prev.map((n) => (n.id === targetId ? { ...n, hasMessage: true } : n))
              );

              setStats((prev) => ({
                ...prev,
                propagated: Math.min(prev.propagated + 1, NODE_COUNT)
              }));

              schedule(() => {
                propagate(targetId, depth + 1);
              }, 180);
            }, delay);
          }
        });
      };

      schedule(() => propagate(sourceId, 0), 80);
    },
    [clearAllTimeouts, schedule]
  );

  const startSimulation = () => {
    broadcastTransaction(0);
  };

  const resetSimulation = () => {
    clearAllTimeouts();
    setNodes(generateInitialNodes());
    setMessages([]);
    setStats({ propagated: 0, total: NODE_COUNT });
    setOriginLabel(null);
  };

  return (
    <div className={styles.container}>
      <Card variant="elevated" padding="large">
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <div className={styles.iconWrapper}>
              <Network size={24} />
            </div>
            <div>
              <h3 className={styles.title}>P2P Network Simulator</h3>
              <p className={styles.subtitle}>
                Click any node (or press Broadcast Tx) to watch transactions gossip across the network
              </p>
            </div>
          </div>

          <div className={styles.controls}>
            <Button
              variant="primary"
              size="small"
              icon={<Send size={14} />}
              onClick={startSimulation}
            >
              Broadcast Tx
            </Button>
            <Button
              variant="ghost"
              size="small"
              icon={<RotateCcw size={14} />}
              onClick={resetSimulation}
            >
              Reset
            </Button>
          </div>
        </div>

        {/* Network Visualization */}
        <div className={styles.networkArea}>
          <svg
            className={styles.connectionsSvg}
            viewBox="0 0 400 400"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Interactive Bitcoin P2P network graph"
          >
            {/* Draw connections */}
            {nodes.map((node) =>
              node.connections
                .filter((targetId) => targetId > node.id)
                .map((targetId) => {
                  const target = nodes.find((n) => n.id === targetId);
                  if (!target) return null;
                  return (
                    <line
                      key={`${node.id}-${targetId}`}
                      x1={node.x}
                      y1={node.y}
                      x2={target.x}
                      y2={target.y}
                      className={styles.connection}
                    />
                  );
                })
            )}

            {/* Draw message animations */}
            {messages.map((msg) => {
              const fromNode = nodes.find((n) => n.id === msg.from);
              const toNode = nodes.find((n) => n.id === msg.to);
              if (!fromNode || !toNode) return null;

              return (
                <motion.circle
                  key={msg.id}
                  r="6"
                  fill="var(--bitcoin-orange)"
                  initial={{ cx: fromNode.x, cy: fromNode.y, opacity: 1 }}
                  animate={{ cx: toNode.x, cy: toNode.y, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                />
              );
            })}

            {/* Draw interactive nodes */}
            {nodes.map((node) => {
              const nodeType = NODE_TYPES.find((t) => t.type === node.type);
              const iconStroke = node.hasMessage ? 'var(--text-inverse)' : 'var(--text-secondary)';
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => broadcastTransaction(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      broadcastTransaction(node.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Broadcast transaction from ${node.label}`}
                  className={styles.nodeGroup}
                >
                  <title>{`${node.label} — click to broadcast`}</title>
                  <motion.circle
                    r="20"
                    fill={node.hasMessage ? nodeType.color : 'var(--bg-secondary)'}
                    stroke={nodeType.color}
                    strokeWidth="2.5"
                    className={styles.nodeCircle}
                    animate={node.hasMessage ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                  {/* Server icon for full/mining nodes */}
                  {(node.type === 'full' || node.type === 'mining') && (
                    <g color={iconStroke} transform="translate(-8, -8)">
                      <rect
                        x="2"
                        y="4"
                        width="12"
                        height="10"
                        rx="1.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        fill="none"
                      />
                      <line
                        x1="8"
                        y1="7"
                        x2="8"
                        y2="11"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                    </g>
                  )}
                  {/* Phone icon for Light Wallet nodes */}
                  {node.type === 'spv' && (
                    <g color={iconStroke} transform="translate(-6, -8)">
                      <rect
                        x="2"
                        y="1"
                        width="8"
                        height="14"
                        rx="1.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        fill="none"
                      />
                      <line
                        x1="6"
                        y1="12"
                        x2="6"
                        y2="12"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {originLabel && (
          <p className={styles.originNote}>
            Broadcast originated from <strong>{originLabel}</strong> — full nodes validate and relay; light wallets only send/receive.
          </p>
        )}

        {/* Stats */}
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>
              {stats.propagated} / {stats.total}
            </span>
            <span className={styles.statLabel}>Nodes Reached</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{nodes.length}</span>
            <span className={styles.statLabel}>Total Nodes</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>
              {nodes.reduce((sum, n) => sum + n.connections.length, 0) / 2}
            </span>
            <span className={styles.statLabel}>Connections</span>
          </div>
        </div>

        {/* Legend */}
        <div className={styles.legend}>
          {NODE_TYPES.map((type) => (
            <div key={type.type} className={styles.legendItem}>
              <div
                className={styles.legendDot}
                style={{ borderColor: type.color }}
              />
              <span>{type.label}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default NetworkVisualizer;
