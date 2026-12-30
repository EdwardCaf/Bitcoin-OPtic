import { useState } from 'react';
import {
  EyeOff,
  Eye,
  Zap,
  Shield,
  Check,
  X,
  Lock,
  FileText
} from 'lucide-react';
import { Card, Badge } from '../../common';
import styles from './PrivacyDemo.module.css';

const ONION_NODES = [
  {
    id: 'alice',
    initial: 'A',
    name: 'Alice',
    role: 'Sender',
    dataRole: 'sender',
    summary: 'Knows full route',
    knows: [
      'Full path: Alice → Bob → Carol → Dave',
      'Final payment amount (50,000 sats) + routing fees',
      'Dave’s invoice & payment hash'
    ],
    hidden: [
      'Balances of channels further down the route'
    ]
  },
  {
    id: 'bob',
    initial: 'B',
    name: 'Bob',
    role: 'Routing',
    dataRole: 'routing',
    summary: 'Only sees neighbors',
    knows: [
      'Previous hop (Alice) and next hop (Carol)',
      'Forwarded amount (50,002 sats) and his 1 sat routing fee',
      'Payment hash and CLTV timelock'
    ],
    hidden: [
      'Whether Alice is the original sender or just another router',
      'Whether Carol is the final receiver or just another hop',
      'Who Dave is or how many hops remain'
    ]
  },
  {
    id: 'carol',
    initial: 'C',
    name: 'Carol',
    role: 'Routing',
    dataRole: 'routing',
    summary: 'Only sees neighbors',
    knows: [
      'Previous hop (Bob) and next hop (Dave)',
      'Forwarded amount (50,001 sats) and her 1 sat routing fee',
      'Payment hash and CLTV timelock'
    ],
    hidden: [
      'That Alice originated the payment',
      'Whether Dave is the final destination',
      'Total route length'
    ]
  },
  {
    id: 'dave',
    initial: 'D',
    name: 'Dave',
    role: 'Receiver',
    dataRole: 'receiver',
    summary: 'Knows payment details',
    knows: [
      'Previous hop (Carol) that delivered the HTLC',
      'Exact amount received (50,000 sats) & invoice memo',
      'The secret preimage to claim payment'
    ],
    hidden: [
      'Who the original sender (Alice) is',
      'Which earlier routing nodes (like Bob) were used'
    ]
  }
];

