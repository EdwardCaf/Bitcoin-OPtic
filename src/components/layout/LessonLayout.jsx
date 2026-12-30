import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { allLessons } from '../../data/lessonSearch';
import styles from './LessonLayout.module.css';

export function LessonLayout({
  children,
  lessonId,
  title,
  description,
  icon: Icon,
  sections = [],
  currentSection = 0,
  onSectionChange,
  nextLesson,
  prevLesson,
}) {
  const navigate = useNavigate();
  const tabsRef = useRef(null);
  const [tabsOverflow, setTabsOverflow] = useState({ left: false, right: false });

  const lessonMeta = allLessons.find((lesson) => lesson.id === lessonId);
  const groupTitle = lessonMeta?.sectionTitle;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentSection]);

  useEffect(() => {
    const updateTabsOverflow = () => {
      const tabs = tabsRef.current;

      if (!tabs) {
        setTabsOverflow({ left: false, right: false });
        return;
      }

      const { scrollLeft, clientWidth, scrollWidth } = tabs;
      const maxScrollLeft = scrollWidth - clientWidth;

      setTabsOverflow({
        left: scrollLeft > 4,
        right: maxScrollLeft - scrollLeft > 4,
      });
    };

    updateTabsOverflow();

    const tabs = tabsRef.current;
    if (!tabs) {
      return undefined;
    }

    tabs.addEventListener('scroll', updateTabsOverflow, { passive: true });
    window.addEventListener('resize', updateTabsOverflow);

    return () => {
      tabs.removeEventListener('scroll', updateTabsOverflow);
      window.removeEventListener('resize', updateTabsOverflow);
    };
  }, [sections.length, currentSection]);

  const handlePrevious = () => {
    if (currentSection > 0) {
      onSectionChange(currentSection - 1);
    } else if (prevLesson) {
      navigate(prevLesson.path);
    }
  };

  const handleNext = () => {
    if (currentSection < sections.length - 1) {
      onSectionChange(currentSection + 1);
    } else if (nextLesson) {
      navigate(nextLesson.path);
    } else {
      navigate('/resources');
    }
  };

  const prevLabel =
    currentSection > 0
      ? sections[currentSection - 1]?.title
      : prevLesson?.title;
  const prevEyebrow = currentSection > 0 ? 'Previous Section' : 'Previous Lesson';

  const nextLabel =
    currentSection < sections.length - 1
      ? sections[currentSection + 1]?.title
      : nextLesson
        ? nextLesson.title
        : 'Bitcoin Resources';
  const nextEyebrow =
    currentSection < sections.length - 1
      ? 'Next Section'
      : nextLesson
        ? 'Next Lesson'
        : 'Continue Exploring';

  const canGoPrev = currentSection > 0 || Boolean(prevLesson);

  return (
    <div className={styles.layout}>
      {/* Natural-scrolling Article Header */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          {groupTitle && (
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              <Link to="/" className={styles.breadcrumbLink}>
                Knowledge Base
              </Link>
              <ChevronRight size={13} className={styles.breadcrumbSep} />
              <span className={styles.breadcrumbGroup}>{groupTitle}</span>
            </nav>
          )}

          <div className={styles.headerMain}>
            {Icon && (
              <div className={styles.headerIcon}>
                <Icon size={22} />
              </div>
            )}
            <div className={styles.headerText}>
              <h1 className={styles.title}>{title}</h1>
              <p className={styles.description}>{description}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Slim Sticky Frosted Section Tabs */}
      {sections.length > 1 && (
        <div className={styles.tabsBar}>
          <div className={styles.tabsShell}>
            <div ref={tabsRef} className={styles.tabs} role="tablist" aria-label="Lesson sections">
              {sections.map((section, index) => {
                const isActive = index === currentSection;
                return (
                  <button
                    key={section.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`${styles.tab} ${isActive ? styles.active : ''}`}
                    onClick={() => onSectionChange(index)}
                  >
                    <span className={styles.tabNumber}>{index + 1}</span>
                    <span className={styles.tabTitle}>{section.title}</span>
                  </button>
                );
              })}
            </div>

            {tabsOverflow.left && (
              <div className={`${styles.tabsOverflowIndicator} ${styles.left}`} aria-hidden="true">
                <ArrowLeft size={13} className={styles.tabsOverflowIcon} />
              </div>
            )}

            {tabsOverflow.right && (
              <div className={`${styles.tabsOverflowIndicator} ${styles.right}`} aria-hidden="true">
                <ArrowRight size={13} className={styles.tabsOverflowIcon} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={styles.main} key={currentSection}>
        {children}
      </main>

      {/* Apple Docs-style Pagination Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerMeta}>
            <span className={styles.sectionIndicator}>
              Section {currentSection + 1} of {sections.length}
            </span>
          </div>

          <div className={styles.paginationGrid}>
            {canGoPrev ? (
              <button
                type="button"
                className={`${styles.pageCard} ${styles.pageCardPrev}`}
                onClick={handlePrevious}
              >
                <span className={styles.pageCardEyebrow}>
                  <ArrowLeft size={14} />
                  {prevEyebrow}
                </span>
                <span className={styles.pageCardTitle}>{prevLabel}</span>
              </button>
            ) : (
              <div className={styles.pageCardSpacer} />
            )}

            <button
              type="button"
              className={`${styles.pageCard} ${styles.pageCardNext}`}
              onClick={handleNext}
            >
              <span className={styles.pageCardEyebrow}>
                {nextEyebrow}
                <ArrowRight size={14} />
              </span>
              <span className={styles.pageCardTitle}>{nextLabel}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LessonLayout;
