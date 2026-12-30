import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Lock,
  Key,
  Hash,
  ArrowRight,
  ArrowLeft,
  Clock,
  CheckCircle,
  XCircle,
  RotateCcw,
  ChevronRight
} from 'lucide-react';
import { Card, Button, Badge } from '../../common';
import styles from './HTLCDemo.module.css';

const PREIMAGE = 'secret123';
const HASH = 'a7f5bc...e3d2';

const HAPPY_STEPS = [
  {
    id: 0,
    title: 'Initial State',
    description:
      'Carol generates a secret preimage and sends Alice its SHA-256 hash in an invoice.',
    aliceState: 'waiting',
    bobState: 'waiting',
    carolState: 'has_preimage',
    abFlow: null,
    bcFlow: null,
  },
  {
    id: 1,
    title: 'Alice Locks HTLC with Bob (CLTV +80)',
    description:
      'Alice locks 0.01 BTC for Bob: Bob can claim it with the preimage, or Alice gets a refund after 80 blocks.',
    aliceState: 'locked',
    bobState: 'received_htlc',
    carolState: 'has_preimage',
    abFlow: { dir: 'forward', label: 'HTLC: 0.01 BTC (80 blks)' },
    bcFlow: null,
  },
  {
    id: 2,
    title: 'Bob Locks HTLC with Carol (CLTV +40)',
    description:
      'Bob locks 0.0099 BTC (keeping 0.0001 BTC fee) with a shorter 40-block timelock so he has time to claim from Alice.',
    aliceState: 'locked',
    bobState: 'locked',
    carolState: 'received_htlc',
    abFlow: { dir: 'forward', label: 'HTLC: 0.01 BTC (80 blks)' },
    bcFlow: { dir: 'forward', label: 'HTLC: 0.0099 BTC (40 blks)' },
  },
  {
    id: 3,
    title: 'Carol Reveals Preimage to Bob',
    description:
      'Carol reveals the preimage before the 40-block timeout to claim 0.0099 BTC from Bob.',
    aliceState: 'locked',
    bobState: 'learned_preimage',
    carolState: 'claimed',
    abFlow: { dir: 'forward', label: 'HTLC: 0.01 BTC (80 blks)' },
    bcFlow: { dir: 'backward', type: 'preimage', label: 'preimage' },
  },
  {
    id: 4,
    title: 'Bob Claims from Alice',
    description:
      'Bob forwards that same preimage back to Alice to claim 0.01 BTC. Every hop settles atomically!',
    aliceState: 'paid',
    bobState: 'claimed',
    carolState: 'claimed',
    abFlow: { dir: 'backward', type: 'preimage', label: 'preimage' },
    bcFlow: { dir: 'backward', type: 'preimage', label: 'settled' },
  },
];

const TIMEOUT_STEPS = [
  {
    id: 0,
    title: 'Initial State',
    description:
      'Carol creates an invoice hash, but will go offline before completing the payment.',
    aliceState: 'waiting',
    bobState: 'waiting',
    carolState: 'has_preimage',
    abFlow: null,
    bcFlow: null,
  },
  {
    id: 1,
    title: 'Alice Locks HTLC with Bob (CLTV +80)',
    description:
      'Alice locks 0.01 BTC with an 80-block timelock. If Bob never produces the preimage, Alice can reclaim it.',
    aliceState: 'locked',
    bobState: 'received_htlc',
    carolState: 'has_preimage',
    abFlow: { dir: 'forward', label: 'HTLC: 0.01 BTC (80 blks)' },
    bcFlow: null,
  },
  {
    id: 2,
    title: 'Bob Locks HTLC with Carol — Carol Disappears',
    description:
      'Bob forwards the HTLC with a shorter 40-block timelock, but Carol goes offline and never reveals the preimage.',
    aliceState: 'locked',
    bobState: 'locked',
    carolState: 'offline',
    abFlow: { dir: 'forward', label: 'HTLC: 0.01 BTC (80 blks)' },
    bcFlow: { dir: 'forward', label: 'HTLC: 0.0099 BTC (40 blks)' },
  },
  {
    id: 3,
    title: '40 Blocks Pass — Bob Reclaims Funds',
    description:
      'Because Bob set a shorter timelock (+40 vs +80), his HTLC with Carol expires first and his 0.0099 BTC is refunded safely.',
    aliceState: 'locked',
    bobState: 'refunded',
    carolState: 'offline',
    abFlow: { dir: 'forward', label: 'HTLC: 0.01 BTC (80 blks)' },
    bcFlow: { dir: 'backward', type: 'refund', label: 'CLTV expired → refund' },
  },
  {
    id: 4,
    title: '80 Blocks Pass — Alice Reclaims Funds',
    description:
      'Alice’s HTLC expires (or Bob cancels it cooperatively) and Alice gets her full 0.01 BTC back. Zero funds lost!',
    aliceState: 'refunded',
    bobState: 'refunded',
    carolState: 'offline',
    abFlow: { dir: 'backward', type: 'refund', label: 'CLTV expired → refund' },
    bcFlow: { dir: 'backward', type: 'refund', label: 'cancelled' },
  },
];

