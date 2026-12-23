const API_BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'learnplay_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(endpoint, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getStoredToken();
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      'Unable to reach the LearnPlay AI server. Please make sure the FastAPI backend is running on port 8000.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && auth && token) {
      window.dispatchEvent(new CustomEvent('learnplay:unauthorized'));
    }
    const detail = data?.detail;
    let message = 'Something went wrong. Please try again.';
    if (typeof detail === 'string') {
      message = detail;
    } else if (Array.isArray(detail) && detail.length > 0) {
      message = detail.map((err) => err.msg).join(' ');
    }
    throw new Error(message);
  }

  return data;
}

export const api = {
  // Auth
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: payload, auth: false }),
  getMe: () => apiRequest('/api/auth/me'),
  updateProfile: (payload) => apiRequest('/api/auth/profile', { method: 'PUT', body: payload }),
  changePassword: (payload) => apiRequest('/api/auth/change-password', { method: 'POST', body: payload }),

  // AI Assistant
  getAIStatus: () => apiRequest('/api/assistant/status', { auth: false }),
  explainConcept: (payload) => apiRequest('/api/assistant/explain', { method: 'POST', body: payload }),
  getAssistantHistory: () => apiRequest('/api/assistant/history'),
  deleteAssistantHistory: (id) => apiRequest(`/api/assistant/history/${id}`, { method: 'DELETE' }),

  // Quizzes
  generateQuiz: (payload) => apiRequest('/api/quizzes/generate', { method: 'POST', body: payload }),
  submitQuiz: (payload) => apiRequest('/api/quizzes/submit', { method: 'POST', body: payload }),
  getQuizHistory: () => apiRequest('/api/quizzes/history'),

  // Games
  getWordChallenges: () => apiRequest('/api/games/word-challenges', { auth: false }),
  getScienceQuestions: () => apiRequest('/api/games/science-questions', { auth: false }),
  submitGameScore: (payload) => apiRequest('/api/games/submit-score', { method: 'POST', body: payload }),
  getGameHistory: () => apiRequest('/api/games/history'),

  // Progress & Recommendations
  getDashboard: () => apiRequest('/api/progress/dashboard'),
  getAnalytics: () => apiRequest('/api/progress/analytics'),
  getRecommendations: () => apiRequest('/api/progress/recommendations'),
};
