import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import {
  DecisionReadout,
  getDefaultZookeeperSnapshot,
} from './components/DecisionReadout';
import { ZooAmbientBackdrop } from './components/ZooAmbientBackdrop';
import { ZookeeperHomeIntro } from './components/ZookeeperHomeIntro';
import { WhereIsZookeeperGame } from './game/WhereIsZookeeperGame';
import { shouldSkipIntroFromSearch } from './lib/zooHomeIntroRules';
import {
  resolvePlayViewportLayout,
  type PlayViewportLayout,
} from './lib/zooRaceRules';
import type { DecisionSnapshot } from './types/decisions';

type ThemeMode = 'auto' | 'dark' | 'light';
type AppView = 'home' | 'playing';

function getInitialView(): AppView {
  if (typeof window === 'undefined') {
    return 'home';
  }
  return shouldSkipIntroFromSearch(window.location.search) ? 'playing' : 'home';
}

function getInitialThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = localStorage.getItem('gm3_theme_mode');
    if (saved === 'dark' || saved === 'light' || saved === 'auto') {
      return saved;
    }
  } catch {
    // Ignore storage errors in sandboxed iframes
  }
  return 'auto';
}

function getCurrentPlayViewportLayout(): PlayViewportLayout {
  if (typeof window === 'undefined') {
    return resolvePlayViewportLayout(1440, 900);
  }
  return resolvePlayViewportLayout(window.innerWidth, window.innerHeight);
}

export function App() {
  const [view, setView] = useState<AppView>(getInitialView);
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
  const [playLayout, setPlayLayout] = useState<PlayViewportLayout>(
    getCurrentPlayViewportLayout,
  );
  const [snapshot, setSnapshot] = useState<DecisionSnapshot>(
    getDefaultZookeeperSnapshot,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => {
      const next = resolvePlayViewportLayout(
        window.innerWidth,
        window.innerHeight,
      );
      setPlayLayout((prev) =>
        prev.tier === next.tier &&
        prev.maxWidthPx === next.maxWidthPx &&
        prev.portraitSizePx === next.portraitSizePx
          ? prev
          : next,
      );
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (view === 'home' && typeof document !== 'undefined' && document.body) {
      document.body.dataset.state = 'title';
    }
  }, [view]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const resolved =
        themeMode === 'auto' ? (media.matches ? 'dark' : 'light') : themeMode;
      document.documentElement.setAttribute('data-theme', resolved);
      if (document.body) {
        document.body.setAttribute('data-theme', resolved);
      }
    };
    applyTheme();

    try {
      localStorage.setItem('gm3_theme_mode', themeMode);
    } catch {
      // Ignore storage errors
    }

    if (themeMode === 'auto') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [themeMode]);

  const handleDecisionUpdate = useCallback((nextSnapshot: DecisionSnapshot) => {
    setSnapshot(nextSnapshot);
  }, []);

  const cycleThemeMode = () => {
    setThemeMode((prev) => {
      if (prev === 'auto') return 'dark';
      if (prev === 'dark') return 'light';
      return 'auto';
    });
  };

  const themeIcon =
    themeMode === 'auto'
      ? 'brightness_auto'
      : themeMode === 'dark'
        ? 'dark_mode'
        : 'light_mode';
  const themeAriaLabel =
    themeMode === 'auto'
      ? 'Theme: Auto (system)'
      : themeMode === 'dark'
        ? 'Theme: Dark'
        : 'Theme: Light';

  const playStyle =
    view === 'playing'
      ? ({ '--play-max-width': `${playLayout.maxWidthPx}px` } as CSSProperties)
      : undefined;

  return (
    <>
      <ZooAmbientBackdrop />
      <header
        className={`studio-header ${view === 'home' ? 'is-home' : ''}`}
        data-play-tier={view === 'playing' ? playLayout.tier : undefined}
        style={playStyle}
      >
        <div className="top-bar-inner">
          {view === 'playing' && (
            <h1 className="brand-title">Find the zoo keeper</h1>
          )}

          <div className="top-bar-right">
            {view === 'playing' && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setView('home')}
                data-testid="back-to-home-btn"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_back
                </span>
                <span>Overview</span>
              </button>
            )}

            <button
              id="theme-toggle-btn"
              type="button"
              className="btn-icon"
              onClick={cycleThemeMode}
              aria-label={themeAriaLabel}
              title={themeAriaLabel}
              data-theme-mode={themeMode}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {themeIcon}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={`studio-main ${view === 'home' ? 'is-home' : ''}`}
        data-play-tier={view === 'playing' ? playLayout.tier : undefined}
        style={playStyle}
      >
        {view === 'home' ? (
          <div className="intro-shell">
            <ZookeeperHomeIntro onStart={() => setView('playing')} />
          </div>
        ) : (
          <div className="studio-grid">
            <section
              className="card stage-card"
              aria-label="Game stage"
              data-testid="game-stage-card"
            >
              <WhereIsZookeeperGame
                onDecisionUpdate={handleDecisionUpdate}
                portraitSizePx={playLayout.portraitSizePx}
              />
            </section>

            <aside
              className="card readout-card"
              aria-label="Decision probabilities"
              data-testid="decision-readout-card"
            >
              <DecisionReadout snapshot={snapshot} />
            </aside>
          </div>
        )}
      </main>
    </>
  );
}

export default App;