function getNodeState(state) {
  switch (state) {
    case 'has_preimage':
      return { icon: Key, tone: 'success', label: 'Has secret' };
    case 'waiting':
      return { icon: Clock, tone: 'muted', label: 'Waiting' };
    case 'locked':
      return { icon: Lock, tone: 'warning', label: 'Funds locked' };
    case 'received_htlc':
      return { icon: Lock, tone: 'info', label: 'Received HTLC' };
    case 'learned_preimage':
      return { icon: Key, tone: 'success', label: 'Learned secret' };
    case 'claimed':
      return { icon: CheckCircle, tone: 'success', label: 'Claimed!' };
    case 'paid':
      return { icon: CheckCircle, tone: 'success', label: 'Paid!' };
    case 'offline':
      return { icon: XCircle, tone: 'error', label: 'Offline' };
    case 'refunded':
      return { icon: RotateCcw, tone: 'info', label: 'Refunded' };
    default:
      return { icon: Clock, tone: 'muted', label: '' };
  }
}

export function HTLCDemo() {
  const [scenario, setScenario] = useState('happy');
  const [currentStep, setCurrentStep] = useState(0);

  const steps = scenario === 'happy' ? HAPPY_STEPS : TIMEOUT_STEPS;
  const step = steps[currentStep];
  const preimageRevealed = scenario === 'happy' && currentStep >= 3;

  const handleScenarioChange = (nextScenario) => {
    setScenario(nextScenario);
    setCurrentStep(0);
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const reset = () => {
    setCurrentStep(0);
  };

  const aliceNodeState = getNodeState(step.aliceState);
  const bobNodeState = getNodeState(step.bobState);
  const carolNodeState = getNodeState(step.carolState);

  const renderConnector = (flow) => {
    const isBackward = flow?.dir === 'backward';
    const isRefund = flow?.type === 'refund';
    const isPreimage = flow?.type === 'preimage';

    return (
      <div className={styles.arrow}>
        <div
          className={`${styles.arrowLine} ${
            flow
              ? isPreimage
                ? styles.preimageLine
                : isRefund
                  ? styles.refundLine
                  : styles.active
              : ''
          }`}
        >
          {flow && flow.dir === 'forward' && (
            <span className={styles.htlcLabel}>{flow.label}</span>
          )}
          {flow && isBackward && (
            <motion.span
              key={`${scenario}-${currentStep}-${flow.label}`}
              className={isRefund ? styles.refundFlow : styles.preimageFlow}
              initial={{ x: 36, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.35 }}
            >
              {isPreimage ? <Key size={12} /> : <Clock size={12} />}
              {flow.label}
            </motion.span>
          )}
        </div>
        {isBackward ? (
          <ArrowLeft
            size={20}
            className={isRefund ? styles.refundArrow : styles.preimageArrow}
          />
        ) : (
          <ArrowRight size={20} className={flow ? styles.activeArrow : ''} />
        )}
      </div>
    );
  };

  return (
    <div className={styles.container}>
      <Card variant="elevated" padding="large">
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <div className={styles.iconWrapper}>
              <Lock size={24} />
            </div>
            <div>
              <h3 className={styles.title}>Hash Time-Locked Contracts (HTLCs)</h3>
              <p className={styles.subtitle}>
                Explore both the hash-lock claim path and the time-lock refund safety net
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

        {/* Scenario Switcher */}
        <div className={styles.scenarioToggle} role="tablist" aria-label="HTLC Scenario">
          <button
            type="button"
            role="tab"
            aria-selected={scenario === 'happy'}
            className={`${styles.scenarioBtn} ${scenario === 'happy' ? styles.scenarioBtnActive : ''}`}
            onClick={() => handleScenarioChange('happy')}
          >
            <Key size={14} />
            <span>Hash-Lock: Happy Path</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scenario === 'timeout'}
            className={`${styles.scenarioBtn} ${scenario === 'timeout' ? styles.scenarioBtnActive : ''}`}
            onClick={() => handleScenarioChange('timeout')}
          >
            <Clock size={14} />
            <span>Time-Lock: Carol Offline (Refund)</span>
          </button>
        </div>

        {/* Hash/Preimage Display */}
        <div className={styles.cryptoDisplay}>
          <div className={styles.cryptoItem}>
            <Hash size={16} />
            <span className={styles.cryptoLabel}>Hash:</span>
            <code className={styles.cryptoValue}>{HASH}</code>
            <Badge variant="default" size="small">Public</Badge>
          </div>
          <div className={styles.cryptoItem}>
            <Key size={16} />
            <span className={styles.cryptoLabel}>Preimage:</span>
            <code className={`${styles.cryptoValue} ${preimageRevealed ? styles.revealed : styles.hidden}`}>
              {preimageRevealed ? PREIMAGE : '????????'}
            </code>
            <Badge
              variant={preimageRevealed ? 'success' : 'default'}
              size="small"
            >
              {preimageRevealed ? 'Revealed!' : 'Secret'}
            </Badge>
          </div>
        </div>

        {/* Clickable Step Progress */}
        <div className={styles.stepProgress}>
          {steps.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentStep(i)}
              aria-label={`Go to step ${i + 1}: ${s.title}`}
              aria-current={i === currentStep ? 'step' : undefined}
              className={`${styles.stepDot} ${i === currentStep ? styles.active : ''} ${i < currentStep ? styles.completed : ''}`}
            >
              {i < currentStep ? <CheckCircle size={16} /> : i + 1}
            </button>
          ))}
        </div>

        {/* Current Step Info */}
        <motion.div
          key={`${scenario}-${currentStep}`}
          className={styles.stepInfo}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Badge variant="primary">
            Step {currentStep + 1} of {steps.length}
          </Badge>
          <h4>{step.title}</h4>
          <p>{step.description}</p>
        </motion.div>

        {/* Three-Party Visualization */}
        <div className={styles.partyViz}>
          {/* Alice */}
          <div className={styles.party}>
            <div className={`${styles.avatar} ${styles.avatarAlice}`}>A</div>
            <span className={styles.partyName}>Alice</span>
            <span className={styles.partyRole}>Sender</span>
            <motion.div
              className={`${styles.stateIndicator} ${styles[`tone_${aliceNodeState.tone}`]}`}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              key={`alice-${step.aliceState}`}
            >
              <aliceNodeState.icon size={15} />
              <span>{aliceNodeState.label}</span>
            </motion.div>
          </div>

          {renderConnector(step.abFlow)}

          {/* Bob */}
          <div className={styles.party}>
            <div className={`${styles.avatar} ${styles.avatarBob}`}>B</div>
            <span className={styles.partyName}>Bob</span>
            <span className={styles.partyRole}>Router</span>
            <motion.div
              className={`${styles.stateIndicator} ${styles[`tone_${bobNodeState.tone}`]}`}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              key={`bob-${step.bobState}`}
            >
              <bobNodeState.icon size={15} />
              <span>{bobNodeState.label}</span>
            </motion.div>
          </div>

          {renderConnector(step.bcFlow)}

          {/* Carol */}
          <div className={styles.party}>
            <div className={`${styles.avatar} ${styles.avatarCarol}`}>C</div>
            <span className={styles.partyName}>Carol</span>
            <span className={styles.partyRole}>Receiver</span>
            <motion.div
              className={`${styles.stateIndicator} ${styles[`tone_${carolNodeState.tone}`]}`}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              key={`carol-${step.carolState}`}
            >
              <carolNodeState.icon size={15} />
              <span>{carolNodeState.label}</span>
            </motion.div>
          </div>
        </div>

        {/* Navigation */}
        <div className={styles.navigation}>
          <Button variant="secondary" onClick={prevStep} disabled={currentStep === 0}>
            Previous
          </Button>

          {currentStep < steps.length - 1 ? (
            <Button
              variant="primary"
              icon={<ChevronRight size={16} />}
              iconPosition="right"
              onClick={nextStep}
            >
              Next Step
            </Button>
          ) : (
            <Button variant="secondary" icon={<RotateCcw size={16} />} onClick={reset}>
              Replay
            </Button>
          )}
        </div>

        {/* Key Insight */}
        <div className={styles.insight}>
          <strong>Key Insight:</strong>{' '}
          {scenario === 'happy'
            ? 'The preimage flows backwards (Carol → Bob → Alice) while funds lock forward, ensuring every hop settles atomically.'
            : 'Staggered CLTV timelocks (+80 blocks for Alice→Bob, +40 for Bob→Carol) guarantee Bob can recover his funds before Alice’s refund window opens—nobody can be stuck or robbed.'}
        </div>
      </Card>
    </div>
  );
}

export default HTLCDemo;
