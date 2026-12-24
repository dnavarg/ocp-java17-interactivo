import { useState, useEffect, useMemo, lazy, Suspense, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import { TOPICS_META, ALL_QUESTION_IDS, loadTopicData } from './data';
import { loadStudyGuide, STUDY_AVAILABLE } from './data/study';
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
import ExamTopicsView from './components/ExamTopicsView';
import FocusModeView from './components/FocusModeView';

const FreePlayground = lazy(() => import('./components/FreePlayground'));

function safeDecode(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return null;
  }
}

function parseHash() {
  if (typeof window === 'undefined') return { view: 'menu' };
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === 'menu' || raw === 'main-content') return { view: 'menu' };
  if (raw === 'free') return { view: 'free' };
  if (raw === 'focus') return { view: 'focus' };
  if (raw === 'quick-quiz') return { view: 'quick-setup' };
  if (raw === 'examtopics') return { view: 'examtopics' };
  const parts = raw.split('/').map(safeDecode);
  if (parts.some((p) => p === null)) return { view: 'menu' };
  if (parts[0] === 'examtopics' && parts[1]) {
    return { view: 'examtopics-question', questionId: parts[1] };
  }
  if (parts[0] === 'topic' && parts[1]) {
    return { view: 'topic', topicId: parts[1], themeId: parts[2] || null };
  }
  if (parts[0] === 'question' && parts[1] && parts[2] && parts[3]) {
    return { view: 'question', topicId: parts[1], themeId: parts[2], questionId: parts[3] };
  }
  return { view: 'menu' };
}

