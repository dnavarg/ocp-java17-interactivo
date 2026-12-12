import { useState, useEffect, useMemo } from 'react';
import { TOPICS } from './data';
import {
  loadProgress,
  saveQuestionResult,
  clearProgress,
  getStoredScheme,
  setStoredScheme,
} from './utils/storage';
import Header from './components/Header';
import TopicMenu from './components/TopicMenu';
import TopicView from './components/TopicView';
import QuestionWorkspace from './components/QuestionWorkspace';
import FreePlayground from './components/FreePlayground';

export default function App() {
  const [view, setView] = useState('menu'); // 'menu' | 'topic' | 'question' | 'free'
  const [selectedTopicId, setSelectedTopicId] = useState(TOPICS[0].topicId);
  const [selectedThemeId, setSelectedThemeId] = useState(TOPICS[0].themes[0].themeId);
  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [progress, setProgress] = useState(() => loadProgress());
  const [compilerMode, setCompilerMode] = useState('cloud'); // 'cloud' | 'local'

  // Color scheme state (follows system preference unless overridden)
  const [schemeOverride, setSchemeOverride] = useState(() => getStoredScheme());
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);

    const onStorage = (e) => {
      if (e.key === 'ocp-color-scheme') {
        const val = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null;
        setSchemeOverride(val);
        setStoredScheme(val);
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
    () =>
      TOPICS.reduce(
        (acc, t) => acc + t.themes.reduce((sum, th) => sum + th.questions.length, 0),
        0,
      ),
    [],
  );

  const correctCount = useMemo(
    () => Object.values(progress).filter((r) => r.isCorrect).length,
    [progress],
  );

  const activeTopic = TOPICS.find((t) => t.topicId === selectedTopicId) ?? TOPICS[0];
  const activeTheme =
    activeTopic.themes.find((th) => th.themeId === selectedThemeId) ?? activeTopic.themes[0];
  const activeQuestionIdx = activeTheme.questions.findIndex(
    (q) => q.id === selectedQuestionId,
  );
  const activeQuestion =
    activeQuestionIdx >= 0 ? activeTheme.questions[activeQuestionIdx] : activeTheme.questions[0];

  const handleSelectTopic = (topicId) => {
    const topic = TOPICS.find((t) => t.topicId === topicId);
    setSelectedTopicId(topicId);
    if (topic && topic.themes.length > 0) {
      setSelectedThemeId(topic.themes[0].themeId);
    }
    setView('topic');
  };

  const handleSelectQuestion = (questionId) => {
    setSelectedQuestionId(questionId);
    setView('question');
  };

  const handleSubmitAnswer = (questionId, selected, isCorrect) => {
    setProgress(saveQuestionResult(questionId, selected, isCorrect));
  };

  const handleNextQuestion = () => {
    const nextIdx = activeQuestionIdx + 1;
    if (nextIdx < activeTheme.questions.length) {
      setSelectedQuestionId(activeTheme.questions[nextIdx].id);
    }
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
        onOpenFreePlayground={() => setView('free')}
        onGoHome={() => setView('menu')}
      />

      <main className="app-main">
        {view === 'menu' && (
          <TopicMenu
            topics={TOPICS}
            progress={progress}
            onSelectTopic={handleSelectTopic}
            onResetProgress={() => setProgress(clearProgress())}
          />
        )}

        {view === 'topic' && (
          <TopicView
            topic={activeTopic}
            selectedThemeId={activeTheme.themeId}
            progress={progress}
            onBack={() => setView('menu')}
            onSelectTheme={(themeId) => setSelectedThemeId(themeId)}
            onSelectQuestion={handleSelectQuestion}
          />
        )}

        {view === 'question' && activeQuestion && (
          <QuestionWorkspace
            topicTitle={activeTopic.title}
            themeTitle={activeTheme.title}
            question={activeQuestion}
            questionIndex={activeQuestionIdx >= 0 ? activeQuestionIdx : 0}
            totalInTheme={activeTheme.questions.length}
            savedResult={progress[activeQuestion.id]}
            hasNextQuestion={
              activeQuestionIdx >= 0 && activeQuestionIdx + 1 < activeTheme.questions.length
            }
            compilerMode={compilerMode}
            onBack={() => setView('topic')}
            onSubmitAnswer={handleSubmitAnswer}
            onNextQuestion={handleNextQuestion}
          />
        )}

        {view === 'free' && (
          <FreePlayground
            compilerMode={compilerMode}
            onBack={() => setView('menu')}
          />
        )}
      </main>
    </div>
  );
}
