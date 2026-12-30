import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Menu, X, Sun, Moon, Search, ArrowRight, CornerDownLeft } from 'lucide-react';
import { useBlockHeight } from '../../hooks/useBlockHeight';
import { searchLessons, allLessons } from '../../data/lessonSearch';
import styles from './Header.module.css';

const QUICK_LESSONS = allLessons.slice(0, 6);

export function Header({ sidebarOpen, onToggleSidebar, theme, onToggleTheme }) {
  const { blockHeight, isLoading, error } = useBlockHeight(10000);
  const navigate = useNavigate();
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const statusRef = useRef(null);
  const searchInputRef = useRef(null);

  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length >= 2;
  const searchResults = hasQuery ? searchLessons(trimmedQuery) : [];
  const displayedItems = hasQuery
    ? searchResults
    : QUICK_LESSONS.map((lesson) => ({
        type: 'lesson',
        id: lesson.id,
        title: lesson.title,
        subtitle: lesson.sectionTitle,
        description: lesson.description,
        path: lesson.path,
      }));

  const getStatusContent = () => {
    if ((isLoading || error) && !blockHeight) {
      return {
        text: 'Testnet',
        dotClass: styles.statusDotYellow,
      };
    }

    return {
      text: `Block ${blockHeight.toLocaleString()}`,
      dotClass: styles.statusDot,
    };
  };

  const { text, dotClass } = getStatusContent();

  const handleStatusClick = () => {
    if (window.innerWidth <= 640) {
      setShowBlockModal((prev) => !prev);
    }
  };

  // Global Cmd+K / Ctrl+K / "/" shortcut for Spotlight search
  useEffect(() => {
    const handleGlobalKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen((prev) => !prev);
        return;
      }

      if (
        event.key === '/' &&
        !isSearchOpen &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) &&
        !document.activeElement?.isContentEditable
      ) {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isSearchOpen]);

  // Focus input & reset highlight when search opens
  useEffect(() => {
    if (isSearchOpen) {
      setActiveIndex(0);
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmedQuery]);

  // Close mobile block modal on outside click
  useEffect(() => {
    if (!showBlockModal) return;

    const handleClickOutside = (event) => {
      if (statusRef.current && !statusRef.current.contains(event.target)) {
        setShowBlockModal(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showBlockModal]);

  const closeSearch = () => {
    setIsSearchOpen(false);
    setQuery('');
    setActiveIndex(0);
  };

  const handleSearchSelect = (path) => {
    closeSearch();
    navigate(path);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSearch();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (displayedItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % displayedItems.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (displayedItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + displayedItems.length) % displayedItems.length);
      }
      return;
    }

    if (event.key === 'Enter' && displayedItems[activeIndex]) {
      event.preventDefault();
      handleSearchSelect(displayedItems[activeIndex].path);
    }
  };

  return (
    <>
      <header className={styles.header}>
        <div className={styles.topBar}>
          <div className={styles.left}>
            <button
              type="button"
              className={styles.menuButton}
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <Link to="/" className={styles.logoLink}>
              <div className={styles.logo}>
                <div className={styles.logoIcon}>
                  <Eye size={20} />
                </div>
                <span className={styles.logoTitle}>
                  <span className={styles.logoTitlePrefix}>The Bitcoin</span>
                  <span className={styles.logoTitleBrand}>
                    <span className={styles.logoOrange}>OP</span>tic
                  </span>
                </span>
              </div>
            </Link>
          </div>

          <div className={styles.right}>
            <button
              type="button"
              className={styles.searchTrigger}
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search knowledge base"
              aria-expanded={isSearchOpen}
            >
              <Search size={15} className={styles.searchTriggerIcon} />
              <span className={styles.searchTriggerLabel}>Search</span>
              <kbd className={styles.searchKbd}>⌘K</kbd>
            </button>

            <button
              type="button"
              className={styles.themeToggle}
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div ref={statusRef} className={styles.status} onClick={handleStatusClick}>
              <span className={dotClass} />
              <span className={styles.statusText}>{text}</span>

              <AnimatePresence>
                {showBlockModal && (
                  <motion.div
                    className={styles.blockModal}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                  >
                    <span className={styles.blockModalLabel}>Current Block</span>
                    <span className={styles.blockModalValue}>{text}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link to="/support" className={styles.supportButton}>
              <span className={styles.supportText}>Book a Call</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Apple Spotlight-style Command Palette */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            className={styles.spotlightBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={closeSearch}
          >
            <motion.div
              className={styles.spotlightDialog}
              role="dialog"
              aria-modal="true"
              aria-label="Search lessons and sections"
              initial={{ opacity: 0, scale: 0.98, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -8 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className={styles.spotlightInputRow}>
                <Search size={18} className={styles.spotlightIcon} />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  className={styles.spotlightInput}
                  placeholder="Search lessons, concepts, or topics…"
                  aria-label="Search lessons, concepts, or topics"
                />
                <button
                  type="button"
                  className={styles.spotlightEsc}
                  onClick={closeSearch}
                  aria-label="Close search"
                >
                  ESC
                </button>
              </div>

              <div className={styles.spotlightBody}>
                <div className={styles.spotlightSectionLabel}>
                  {hasQuery ? 'Results' : 'Popular Lessons'}
                </div>

                {displayedItems.length > 0 ? (
                  <div className={styles.spotlightList} role="listbox">
                    {displayedItems.map((result, index) => {
                      const isActive = index === activeIndex;
                      return (
                        <button
                          key={result.id}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          className={`${styles.spotlightItem} ${isActive ? styles.spotlightItemActive : ''}`}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => handleSearchSelect(result.path)}
                        >
                          <div className={styles.spotlightItemMain}>
                            <span className={styles.spotlightItemTitle}>
                              {result.type === 'section'
                                ? `${result.subtitle} — ${result.title}`
                                : result.title}
                            </span>
                            <span className={styles.spotlightItemMeta}>
                              {result.type === 'section'
                                ? `Section · ${result.description}`
                                : result.subtitle}
                            </span>
                          </div>
                          <ArrowRight size={14} className={styles.spotlightItemArrow} />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className={styles.spotlightEmpty}>
                    No lessons or sections matching &ldquo;{trimmedQuery}&rdquo;.
                  </div>
                )}
              </div>

              <div className={styles.spotlightFooter}>
                <span>
                  <kbd>↑</kbd> <kbd>↓</kbd> Navigate
                </span>
                <span>
                  <CornerDownLeft size={12} /> Open
                </span>
                <span>
                  <kbd>ESC</kbd> Close
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Header;