function buildHash(view, topicId, themeId, questionId, examTopicsQuestionId) {
  if (view === 'free') return '#free';
  if (view === 'focus') return '#focus';
  if (view === 'quick-setup' || view === 'quick-quiz') return '#quick-quiz';
  if (view === 'examtopics') return '#examtopics';
  if (view === 'examtopics-question' && examTopicsQuestionId) {
    return `#examtopics/${encodeURIComponent(examTopicsQuestionId)}`;
  }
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
  const [topicLoadError, setTopicLoadError] = useState('');
  const [studyGuide, setStudyGuide] = useState(null);
  const [isLoadingStudy, setIsLoadingStudy] = useState(false);
  const [topicTab, setTopicTab] = useState(() =>
    STUDY_AVAILABLE.has(initialRoute.topicId || TOPICS_META[0].topicId) ? 'study' : 'practice',
  );
  const [topicStatusFilter, setTopicStatusFilter] = useState('all');
  const [quickQuiz, setQuickQuiz] = useState(null);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [quizLoadError, setQuizLoadError] = useState('');
  const [examTopicsItems, setExamTopicsItems] = useState(null);
  const [isLoadingExamTopics, setIsLoadingExamTopics] = useState(false);
  const [examTopicsError, setExamTopicsError] = useState('');
  const [examTopicsFilter, setExamTopicsFilter] = useState('all');
  const [examTopicsQuestionId, setExamTopicsQuestionId] = useState(
    initialRoute.view === 'examtopics-question' ? initialRoute.questionId : null,
  );
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [topicReturnView, setTopicReturnView] = useState('menu');
  const isPopStateRef = useRef(false);
  const hasInitializedHashRef = useRef(false);
  const quizReqRef = useRef(0);
  const viewRef = useRef(view);
  viewRef.current = view;

  const [progress, setProgress] = useState(() => loadProgress());
  const [compilerMode, setCompilerMode] = useState('cloud');

  const [schemeOverride, setSchemeOverride] = useState(() => getStoredScheme());
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  // Load chapter JSON & optional study guide dynamically only when topic changes or isn't cached
  useEffect(() => {
    if (view !== 'topic' && view !== 'question') return;
    let cancelled = false;

    if (loadedTopic?.topicId === selectedTopicId) {
      setTopicLoadError('');
      setIsLoadingTopic(false);
      if (!selectedThemeId && loadedTopic.themes.length > 0) {
        setSelectedThemeId(loadedTopic.themes[0].themeId);
      }
    } else {
      setIsLoadingTopic(true);
      setTopicLoadError('');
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
          if (!cancelled) {
            setLoadedTopic(null);
            setTopicLoadError(`No se pudo cargar el capítulo "${selectedTopicId}".`);
            setIsLoadingTopic(false);
          }
        });
    }

    if (studyGuide?.topicId !== selectedTopicId) {
      setIsLoadingStudy(true);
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
    } else {
      setIsLoadingStudy(false);
    }

    return () => {
      cancelled = true;
    };
  }, [view, selectedTopicId]);

  // Lazy-load all 50 ExamTopics 1Z0-829 questions only when entering the ExamTopics section
  useEffect(() => {
    if ((view !== 'examtopics' && view !== 'examtopics-question') || examTopicsItems) return;
    let cancelled = false;
    setIsLoadingExamTopics(true);
    setExamTopicsError('');

    const topicIds = TOPICS_META.filter((t) =>
      t.questionIds.some((id) => id.startsWith('ocp17-q')),
    ).map((t) => t.topicId);

    Promise.all(topicIds.map((id) => loadTopicData(id)))
      .then((topics) => {
        if (cancelled) return;
        const collected = [];
        for (const topicObj of topics) {
          for (const theme of topicObj.themes) {
            for (const q of theme.questions) {
              if (q.id.startsWith('ocp17-q')) {
                collected.push({
                  topicId: topicObj.topicId,
                  topicTitle: topicObj.title,
                  themeId: theme.themeId,
                  themeTitle: theme.title,
                  question: q,
                });
              }
            }
          }
        }
        collected.sort((a, b) => Number(a.question.id.slice(7)) - Number(b.question.id.slice(7)));
        setExamTopicsItems(collected);
        setIsLoadingExamTopics(false);
      })
      .catch(() => {
        if (!cancelled) {
          setExamTopicsError('No se pudieron cargar las preguntas de ExamTopics.');
          setIsLoadingExamTopics(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [view, examTopicsItems]);

  // Sync URL hash with browser history (pushState for user navigation, replaceState on initial mount / popstate)
  useEffect(() => {
    const nextHash = buildHash(
      view,
      selectedTopicId,
      selectedThemeId,
      selectedQuestionId,
      examTopicsQuestionId,
    );
    if (!hasInitializedHashRef.current) {
      hasInitializedHashRef.current = true;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
      return;
    }
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
  }, [view, selectedTopicId, selectedThemeId, selectedQuestionId, examTopicsQuestionId]);

  // Listen to browser back/forward hashchange / popstate
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#main-content') return;
      isPopStateRef.current = true;
      const route = parseHash();
      setView(route.view);
      if (route.topicId) setSelectedTopicId(route.topicId);
      if (route.themeId !== undefined) setSelectedThemeId(route.themeId);
      if (route.view === 'examtopics-question' && route.questionId) {
        setExamTopicsQuestionId(route.questionId);
      } else if (route.questionId !== undefined) {
        setSelectedQuestionId(route.questionId);
      }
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
  const safeQuestionIdx = activeQuestionIdx >= 0 ? activeQuestionIdx : 0;
  const activeQuestion =
    activeTheme && activeTheme.questions.length > 0
      ? activeTheme.questions[safeQuestionIdx]
      : null;

  const activeExamTopicsIdx = examTopicsItems
    ? examTopicsItems.findIndex((it) => it.question.id === examTopicsQuestionId)
    : -1;
  const safeExamTopicsIdx = activeExamTopicsIdx >= 0 ? activeExamTopicsIdx : 0;
  const activeExamTopicsItem =
    examTopicsItems && examTopicsItems.length > 0 ? examTopicsItems[safeExamTopicsIdx] : null;

  // Dynamic document.title per view
  useEffect(() => {
    if (view === 'free') {
      document.title = 'Compilador Libre | Java 17 OCP Lab';
    } else if (view === 'focus') {
      document.title = 'Modo Enfoque (66% → 80%+) | Java 17 OCP Lab';
    } else if (view === 'quick-setup' || view === 'quick-quiz') {
      document.title = 'Test Rápido | Java 17 OCP Lab';
    } else if (view === 'examtopics') {
      document.title = 'Banco ExamTopics 1Z0-829 | Java 17 OCP Lab';
    } else if (view === 'examtopics-question' && activeExamTopicsItem) {
      document.title = `${activeExamTopicsItem.question.title} · ExamTopics 1Z0-829 | Java 17 OCP Lab`;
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
      if (topicId !== selectedTopicId) {
        setTopicTab(STUDY_AVAILABLE.has(topicId) ? 'study' : 'practice');
        setTopicStatusFilter('all');
      }
      setSelectedLessonId(null);
      setTopicReturnView('menu');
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
    if (!activeTheme || safeQuestionIdx <= 0) return;
    navigateWithTransition(() => {
      setSelectedQuestionId(activeTheme.questions[safeQuestionIdx - 1].id);
    }, 'workspace-heading');
  };

  const handleNextQuestion = () => {
    if (!activeTheme) return;
    const nextIdx = safeQuestionIdx + 1;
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
      previousView === 'focus' ||
      previousView === 'quick-setup' ||
      previousView === 'quick-quiz' ||
      previousView === 'examtopics' ||
      previousView === 'examtopics-question'
        ? previousView
        : 'menu';
    const focusId =
      targetView === 'question' || targetView === 'quick-quiz' || targetView === 'examtopics-question'
        ? 'workspace-heading'
        : targetView === 'focus'
          ? 'focus-heading'
          : targetView === 'quick-setup'
            ? 'quick-setup-heading'
            : targetView === 'examtopics'
              ? 'examtopics-heading'
              : targetView === 'topic'
                ? 'topic-heading'
                : 'menu-heading';
    navigateWithTransition(() => {
      setView(targetView);
    }, focusId);
  };

  const handleOpenFocusMode = () => {
    quizReqRef.current += 1;
    setIsLoadingQuiz(false);
    setQuizLoadError('');
    navigateWithTransition(() => {
      setView('focus');
    }, 'focus-heading');
  };

  const handleOpenFocusLesson = (topicId, lessonId) => {
    navigateWithTransition(() => {
      setTopicTab('study');
      setTopicStatusFilter('all');
      setSelectedTopicId(topicId);
      setSelectedLessonId(lessonId);
      setTopicReturnView('focus');
      setSelectedThemeId(null);
      setSelectedQuestionId(null);
      setView('topic');
    }, 'topic-heading');
  };

  const handleStartFocusQuiz = async ({ questionIds, onlyPending, shuffle, maxCount, title }) => {
    let poolIds = onlyPending
      ? questionIds.filter((id) => !progress[id]?.isCorrect)
      : [...questionIds];
    if (poolIds.length === 0) return;

    if (shuffle) {
      for (let i = poolIds.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [poolIds[i], poolIds[j]] = [poolIds[j], poolIds[i]];
      }
    }
    if (maxCount && poolIds.length > maxCount) {
      poolIds = poolIds.slice(0, maxCount);
    }

    const idToTopic = new Map();
    for (const t of TOPICS_META) {
      for (const qid of t.questionIds) {
        idToTopic.set(qid, t.topicId);
      }
    }
    const uniqueTopicIds = Array.from(new Set(poolIds.map((id) => idToTopic.get(id)).filter(Boolean)));

    const reqId = ++quizReqRef.current;
    setIsLoadingQuiz(true);
    setQuizLoadError('');
    try {
      const loadedTopics = await Promise.all(uniqueTopicIds.map((id) => loadTopicData(id)));
      if (reqId !== quizReqRef.current || viewRef.current !== 'focus') return;

      const questionMap = new Map();
      for (const topicObj of loadedTopics) {
        for (const theme of topicObj.themes) {
          for (const q of theme.questions) {
            questionMap.set(q.id, {
              topicId: topicObj.topicId,
              topicTitle: topicObj.title,
              themeId: theme.themeId,
              themeTitle: theme.title,
              question: q,
            });
          }
        }
      }

      const items = poolIds.map((id) => questionMap.get(id)).filter(Boolean);
      if (items.length > 0) {
        navigateWithTransition(() => {
          setQuickQuiz({
            items,
            currentIndex: 0,
            sessionAnswers: {},
            finished: false,
            title: title || 'Modo Enfoque',
            returnView: 'focus',
          });
          setView('quick-quiz');
        }, 'workspace-heading');
      }
    } catch {
      if (reqId === quizReqRef.current) {
        setQuizLoadError('No se pudieron cargar las preguntas del Modo Enfoque. Intenta nuevamente.');
      }
    } finally {
      if (reqId === quizReqRef.current) {
        setIsLoadingQuiz(false);
      }
    }
  };

  const handleOpenExamTopics = () => {
    navigateWithTransition(() => {
      setView('examtopics');
    }, 'examtopics-heading');
  };

  const handleSelectExamTopicsQuestion = (questionId) => {
    navigateWithTransition(() => {
      setExamTopicsQuestionId(questionId);
      setView('examtopics-question');
    }, 'workspace-heading');
  };

  const handleStartExamTopicsSession = ({ onlyPending, shuffle }) => {
    if (!examTopicsItems || examTopicsItems.length === 0) return;
    const pool = onlyPending
      ? examTopicsItems.filter((it) => !progress[it.question.id]?.isCorrect)
      : [...examTopicsItems];
    if (pool.length === 0) return;

    if (shuffle) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    }

    navigateWithTransition(() => {
      setQuickQuiz({
        items: pool,
        currentIndex: 0,
        sessionAnswers: {},
        finished: false,
        title: 'ExamTopics 1Z0-829',
        returnView: 'examtopics',
      });
      setView('quick-quiz');
    }, 'workspace-heading');
  };

  const handleOpenQuickQuiz = () => {
    quizReqRef.current += 1;
    setIsLoadingQuiz(false);
    setQuizLoadError('');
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

    const reqId = ++quizReqRef.current;
    setIsLoadingQuiz(true);
    setQuizLoadError('');
    try {
      const uniqueTopicIds = Array.from(new Set(picked.map((p) => p.topicId)));
      const loadedTopics = await Promise.all(uniqueTopicIds.map((id) => loadTopicData(id)));
      if (reqId !== quizReqRef.current || viewRef.current !== 'quick-setup') return;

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
    } catch {
      if (reqId === quizReqRef.current) {
        setQuizLoadError('No se pudieron cargar las preguntas seleccionadas. Intenta nuevamente.');
      }
    } finally {
      if (reqId === quizReqRef.current) {
        setIsLoadingQuiz(false);
      }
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

  const handleQuickRetryAnswer = (questionId) => {
    setQuickQuiz((prev) => {
      if (!prev || !prev.sessionAnswers[questionId]) return prev;
      const nextSession = { ...prev.sessionAnswers };
      delete nextSession[questionId];
      return { ...prev, sessionAnswers: nextSession };
    });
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
            onOpenFocusMode={handleOpenFocusMode}
            onOpenQuickQuiz={handleOpenQuickQuiz}
            onOpenExamTopics={handleOpenExamTopics}
            onResetProgress={() => setProgress(clearProgress())}
          />
        )}

        {view === 'focus' && (
          <FocusModeView
            progress={progress}
            isStartingQuiz={isLoadingQuiz}
            quizError={quizLoadError}
            onBack={() =>
              navigateWithTransition(() => {
                quizReqRef.current += 1;
                setIsLoadingQuiz(false);
                setView('menu');
              }, 'menu-heading')
            }
            onOpenLesson={handleOpenFocusLesson}
            onStartFocusQuiz={handleStartFocusQuiz}
            onOpenExamTopics={handleOpenExamTopics}
          />
        )}

        {view === 'examtopics' && (
          <ExamTopicsView
            items={examTopicsItems}
            isLoading={isLoadingExamTopics}
            loadError={examTopicsError}
            progress={progress}
            statusFilter={examTopicsFilter}
            onStatusFilterChange={setExamTopicsFilter}
            onBack={() =>
              navigateWithTransition(() => {
                setView('menu');
              }, 'menu-heading')
            }
            onSelectQuestion={handleSelectExamTopicsQuestion}
            onStartQuizSession={handleStartExamTopicsSession}
          />
        )}

        {view === 'examtopics-question' && isLoadingExamTopics && !activeExamTopicsItem && (
          <p className="loading-state" role="status">
            Cargando pregunta de ExamTopics...
          </p>
        )}

        {view === 'examtopics-question' && activeExamTopicsItem && (
          <QuestionWorkspace
            topicTitle={activeExamTopicsItem.topicTitle}
            themeTitle="ExamTopics 1Z0-829"
            question={activeExamTopicsItem.question}
            questionIndex={safeExamTopicsIdx}
            totalInTheme={examTopicsItems.length}
            savedResult={progress[activeExamTopicsItem.question.id]}
            hasPrevQuestion={safeExamTopicsIdx > 0}
            hasNextQuestion={safeExamTopicsIdx + 1 < examTopicsItems.length}
            compilerMode={compilerMode}
            backLabel="← Volver a ExamTopics"
            onBack={handleOpenExamTopics}
            onSubmitAnswer={handleSubmitAnswer}
            onPrevQuestion={() => {
              if (safeExamTopicsIdx <= 0) return;
              navigateWithTransition(() => {
                setExamTopicsQuestionId(examTopicsItems[safeExamTopicsIdx - 1].question.id);
              }, 'workspace-heading');
            }}
            onNextQuestion={() => {
              const nextIdx = safeExamTopicsIdx + 1;
              if (nextIdx >= examTopicsItems.length) return;
              navigateWithTransition(() => {
                setExamTopicsQuestionId(examTopicsItems[nextIdx].question.id);
              }, 'workspace-heading');
            }}
          />
        )}

        {view === 'quick-setup' && (
          <QuickQuizSetup
            topicsMeta={TOPICS_META}
            progress={progress}
            isStarting={isLoadingQuiz}
            loadError={quizLoadError}
            onBack={() =>
              navigateWithTransition(() => {
                quizReqRef.current += 1;
                setIsLoadingQuiz(false);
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
            onRetryAnswer={handleQuickRetryAnswer}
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
            onNewQuiz={
              quickQuiz.returnView === 'focus'
                ? handleOpenFocusMode
                : quickQuiz.returnView === 'examtopics'
                  ? handleOpenExamTopics
                  : handleOpenQuickQuiz
            }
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

        {(view === 'topic' || view === 'question') && !isLoadingTopic && topicLoadError && !activeTopic && (
          <div className="error-fallback-card" role="alert">
            <h2>No se pudo abrir este capítulo</h2>
            <p>{topicLoadError}</p>
            <button
              type="button"
              className="btn-primary"
              onClick={() =>
                navigateWithTransition(() => {
                  setTopicLoadError('');
                  setView('menu');
                }, 'menu-heading')
              }
            >
              ← Volver al Menú Principal
            </button>
          </div>
        )}

        {view === 'topic' && activeTopic && activeTheme && (
          <TopicView
            topic={activeTopic}
            selectedThemeId={activeTheme.themeId}
            progress={progress}
            compilerMode={compilerMode}
            studyGuide={studyGuide?.topicId === activeTopic.topicId ? studyGuide : null}
            isLoadingStudy={isLoadingStudy}
            activeTab={topicTab}
            statusFilter={topicStatusFilter}
            initialLessonId={selectedLessonId}
            backLabel={topicReturnView === 'focus' ? '← Volver a Modo Enfoque' : '← Volver a Tópicos'}
            onTabChange={setTopicTab}
            onStatusFilterChange={setTopicStatusFilter}
            onBack={() =>
              navigateWithTransition(() => {
                setView(topicReturnView === 'focus' ? 'focus' : 'menu');
              }, topicReturnView === 'focus' ? 'focus-heading' : 'menu-heading')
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
            questionIndex={safeQuestionIdx}
            totalInTheme={activeTheme.questions.length}
            savedResult={progress[activeQuestion.id]}
            hasPrevQuestion={safeQuestionIdx > 0}
            hasNextQuestion={safeQuestionIdx + 1 < activeTheme.questions.length}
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
                    : previousView === 'examtopics' || previousView === 'examtopics-question'
                      ? '← Volver a ExamTopics'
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