export function PrivacyDemo() {
  const [selectedNodeId, setSelectedNodeId] = useState('bob');
  const selectedNode =
    ONION_NODES.find((n) => n.id === selectedNodeId) || ONION_NODES[1];

  return (
    <div className={styles.container}>
      <Card variant="elevated" padding="large">
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <div className={styles.iconWrapper}>
              <EyeOff size={24} />
            </div>
            <div>
              <h3 className={styles.title}>Lightning Privacy</h3>
              <p className={styles.subtitle}>
                How onion routing protects your payments—and what each hop still sees
              </p>
            </div>
          </div>
        </div>

        {/* Comparison Section */}
        <div className={styles.comparisonSection}>
          {/* On-Chain Column */}
          <div className={styles.comparisonColumn} data-type="onchain">
            <div className={styles.columnHeader}>
              <div className={styles.columnIcon} data-type="onchain">
                <Eye size={18} />
              </div>
              <div>
                <h4>On-Chain</h4>
                <Badge variant="error" size="small">Public</Badge>
              </div>
            </div>

            <div className={styles.visibilityList}>
              <div className={styles.visibilityItem} data-visible="true">
                <Eye size={14} />
                <span>Receiver address</span>
              </div>
              <div className={styles.visibilityItem} data-visible="true">
                <Eye size={14} />
                <span>Amount sent</span>
              </div>
              <div className={styles.visibilityItem} data-visible="true">
                <Eye size={14} />
                <span>Transaction time</span>
              </div>
              <div className={styles.visibilityItem} data-visible="true">
                <Eye size={14} />
                <span>Permanent record</span>
              </div>
            </div>

            <div className={styles.columnFooter} data-type="onchain">
              <X size={16} />
              <span>Anyone can inspect the public ledger</span>
            </div>
          </div>

          {/* Lightning Column */}
          <div className={styles.comparisonColumn} data-type="lightning">
            <div className={styles.columnHeader}>
              <div className={styles.columnIcon} data-type="lightning">
                <Zap size={18} />
              </div>
              <div>
                <h4>Lightning</h4>
                <Badge variant="success" size="small">Private</Badge>
              </div>
            </div>

            <div className={styles.visibilityList}>
              <div className={styles.visibilityItem} data-visible="false">
                <EyeOff size={14} />
                <span>Strong sender privacy</span>
              </div>
              <div className={styles.visibilityItem} data-visible="false">
                <EyeOff size={14} />
                <span>Amount hidden from the public</span>
              </div>
              <div className={styles.visibilityItem} data-visible="false">
                <EyeOff size={14} />
                <span>No public blockchain record</span>
              </div>
              <div className={styles.visibilityItem} data-visible="false">
                <EyeOff size={14} />
                <span>Onion-encrypted routing</span>
              </div>
            </div>

            <div className={styles.columnFooter} data-type="lightning">
              <Check size={16} />
              <span>No single router sees both sender and receiver</span>
            </div>
          </div>
        </div>

        {/* Interactive Onion Routing Inspector */}
        <div className={styles.onionSection}>
          <h4 className={styles.sectionTitle}>
            <Lock size={18} />
            Onion Routing — Click a Node to Inspect Its View
          </h4>
          <p className={styles.sectionDesc}>
            Each routing node peels one encryption layer to see only its immediate neighbors and the forwarded amount
          </p>

          <div className={styles.routePath}>
            {ONION_NODES.map((node, idx) => {
              const isSelected = node.id === selectedNodeId;
              return (
                <div key={node.id} className={styles.routeSegment}>
                  <button
                    type="button"
                    className={`${styles.routeNode} ${isSelected ? styles.routeNodeSelected : ''}`}
                    data-role={node.dataRole}
                    onClick={() => setSelectedNodeId(node.id)}
                    aria-pressed={isSelected}
                  >
                    <div className={styles.nodeAvatar}>{node.initial}</div>
                    <div className={styles.nodeIdentity}>
                      <span className={styles.nodeName}>{node.name}</span>
                      <span className={styles.nodeRole}>{node.role}</span>
                    </div>
                    <div className={styles.nodeKnows}>
                      {node.dataRole === 'routing' ? <EyeOff size={12} /> : <Check size={12} />}
                      <span>{node.summary}</span>
                    </div>
                  </button>

                  {idx < ONION_NODES.length - 1 && (
                    <div className={styles.routeArrow}>
                      <div className={styles.arrowLine} />
                      <div className={styles.encryptedLabel}>
                        <Lock size={10} />
                        <span>Onion</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Selected Node Perspective */}
          <div className={styles.perspectivePanel}>
            <div className={styles.perspectiveHeader}>
              <strong>{selectedNode.name}&apos;s Perspective</strong>
              <Badge variant="default" size="small">{selectedNode.role}</Badge>
            </div>
            <div className={styles.perspectiveGrid}>
              <div className={styles.perspectiveCol}>
                <span className={styles.perspectiveLabel}>
                  <Eye size={14} /> What {selectedNode.name} sees
                </span>
                <ul>
                  {selectedNode.knows.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className={styles.perspectiveCol}>
                <span className={styles.perspectiveLabelHidden}>
                  <EyeOff size={14} /> Hidden from {selectedNode.name}
                </span>
                <ul>
                  {selectedNode.hidden.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Privacy Benefits Grid */}
        <div className={styles.benefitsSection}>
          <h4 className={styles.sectionTitle}>
            <Shield size={18} />
            Privacy Properties
          </h4>

          <div className={styles.benefitsGrid}>
            <div className={styles.benefitCard}>
              <div className={styles.benefitIcon}>
                <FileText size={20} />
              </div>
              <div className={styles.benefitContent}>
                <strong>No Public Record</strong>
                <p>Individual payments aren&apos;t broadcast to or stored on the blockchain</p>
              </div>
            </div>

            <div className={styles.benefitCard}>
              <div className={styles.benefitIcon}>
                <EyeOff size={20} />
              </div>
              <div className={styles.benefitContent}>
                <strong>Sender &amp; Receiver Unlinkable</strong>
                <p>Routing nodes only see adjacent hops, never the full route</p>
              </div>
            </div>

            <div className={styles.benefitCard}>
              <div className={styles.benefitIcon}>
                <Lock size={20} />
              </div>
              <div className={styles.benefitContent}>
                <strong>Hidden from Public Observers</strong>
                <p>
                  Amounts aren&apos;t public—routing nodes see the amount they forward, though
                  multi-part payments (MPP) can split totals across routes
                </p>
              </div>
            </div>

            <div className={styles.benefitCard}>
              <div className={styles.benefitIcon}>
                <Zap size={20} />
              </div>
              <div className={styles.benefitContent}>
                <strong>Instant &amp; Private</strong>
                <p>Fast off-chain settlement with significantly stronger privacy than L1</p>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default PrivacyDemo;
