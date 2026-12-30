import { useState } from 'react';
import {
  Users,
  Shield,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Building,
  Coins,
  ArrowDown,
  Lock,
  Coffee,
  Landmark,
  Home,
  Cpu,
  User,
  RotateCcw
} from 'lucide-react';
import { Card, Badge, Button } from '../../common';
import styles from './FedimintExplorer.module.css';

// Fedimint uses BFT consensus: m = n - floor((n - 1) / 3)
// 4 guardians -> 3-of-4 (tolerates 1 offline/faulty guardian)
const GUARDIANS = [
  { id: 1, name: 'Coffee Shop', icon: Coffee },
  { id: 2, name: 'Community Center', icon: Home },
  { id: 3, name: 'Local Credit Union', icon: Landmark },
  { id: 4, name: 'Tech Cooperative', icon: Cpu },
];

const QUORUM_REQUIRED = 3; // 3-of-4 BFT threshold

export function FedimintExplorer() {
  const [offlineIds, setOfflineIds] = useState([]);

  const onlineCount = GUARDIANS.length - offlineIds.length;
  const quorumMet = onlineCount >= QUORUM_REQUIRED;

  const toggleGuardian = (id) => {
    setOfflineIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetGuardians = () => setOfflineIds([]);

  return (
    <div className={styles.container}>
      <Card variant="elevated" padding="large">
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <div className={styles.iconWrapper}>
              <Users size={24} />
            </div>
            <div>
              <h3 className={styles.title}>What is Fedimint?</h3>
              <p className={styles.subtitle}>
                A community custody federation using Byzantine Fault Tolerant (BFT) consensus — click guardians below to test fault tolerance
              </p>
            </div>
          </div>

          {offlineIds.length > 0 && (
            <Button
              variant="ghost"
              size="small"
              icon={<RotateCcw size={14} />}
              onClick={resetGuardians}
            >
              Reset
            </Button>
          )}
        </div>

        {/* Interactive Diagram */}
        <div className={styles.diagram}>
          {/* Users Section */}
          <div className={styles.diagramSection}>
            <div className={styles.diagramHeader}>
              <Users size={20} />
              <h4>Community Members</h4>
            </div>
            <div className={styles.userGroup}>
              {[1, 2, 3].map((i) => (
                <div key={i} className={styles.userBadge}>
                  <User size={22} />
                </div>
              ))}
            </div>
            <p className={styles.diagramLabel}>Deposit Bitcoin into the community federation</p>
          </div>

          <div className={styles.arrowDown}>
            <ArrowDown size={24} />
          </div>

          {/* Interactive Federation Section */}
          <div className={styles.diagramSection}>
            <div className={styles.diagramHeader}>
              <Shield size={20} />
              <h4>Federation ({QUORUM_REQUIRED}-of-{GUARDIANS.length} BFT Consensus)</h4>
              <Badge variant={quorumMet ? 'success' : 'error'} size="small">
                {onlineCount}/{GUARDIANS.length} Online — {quorumMet ? 'Operational' : 'Halted'}
              </Badge>
            </div>

            <p className={styles.interactiveHint}>
              Click any guardian to simulate it going offline:
            </p>

            <div className={styles.guardiansGrid}>
              {GUARDIANS.map((guardian) => {
                const Icon = guardian.icon;
                const isOffline = offlineIds.includes(guardian.id);
                return (
                  <button
                    key={guardian.id}
                    type="button"
                    onClick={() => toggleGuardian(guardian.id)}
                    aria-pressed={isOffline}
                    className={`${styles.guardian} ${isOffline ? styles.guardianOffline : styles.guardianOnline}`}
                  >
                    <div className={styles.guardianIcon}>
                      <Icon size={22} />
                    </div>
                    <div className={styles.guardianName}>{guardian.name}</div>
                    <span className={styles.guardianStatus}>
                      {isOffline ? 'Offline' : 'Online'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className={`${styles.federationExplainer} ${
                quorumMet ? styles.explainerOk : styles.explainerHalted
              }`}
            >
              <Lock size={16} />
              <span>
                {quorumMet
                  ? `Quorum met (${onlineCount} of ${GUARDIANS.length} online, need ${QUORUM_REQUIRED}). Withdrawals and eCash issuance continue normally.`
                  : `Quorum lost (${onlineCount} of ${GUARDIANS.length} online, need ${QUORUM_REQUIRED}). Funds remain safe—no minority can steal them—but operations pause until ${QUORUM_REQUIRED} guardians are back online.`}
              </span>
            </div>
          </div>

          <div className={styles.arrowDown}>
            <ArrowDown size={24} />
          </div>

          {/* eCash Section */}
          <div className={styles.diagramSection}>
            <div className={styles.diagramHeader}>
              <Coins size={20} />
              <h4>Blinded eCash Tokens</h4>
            </div>
            <div className={styles.ecashTokens}>
              {[1, 2, 3].map((i) => (
                <div key={i} className={styles.tokenBadge}>
                  <Coins size={20} />
                </div>
              ))}
            </div>
            <p className={styles.diagramLabel}>
              Private, instant transfers within the community (and over Lightning via gateways)
            </p>
          </div>
        </div>

        {/* Key Benefits */}
        <div className={styles.benefits}>
          <h4>Key Properties</h4>
          <div className={styles.benefitsList}>
            <div className={styles.benefit}>
              <CheckCircle size={20} />
              <div>
                <strong>Distributed Trust (BFT Quorum)</strong>
                <p>
                  BFT requires <code>m = n − ⌊(n−1)/3⌋</code> guardians (e.g., 3-of-4 tolerates 1
                  offline/faulty guardian; 5-of-7 tolerates 2). No single guardian can steal funds.
                </p>
              </div>
            </div>
            <div className={styles.benefit}>
              <CheckCircle size={20} />
              <div>
                <strong>Strong Privacy</strong>
                <p>Blind signatures ensure guardians cannot link your deposits to your spending</p>
              </div>
            </div>
            <div className={styles.benefit}>
              <CheckCircle size={20} />
              <div>
                <strong>Fault Tolerant</strong>
                <p>
                  A 4-guardian federation stays online if 1 guardian goes down; a 7-guardian
                  federation tolerates 2 offline
                </p>
              </div>
            </div>
            <div className={styles.benefit}>
              <CheckCircle size={20} />
              <div>
                <strong>Instant Community Transfers</strong>
                <p>Send eCash tokens instantly with near-zero fees inside your federation</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Comparison Card */}
      <Card variant="elevated" padding="large">
        <h3 className={styles.comparisonTitle}>
          <Building size={20} />
          Single Mint vs. Federated Mint
        </h3>

        <div className={styles.comparison}>
          <div className={styles.comparisonItem}>
            <div className={styles.comparisonHeader}>
              <Building size={24} className={styles.singleMint} />
              <h4>Single Mint (Cashu)</h4>
            </div>
            <ul>
              <li className={styles.negative}>
                <XCircle size={16} />
                <span>One party holds all backing funds</span>
              </li>
              <li className={styles.negative}>
                <XCircle size={16} />
                <span>Single point of failure</span>
              </li>
              <li className={styles.positive}>
                <CheckCircle size={16} />
                <span>Simple to deploy and use</span>
              </li>
              <li className={styles.positive}>
                <CheckCircle size={16} />
                <span>Strong privacy via blind signatures</span>
              </li>
              <li className={styles.warning}>
                <AlertTriangle size={16} />
                <span>Best for small amounts with trusted mints</span>
              </li>
            </ul>
          </div>

          <div className={styles.comparisonDivider}>
            <span>VS</span>
          </div>

          <div className={styles.comparisonItem}>
            <div className={styles.comparisonHeader}>
              <Users size={24} className={styles.federation} />
              <h4>Federated Mint (Fedimint)</h4>
            </div>
            <ul>
              <li className={styles.positive}>
                <CheckCircle size={16} />
                <span>Distributed BFT custody across guardians</span>
              </li>
              <li className={styles.positive}>
                <CheckCircle size={16} />
                <span>Resilient to individual guardian failures</span>
              </li>
              <li className={styles.positive}>
                <CheckCircle size={16} />
                <span>Community-managed custody</span>
              </li>
              <li className={styles.positive}>
                <CheckCircle size={16} />
                <span>Same blind-signature privacy</span>
              </li>
              <li className={styles.warning}>
                <AlertTriangle size={16} />
                <span>More complex setup; still requires trusting a quorum</span>
              </li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default FedimintExplorer;
