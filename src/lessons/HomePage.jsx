import { Link } from "react-router-dom";
import { ArrowRight, ChevronRight } from "lucide-react";
import { lessonSections } from "../data/lessonSearch";
import { NewsletterSection } from "../components/newsletter/NewsletterSection";
import { ConnectSection } from "../components/common/ConnectSection";
import styles from "./HomePage.module.css";

const PILLAR_DESCRIPTIONS = {
  fundamentals: "Keys, wallets, backups, and how Bitcoin transactions move.",
  "advanced-custody": "UTXO hygiene, on-chain privacy, and multi-signature security.",
  protocol: "Proof-of-work mining, blocks, peer-to-peer consensus, and full nodes.",
  layer2: "Instant Lightning payments, Liquid sidechain, and Chaumian eCash.",
};

export function HomePage() {
  return (
    <div className={styles.container}>
      {/* Open Apple-style Hero */}
      <section className={styles.hero}>
        <p className={styles.heroEyebrow}>Interactive Bitcoin Knowledge Base</p>
        <h1 className={styles.heroTitle}>
          The Bitcoin <span className={styles.heroHighlight}>OP</span>tic
        </h1>
        <p className={styles.heroText}>
          See Bitcoin clearly through interactive visualizations. Explore 14
          structured lessons on self-custody, privacy, protocol mechanics, and
          Layer 2—completely free.
        </p>
        <div className={styles.heroActions}>
          <Link to="/lessons/what-is-bitcoin" className={styles.heroPrimaryCta}>
            <span>Start Learning</span>
            <ArrowRight size={17} />
          </Link>
          <Link to="/resources" className={styles.heroSecondaryCta}>
            <span>Explore Resources</span>
          </Link>
        </div>
      </section>

      {/* 4-Pillar Knowledge Base Grid */}
      <section className={styles.curriculumSection} aria-labelledby="curriculum-heading">
        <div className={styles.sectionHeader}>
          <h2 id="curriculum-heading" className={styles.sectionHeading}>
            Explore the Curriculum
          </h2>
          <p className={styles.sectionSubheading}>
            Start from the fundamentals or jump directly to any topic.
          </p>
        </div>

        <div className={styles.pillarGrid}>
          {lessonSections.map((group) => (
            <div key={group.id} className={styles.pillarCard}>
              <div className={styles.pillarHeader}>
                <h3 className={styles.pillarTitle}>{group.title}</h3>
                <span className={styles.pillarCount}>
                  {group.lessons.length} lessons
                </span>
              </div>
              <p className={styles.pillarDesc}>
                {PILLAR_DESCRIPTIONS[group.id]}
              </p>
              <ul className={styles.pillarLessons}>
                {group.lessons.map((lesson) => {
                  const Icon = lesson.icon;
                  return (
                    <li key={lesson.id}>
                      <Link to={lesson.path} className={styles.pillarLessonLink}>
                        <span className={styles.pillarLessonIcon}>
                          <Icon size={15} />
                        </span>
                        <span className={styles.pillarLessonTitle}>
                          {lesson.title}
                        </span>
                        <ChevronRight size={14} className={styles.pillarLessonArrow} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Shared Newsletter Section */}
      <NewsletterSection />

      {/* 1-on-1 Mentoring Section */}
      <section
        className={styles.mentorSection}
        aria-labelledby="mentor-heading"
      >
        <div className={styles.mentorCopy}>
          <p className={styles.mentorEyebrow}>Work with me 1-on-1</p>
          <h2 id="mentor-heading" className={styles.mentorTitle}>
            Gain confidence on your path to financial sovereignty.
          </h2>
          <p className={styles.mentorText}>
            I&apos;ve been fascinated with bitcoin for over a decade and built
            The Bitcoin OPtic as my way of giving back to the community. If you
            are interested in self-custody then book a call with me and get
            started on your journey to financial sovereignty.
          </p>
          <div
            className={styles.mentorTopics}
            aria-label="Topics Edward helps with"
          >
            <span>Self-custody</span>
            <span>Privacy</span>
            <span>Inheritance</span>
          </div>
          <div className={styles.mentorCta}>
            <a
              href="https://calendar.proton.me/bookings#hAO6Yxm96KHGyHF8Be-K3A1mMjE-jIMnG2MgNj8UnDg="
              target="_blank"
              rel="noopener noreferrer"
              className={styles.mentorButtonLink}
            >
              <span>Book Your Free Session</span>
              <ArrowRight size={17} />
            </a>
            <p className={styles.mentorCtaSubtext}>
              15-minute call &middot; No commitment &middot; 100% free
            </p>
          </div>
        </div>

        <aside className={styles.mentorCard} aria-label="About Edward">
          <div className={styles.mentorImageFrame}>
            <img
              src="/bio.jpg"
              alt="Edward, your Bitcoin mentor"
              className={styles.mentorImage}
            />
          </div>
          <div>
            <div className={styles.mentorIdentityRow}>
              <div>
                <p className={styles.mentorCardEyebrow}>Your Mentor</p>
                <h3 className={styles.mentorName}>Edward</h3>
              </div>
              <a
                href="https://btcmentor.io/mentor/edward-cafarella"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.mentorBrand}
                aria-label="View Edward on BTC Mentor"
              >
                <img
                  src="/btcmentor-logo.png"
                  alt="BTC Mentor"
                  className={styles.mentorBrandLogo}
                />
              </a>
            </div>
            <p className={styles.mentorBio}>
              Bitcoin educator focused on self-custody, privacy, inheritance
              planning, and all of the latest freedom tech.
            </p>
          </div>
        </aside>
      </section>

      {/* Shared Connect Footer */}
      <ConnectSection />
    </div>
  );
}

export default HomePage;
