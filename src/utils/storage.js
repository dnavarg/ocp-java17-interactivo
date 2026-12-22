const PROGRESS_KEY = 'ocp-java17-progress-v1';
const THEME_KEY = 'ocp-color-scheme';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveQuestionResult(questionId, selected, isCorrect) {
  const current = loadProgress();
  const updated = {
    ...current,
    [questionId]: {
      selected,
      isCorrect,
      updatedAt: Date.now(),
    },
  };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return updated;
}

export function clearProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY);
  } catch {
    // Ignore
  }
  return {};
}

export function getStoredScheme() {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

export function syncMetaColorScheme(val) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = val === 'light' || val === 'dark' ? val : 'light dark';
  }
}

export function setStoredScheme(val) {
  try {
    if (val === 'light' || val === 'dark') {
      localStorage.setItem(THEME_KEY, val);
    } else {
      localStorage.removeItem(THEME_KEY);
    }
  } catch {
    // Ignore
  }
  syncMetaColorScheme(val);
}
