import { useState, useEffect, useMemo, lazy, Suspense, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { TOPICS_META, ALL_QUESTION_IDS, loadTopicData } from './data';
import { loadStudyGuide } from './data/study';
import {
  loadProgress,
  saveQuestionResult,
  clearProgress,
  getStoredScheme,
  setStoredScheme,
  syncMetaColorScheme,
} from './utils/storage';
import Header from './components/Header';
import TopicMenu from './components/TopicMenu';
import TopicView from './components/TopicView';
import QuestionWorkspace from './components/QuestionWorkspace';
import QuickQuizSetup from './components/QuickQuizSetup';
import QuickQuizView from './components/QuickQuizView';

const FreePlayground = lazy(() => import('./components/FreePlayground'));

function parseHash() {
  if (typeof window === 'undefined') return { view: 'menu' };
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === 'menu') return { view: 'menu' };
  if (raw === 'free') return { view: 'free' };
  if (raw === 'quick-quiz') return { view: 'quick-setup' };
  const parts = raw.split('/').map(decodeURIComponent);
  if (parts[0] === 'topic' && parts[1]) {
    return { view: 'topic', topicId: parts[1], themeId: parts[2] || null };
  }
  if (parts[0] === 'question' && parts[1] && parts[2] && parts[3]) {
    return { view: 'question', topicId: parts[1], themeId: parts[2], questionId: parts[3] };
  }
  return { view: 'menu' };
}

function buildHash(view, topicId, themeId, questionId) {
  if (view === 'free') return '#free';
  if (view === 'quick-setup' || view === 'quick-quiz') return '#quick-quiz';
  if (view === 'topic' && topicId) {
    return themeId
      ? `#topic/${encodeURIComponent(topicId)}/${encodeURIComponent(themeId)}`
      : `#topic/${encodeURIComponent(topicId)}`;
  }
  if (view === 'question' && topicId && themeId && questionId) {
    return `#question/${encodeURIComponent(topicId)}/${encodeURIComponent(themeId)}/${encodeURIComponent(questionId)}`;
  }
  return '#menu';
}

export default function App() {
  const initialRoute = useMemo(() => parseHash(), []);
  const [view, setView] = useState(initialRoute.view);
  const [previousView, setPreviousView] = useState('menu');
  const [selectedTopicId, setSelectedTopicId] = useState(
    initialRoute.topicId || TOPICS_META[0].topicId,
  );
  const [selectedThemeId, setSelectedThemeId] = useState(initialRoute.themeId || null);
  const [selectedQuestionId, setSelectedQuestionId] = useState(
    initialRoute.questionId || null,
  );
  const [loadedTopic, setLoadedTopic] = useState(null);
  const [isLoadingTopic, setIsLoadingTopic] = useState(false);
  const [studyGuide, setStudyGuide] = useState(null);
  const [isLoadingStudy, setIsLoadingStudy] = useState(false);
  const [quickQuiz, setQuickQuiz] = useState(null);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);

  const [progress, setProgress] = useState(() => loadProgress());
  const [compilerMode, setCompilerMode] = useState('cloud');

  const [schemeOverride, setSchemeOverride] = useState(() => getStoredScheme());
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  // Load chapter JSON & optional study guide dynamically when viewing a topic or question
  useEffect(() => {
    if (view !== 'topic' && view !== 'question') return;
    let cancelled = false;
    setIsLoadingTopic(true);
    setIsLoadingStudy(true);
    loadTopicData(selectedTopicId)
      .then((data) => {
        if (!cancelled) {
          setLoadedTopic(data);
          if (!selectedThemeId && data.themes.length > 0) {
            setSelectedThemeId(data.themes[0].themeId);
          }
          setIsLoadingTopic(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoadingTopic(false);
      });
    loadStudyGuide(selectedTopicId)
      .then((guide) => {
        if (!cancelled) {
          setStudyGuide(guide);
          setIsLoadingStudy(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStudyGuide(null);
          setIsLoadingStudy(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [view, selectedTopicId]);

  // Sync URL hash
  useEffect(() => {
    const nextHash = buildHash(view, selectedTopicId, selectedThemeId, selectedQuestionId);
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [view, selectedTopicId, selectedThemeId, selectedQuestionId]);

  // Listen to browser back/forward hashchange
  useEffect(() => {
    const onHashChange = () => {
      const route = parseHash();
      setView(route.view);
      if (route.topicId) setSelectedTopicId(route.topicId);
      if (route.themeId !== undefined) setSelectedThemeId(route.themeId);
      if (route.questionId !== undefined) setSelectedQuestionId(route.questionId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Color scheme & cross-tab storage sync
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);

    const onStorage = (e) => {
      if (e.key === 'ocp-color-scheme') {
        const val = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null;
        setSchemeOverride(val);
        syncMetaColorScheme(val);
      } else if (e.key === 'ocp-java17-progress-v1') {
        setProgress(loadProgress());
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const isDarkRendered = schemeOverride ? schemeOverride === 'dark' : systemDark;

  const handleToggleTheme = () => {
    const target = isDarkRendered ? 'light' : 'dark';
    const next = target === (systemDark ? 'dark' : 'light') ? null : target;
    setSchemeOverride(next);
    setStoredScheme(next);
  };

  const totalQuestions = useMemo(
    () => TOPICS_META.reduce((acc, t) => acc + t.questionCount, 0),
    [],
  );

  // Filter progress against current valid question IDs so orphaned keys never inflate count
  const correctCount = useMemo(
    () =>
      Object.entries(progress).filter(
        ([id, r]) => ALL_QUESTION_IDS.has(id) && r?.isCorrect,
      ).length,
    [progress],
  );

  const activeTopic =
    loadedTopic && loadedTopic.topicId === selectedTopicId ? loadedTopic : null;
  const activeTheme = activeTopic
    ? activeTopic.themes.find((th) => th.themeId === selectedThemeId) ?? activeTopic.themes[0]
    : null;
  const activeQuestionIdx = activeTheme
    ? activeTheme.questions.findIndex((q) => q.id === selectedQuestionId)
    : -1;
  const activeQuestion =
    activeTheme && activeQuestionIdx >= 0
      ? activeTheme.questions[activeQuestionIdx]
      : activeTheme?.questions[0] ?? null;

  // Dynamic document.title per view
  useEffect(() => {
    if (view === 'free') {
      document.title = 'Compilador Libre | Java 17 OCP Lab';
    } else if (view === 'quick-setup' || view === 'quick-quiz') {
      document.title = 'Test Rápido | Java 17 OCP Lab';
    } else if (view === 'question' && activeQuestion && activeTopic) {
      document.title = `${activeQuestion.title} · ${activeTopic.title} | Java 17 OCP Lab`;
    } else if (view === 'topic' && activeTopic) {
      document.title = `${activeTopic.title} | Java 17 OCP Lab`;
    } else {
      document.title = 'Java 17 OCP Lab (1Z0-829)';
    }
  }, [view, activeTopic, activeQuestion]);

  const navigateWithTransition = useCallback((updater, focusHeadingId) => {
    const runFocus = () => {
      if (focusHeadingId) {
        requestAnimationFrame(() => {
          document.getElementById(focusHeadingId)?.focus({ preventScroll: true });
        });
      }
    };

    if (!document.startViewTransition) {
      updater();
      runFocus();
      return;
    }

    const transition = document.startViewTransition(() => {
      flushSync(updater);
    });
    transition.finished.finally(runFocus);
  }, []);

  const handleSelectTopic = (topicId) => {
    navigateWithTransition(() => {
      setSelectedTopicId(topicId);
      setSelectedThemeId(null);
      setSelectedQuestionId(null);
      setView('topic');
    }, 'topic-heading');
  };

  const handleSelectQuestion = (questionId, themeIdOverride) => {
    navigateWithTransition(() => {
      if (themeIdOverride) {
        setSelectedThemeId(themeIdOverride);
      }
      setSelectedQuestionId(questionId);
      setView('question');
    }, 'workspace-heading');
  };

  const handleSubmitAnswer = (questionId, selected, isCorrect) => {
    setProgress(saveQuestionResult(questionId, selected, isCorrect));
  };

  const handlePrevQuestion = () => {
    if (!activeTheme || activeQuestionIdx <= 0) return;
    navigateWithTransition(() => {
      setSelectedQuestionId(activeTheme.questions[activeQuestionIdx - 1].id);
    }, 'workspace-heading');
  };

  const handleNextQuestion = () => {
    if (!activeTheme) return;
    const nextIdx = activeQuestionIdx + 1;
    if (nextIdx < activeTheme.questions.length) {
      navigateWithTransition(() => {
        setSelectedQuestionId(activeTheme.questions[nextIdx].id);
      }, 'workspace-heading');
    }
  };

  const handleOpenFreePlayground = () => {
    navigateWithTransition(() => {
      if (view !== 'free') {
        setPreviousView(view);
      }
      setView('free');
    }, 'free-heading');
  };

  const handleBackFromFree = () => {
    const targetView =
      previousView === 'question' ||
      previousView === 'topic' ||
      previousView === 'quick-setup' ||
      previousView === 'quick-quiz'
        ? previousView
        : 'menu';
    const focusId =
      targetView === 'question' || targetView === 'quick-quiz'
        ? 'workspace-heading'
        : targetView === 'quick-setup'
          ? 'quick-setup-heading'
          : targetView === 'topic'
            ? 'topic-heading'
            : 'menu-heading';
    navigateWithTransition(() => {
      setView(targetView);
    }, focusId);
  };

  const handleOpenQuickQuiz = () => {
    navigateWithTransition(() => {
      setView('quick-setup');
    }, 'quick-setup-heading');
  };

  const handleStartQuickQuiz = async ({ count, includeApproved, topicIds }) => {
    const topicSet = new Set(topicIds);
    const pool = [];
    for (const topic of TOPICS_META) {
      if (!topicSet.has(topic.topicId)) continue;
      for (const questionId of topic.questionIds) {
        if (includeApproved || !progress[questionId]?.isCorrect) {
          pool.push({ topicId: topic.topicId, questionId });
        }
      }
    }

    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const picked = pool.slice(0, count);
    if (picked.length === 0) return;

    setIsLoadingQuiz(true);
    try {
      const uniqueTopicIds = Array.from(new Set(picked.map((p) => p.topicId)));
      const loadedTopics = await Promise.all(uniqueTopicIds.map((id) => loadTopicData(id)));
      const topicMap = new Map(loadedTopics.map((t) => [t.topicId, t]));

      const items = [];
      for (const { topicId, questionId } of picked) {
        const topicObj = topicMap.get(topicId);
        if (!topicObj) continue;
        for (const theme of topicObj.themes) {
          const found = theme.questions.find((q) => q.id === questionId);
          if (found) {
            items.push({
              topicId: topicObj.topicId,
              topicTitle: topicObj.title,
              themeId: theme.themeId,
              themeTitle: theme.title,
              question: found,
            });
            break;
          }
        }
      }

      if (items.length > 0) {
        navigateWithTransition(() => {
          setQuickQuiz({
            items,
            currentIndex: 0,
            sessionAnswers: {},
            finished: false,
          });
          setView('quick-quiz');
        }, 'workspace-heading');
      }
    } finally {
      setIsLoadingQuiz(false);
    }
  };

  const handleQuickSubmitAnswer = (questionId, selected, isCorrect) => {
    setProgress(saveQuestionResult(questionId, selected, isCorrect));
    setQuickQuiz((prev) =>
      prev
        ? {
            ...prev,
            sessionAnswers: {
              ...prev.sessionAnswers,
              [questionId]: { selected, isCorrect },
            },
          }
        : prev,
    );
  };

  return (
    <div className="app-shell">
      <Header
        totalQuestions={totalQuestions}
        correctCount={correctCount}
        isDarkRendered={isDarkRendered}
        compilerMode={compilerMode}
        isFreeView={view === 'free'}
        onToggleTheme={handleToggleTheme}
        onChangeCompilerMode={setCompilerMode}
        onOpenFreePlayground={handleOpenFreePlayground}
        onGoHome={() =>
          navigateWithTransition(() => {
            setView('menu');
          }, 'menu-heading')
        }
      />

      <main id="main-content" className="app-main" tabIndex={-1}>
        {view === 'menu' && (
          <TopicMenu
            topicsMeta={TOPICS_META}
            progress={progress}
            onSelectTopic={handleSelectTopic}
            onOpenQuickQuiz={handleOpenQuickQuiz}
            onResetProgress={() => setProgress(clearProgress())}
          />
        )}

        {view === 'quick-setup' && (
          <QuickQuizSetup
            topicsMeta={TOPICS_META}
            progress={progress}
            isStarting={isLoadingQuiz}
            onBack={() =>
              navigateWithTransition(() => {
                setView('menu');
              }, 'menu-heading')
            }
            onStartQuiz={handleStartQuickQuiz}
          />
        )}

        {view === 'quick-quiz' && quickQuiz && (
          <QuickQuizView
            quiz={quickQuiz}
            compilerMode={compilerMode}
            onSubmitAnswer={handleQuickSubmitAnswer}
            onSelectIndex={(idx) =>
              navigateWithTransition(() => {
                setQuickQuiz((prev) => (prev ? { ...prev, currentIndex: idx } : prev));
              }, 'workspace-heading')
            }
            onFinish={() =>
              navigateWithTransition(() => {
                setQuickQuiz((prev) => (prev ? { ...prev, finished: true } : prev));
              }, 'quick-summary-heading')
            }
            onReviewQuestion={(idx) =>
              navigateWithTransition(() => {
                setQuickQuiz((prev) =>
                  prev ? { ...prev, finished: false, currentIndex: idx } : prev,
                );
              }, 'workspace-heading')
            }
            onNewQuiz={handleOpenQuickQuiz}
            onGoHome={() =>
              navigateWithTransition(() => {
                setView('menu');
              }, 'menu-heading')
            }
          />
        )}

        {(view === 'topic' || view === 'question') && isLoadingTopic && !activeTopic && (
          <p className="loading-state" role="status">
            Cargando preguntas del capítulo...
          </p>
        )}

        {view === 'topic' && activeTopic && activeTheme && (
          <TopicView
            topic={activeTopic}
            selectedThemeId={activeTheme.themeId}
            progress={progress}
            compilerMode={compilerMode}
            studyGuide={studyGuide?.topicId === activeTopic.topicId ? studyGuide : null}
            isLoadingStudy={isLoadingStudy}
            onBack={() =>
              navigateWithTransition(() => {
                setView('menu');
              }, 'menu-heading')
            }
            onSelectTheme={(themeId) => setSelectedThemeId(themeId)}
            onSelectQuestion={handleSelectQuestion}
          />
        )}

        {view === 'question' && activeTopic && activeTheme && activeQuestion && (
          <QuestionWorkspace
            topicTitle={activeTopic.title}
            themeTitle={activeTheme.title}
            question={activeQuestion}
            questionIndex={activeQuestionIdx >= 0 ? activeQuestionIdx : 0}
            totalInTheme={activeTheme.questions.length}
            savedResult={progress[activeQuestion.id]}
            hasPrevQuestion={activeQuestionIdx > 0}
            hasNextQuestion={
              activeQuestionIdx >= 0 && activeQuestionIdx + 1 < activeTheme.questions.length
            }
            compilerMode={compilerMode}
            onBack={() =>
              navigateWithTransition(() => {
                setView('topic');
              }, 'topic-heading')
            }
            onSubmitAnswer={handleSubmitAnswer}
            onPrevQuestion={handlePrevQuestion}
            onNextQuestion={handleNextQuestion}
          />
        )}

        {view === 'free' && (
          <Suspense
            fallback={
              <p className="loading-state" role="status">
                Cargando compilador libre...
              </p>
            }
          >
            <FreePlayground
              compilerMode={compilerMode}
              backLabel={
                previousView === 'question'
                  ? '← Volver a la pregunta'
                  : previousView === 'quick-quiz' || previousView === 'quick-setup'
                    ? '← Volver al Test Rápido'
                    : previousView === 'topic'
                      ? '← Volver al capítulo'
                      : '← Volver a Tópicos'
              }
              onBack={handleBackFromFree}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
}
