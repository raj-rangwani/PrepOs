import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navbar } from '../components/Navbar';
import api from '../api/axios';

// ─── Track & Style Presets ──────────────────────────────────────────────────
const TRACKS = [
  {
    id: 'mixed',
    label: 'Balanced SDE Loop',
    icon: '⚡',
    desc: 'DSA concepts, System Design, Core CS & Behavioural',
    color: '#6366f1',
  },
  {
    id: 'dsa',
    label: 'DSA & Algorithms',
    icon: '🧩',
    desc: 'Approaches, complexity trade-offs, invariants & edge cases',
    color: '#8b5cf6',
  },
  {
    id: 'system_design',
    label: 'System Design',
    icon: '🏗️',
    desc: 'HLD/LLD, caching, partitioning, queues & bottlenecks',
    color: '#06b6d4',
  },
  {
    id: 'core_cs',
    label: 'Core CS Subjects',
    icon: '⚙️',
    desc: 'OS concurrency, DBMS indexing/ACID, Networking & OOP',
    color: '#f59e0b',
  },
  {
    id: 'behavioral',
    label: 'Behavioural (STAR)',
    icon: '💬',
    desc: 'Ownership, conflict resolution, failure recovery & impact',
    color: '#10b981',
  },
  {
    id: 'resume_deep_dive',
    label: 'Resume Deep Dive',
    icon: '📄',
    desc: 'Architecture & technical depth on your own projects',
    color: '#ec4899',
  },
];

const ROLE_PRESETS = [
  'SDE-1 (Backend)',
  'Full-Stack Developer',
  'Frontend Engineer (React)',
  'FAANG SDE Intern',
  'SDE-2 (Distributed Systems)',
];

const COMPANY_STYLES = [
  'Product-Based / FAANG',
  'High-Growth Startup',
  'FinTech / Enterprise',
  'General Campus Placement',
];

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', color: '#10b981', hint: 'Foundational & warm-up' },
  { id: 'medium', label: 'Medium', color: '#f59e0b', hint: 'Standard SDE-1 bar' },
  { id: 'hard', label: 'Hard', color: '#ef4444', hint: 'Bar-raiser / deep trade-offs' },
];

const TRACK_TIPS = {
  dsa: ['Clarify constraints & edge cases before jumping in', 'State brute-force first, then optimize step-by-step', 'Explicitly state Time & Space complexity'],
  system_design: ['Define functional & non-functional requirements (QPS, latency)', 'Start with high-level flow, then deep-dive bottlenecks', 'Justify database choice, caching & failure handling'],
  behavioral: ['Follow STAR: Situation → Task → Action → Measurable Result', 'Emphasize YOUR concrete decisions ("I" not just "we")', 'Highlight trade-offs, lessons learned & metrics'],
  core_cs: ['Anchor theory to practical production scenarios', 'Explain "why it works under the hood", not just definitions', 'Compare alternatives (e.g., Mutex vs Semaphore, B-Tree vs LSM)'],
  resume_deep_dive: ['Explain WHY you picked that tech stack over alternatives', 'Discuss scaling challenges, bugs fixed & measurable impact', 'Be ready to trace every request/query in your project'],
  mixed: ['Structure every response with a clear headline first', 'Always mention edge cases, trade-offs, or complexity', 'Keep explanations concise and concrete'],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const formatDuration = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const scoreColor = (score, scale = 100) => {
  const pct = scale === 10 ? score * 10 : score;
  if (pct >= 80) return '#10b981';
  if (pct >= 60) return '#f59e0b';
  if (pct >= 40) return '#f97316';
  return '#ef4444';
};

const verdictStyle = (verdict) => {
  const map = {
    'Strong Hire': { bg: 'rgba(16,185,129,0.16)', color: '#34d399', border: 'rgba(16,185,129,0.35)', icon: '🏆' },
    'Hire': { bg: 'rgba(6,182,212,0.15)', color: '#22d3ee', border: 'rgba(6,182,212,0.35)', icon: '✅' },
    'Lean Hire': { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24', border: 'rgba(245,158,11,0.35)', icon: '⚡' },
    'Needs Improvement': { bg: 'rgba(239,68,68,0.15)', color: '#f87171', border: 'rgba(239,68,68,0.35)', icon: '🛠️' },
    'Strong': { bg: 'rgba(16,185,129,0.15)', color: '#34d399', border: 'rgba(16,185,129,0.3)', icon: '🌟' },
    'Solid': { bg: 'rgba(6,182,212,0.15)', color: '#22d3ee', border: 'rgba(6,182,212,0.3)', icon: '👍' },
    'Partial': { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24', border: 'rgba(245,158,11,0.3)', icon: '⚡' },
    'Weak': { bg: 'rgba(239,68,68,0.15)', color: '#f87171', border: 'rgba(239,68,68,0.3)', icon: '⚠️' },
    'Skipped': { bg: 'rgba(100,116,139,0.15)', color: '#94a3b8', border: 'rgba(100,116,139,0.3)', icon: '⏭️' },
  };
  return map[verdict] || map['Solid'];
};

// ─── Reusable Visual Subcomponents ──────────────────────────────────────────
function ScoreRing({ score = 0, size = 112, stroke = 9, label = 'Score' }) {
  const color = scoreColor(score, 100);
  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, score)) / 100) * circ;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ filter: `drop-shadow(0 0 12px ${color}35)` }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
        <text x="50" y="48" textAnchor="middle" fill="#f1f5f9" fontSize="22" fontWeight="800">
          {score}
        </text>
        <text x="50" y="64" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">
          / 100
        </text>
      </svg>
      {label && <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>}
    </div>
  );
}

function VerdictBadge({ verdict }) {
  if (!verdict) return null;
  const s = verdictStyle(verdict);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        padding: '0.28rem 0.78rem',
        borderRadius: '999px',
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        fontSize: '0.76rem',
        fontWeight: 700,
        letterSpacing: '0.02em',
      }}
    >
      <span>{s.icon}</span>
      {verdict}
    </span>
  );
}

function RubricBar({ label, value, max = 10 }) {
  const pct = Math.round((Math.min(max, Math.max(0, value || 0)) / max) * 100);
  const color = scoreColor(value || 0, max);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.32rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
        <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
        <span className="font-mono" style={{ color, fontWeight: 700 }}>
          {value ?? '—'}/{max}
        </span>
      </div>
      <div style={{ height: '7px', borderRadius: '999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            borderRadius: '999px',
            background: `linear-gradient(90deg, ${color}cc, ${color})`,
            transition: 'width 0.6s ease',
          }}
        />
      </div>
    </div>
  );
}

function EvaluationPanel({ question }) {
  const [showModelAnswer, setShowModelAnswer] = useState(true);
  if (!question || !question.evaluation) return null;
  const ev = question.evaluation;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }} className="animate-fadein">
      {/* Header score + verdict */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          padding: '1rem',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid var(--border)',
        }}
      >
        <div>
          <p style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', fontWeight: 700 }}>
            Turn {question.turn_number} Evaluation
          </p>
          <p style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0.2rem 0 0.45rem' }}>{question.topic_tag || question.category}</p>
          <VerdictBadge verdict={ev.verdict_tag} />
        </div>
        <ScoreRing score={question.overall_question_score ?? ev.overall_question_score ?? 0} size={76} stroke={8} label="" />
      </div>

      {/* 3-Axis Rubric */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', padding: '0.9rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
        <RubricBar label="Clarity & Structure" value={question.clarity_score ?? ev.clarity_score} />
        <RubricBar label="Technical Accuracy" value={question.correctness_score ?? ev.correctness_score} />
        <RubricBar label="Depth & Trade-offs" value={question.depth_score ?? ev.depth_score} />
      </div>

      {/* AI Feedback */}
      <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-sm)', background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.2)' }}>
        <p style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#a5b4fc', fontWeight: 700, marginBottom: '0.35rem' }}>
          🤖 Interviewer Feedback
        </p>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>{ev.feedback}</p>
      </div>

      {/* Strengths */}
      {ev.strengths?.length > 0 && (
        <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.18)' }}>
          <p style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#34d399', fontWeight: 700, marginBottom: '0.4rem' }}>
            ✅ What Landed Well
          </p>
          <ul style={{ paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {ev.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Missed Points */}
      {ev.missed_points?.length > 0 && (
        <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
          <p style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#fbbf24', fontWeight: 700, marginBottom: '0.4rem' }}>
            ⚠️ Gaps & Edge Cases
          </p>
          <ul style={{ paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {ev.missed_points.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Ideal Answer Outline */}
      {ev.ideal_answer_outline && (
        <div style={{ borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', overflow: 'hidden' }}>
          <button
            type="button"
            onClick={() => setShowModelAnswer((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem 0.9rem',
              background: 'var(--bg-secondary)',
              border: 'none',
              color: '#c084fc',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span>✨ Strong-Hire Answer Blueprint</span>
            <span>{showModelAnswer ? '▲' : '▼'}</span>
          </button>
          {showModelAnswer && (
            <div style={{ padding: '0.85rem', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.65, background: 'rgba(0,0,0,0.2)' }}>
              {ev.ideal_answer_outline}
              {ev.follow_up_tip && (
                <div style={{ marginTop: '0.65rem', paddingTop: '0.6rem', borderTop: '1px solid var(--border)', color: '#67e8f9', fontSize: '0.78rem' }}>
                  <strong>💡 Pro Tip:</strong> {ev.follow_up_tip}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═════════════════════════════════════════════════════════════════════════════
export const MockInterview = () => {
  // Navigation & Global state
  const [view, setView] = useState('lobby'); // 'lobby' | 'room' | 'debrief'
  const [toast, setToast] = useState({ msg: '', type: 'success' });

  // Lobby data
  const [sessions, setSessions] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [weakTopicsCount, setWeakTopicsCount] = useState(0);
  const [loadingLobby, setLoadingLobby] = useState(true);
  const [historyFilter, setHistoryFilter] = useState('all');

  // Configurator form state
  const [config, setConfig] = useState({
    target_role: 'SDE-1 (Backend)',
    company_style: 'Product-Based / FAANG',
    interview_type: 'mixed',
    difficulty: 'medium',
    total_questions: 5,
    resume_id: '',
    use_weak_topics: true,
  });
  const [startingSession, setStartingSession] = useState(false);

  // Active Session / Debrief state
  const [activeSession, setActiveSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [selectedTurnForReview, setSelectedTurnForReview] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [endingEarly, setEndingEarly] = useState(false);
  const [showIntent, setShowIntent] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [savedStudyItems, setSavedStudyItems] = useState({});
  const [errorBanner, setErrorBanner] = useState('');

  // Voice dictation (Web Speech API)
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const speechSupported = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const notify = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 3200);
  }, []);

  // ─── Initial Lobby Data Fetch ─────────────────────────────────────────────
  const loadLobbyData = useCallback(async () => {
    try {
      setLoadingLobby(true);
      const [sessRes, resRes, prepRes] = await Promise.allSettled([
        api.get('/mock-interviews/sessions'),
        api.get('/resumes'),
        api.get('/prep-topics'),
      ]);

      if (sessRes.status === 'fulfilled') {
        setSessions(sessRes.value.data?.sessions || []);
      }
      if (resRes.status === 'fulfilled') {
        const list = resRes.value.data?.resumes || [];
        setResumes(list);
        const primary = list.find((r) => r.is_primary) || list[0];
        if (primary) {
          setConfig((prev) => (prev.resume_id === '' ? { ...prev, resume_id: String(primary.id) } : prev));
        }
      }
      if (prepRes.status === 'fulfilled') {
        const topics = prepRes.value.data?.topics || [];
        setWeakTopicsCount(topics.filter((t) => t.confidence_level <= 3).length);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLobby(false);
    }
  }, []);

  useEffect(() => {
    loadLobbyData();
  }, [loadLobbyData]);

  // ─── Live Per-Question Timer ──────────────────────────────────────────────
  const currentQuestion = useMemo(() => {
    if (!activeSession || !questions.length) return null;
    return questions.find((q) => q.turn_number === activeSession.current_turn && !q.answered_at) || null;
  }, [activeSession, questions]);

  useEffect(() => {
    if (view !== 'room' || !currentQuestion) return;
    setElapsedSec(0);
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [view, currentQuestion?.id]);

  // Cleanup speech recognition on unmount or question switch
  const stopVoiceDictation = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => stopVoiceDictation();
  }, [stopVoiceDictation]);

  const toggleVoiceDictation = () => {
    if (!speechSupported) {
      notify('Voice dictation works in Chrome / Edge browsers.', 'error');
      return;
    }
    if (isListening) {
      stopVoiceDictation();
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + ' ';
        }
      }
      if (transcript.trim()) {
        setAnswerText((prev) => (prev ? `${prev.trimEnd()} ${transcript.trim()}` : transcript.trim()));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  // ─── Actions ──────────────────────────────────────────────────────────────
  const handleStartSession = async (e) => {
    e.preventDefault();
    setErrorBanner('');
    setStartingSession(true);

    try {
      const payload = {
        ...config,
        resume_id: config.resume_id ? Number(config.resume_id) : null,
      };
      const { data } = await api.post('/mock-interviews/sessions', payload);
      setActiveSession(data.session);
      setQuestions(data.questions || (data.currentQuestion ? [data.currentQuestion] : []));
      setSelectedTurnForReview(null);
      setAnswerText('');
      setShowIntent(false);
      setView('room');
      notify('Interview started! Good luck ⚡');
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not start mock interview. Check GEMINI_API_KEY & backend.';
      setErrorBanner(msg);
      notify(msg, 'error');
    } finally {
      setStartingSession(false);
    }
  };

  const openSession = async (sessionId) => {
    setErrorBanner('');
    try {
      const { data } = await api.get(`/mock-interviews/sessions/${sessionId}`);
      const sess = data.session;
      const qs = data.questions || [];
      setActiveSession(sess);
      setQuestions(qs);
      setAnswerText('');
      setShowIntent(false);

      const lastAnswered = [...qs].reverse().find((q) => q.answered_at);
      setSelectedTurnForReview(lastAnswered ? lastAnswered.turn_number : null);
      setView(sess.status === 'completed' || sess.status === 'abandoned' ? 'debrief' : 'room');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to open session', 'error');
    }
  };

  const handleSubmitAnswer = async (isSkipped = false) => {
    if (!activeSession || !currentQuestion) return;
    if (!isSkipped && answerText.trim().length < 2) {
      notify('Please write an answer first (or click Skip Question).', 'error');
      return;
    }

    stopVoiceDictation();
    setSubmittingAnswer(true);
    setErrorBanner('');

    try {
      const { data } = await api.post(`/mock-interviews/sessions/${activeSession.id}/answer`, {
        question_id: currentQuestion.id,
        answer: isSkipped ? '' : answerText.trim(),
        time_spent_seconds: elapsedSec,
        is_skipped: isSkipped,
      });

      const evaluatedQ = data.evaluatedQuestion;
      const updatedSession = data.session;

      setQuestions((prev) => {
        const replaced = prev.map((q) => (q.id === evaluatedQ.id ? evaluatedQ : q));
        return data.nextQuestion ? [...replaced, data.nextQuestion] : replaced;
      });
      setActiveSession(updatedSession);
      setSelectedTurnForReview(evaluatedQ.turn_number);
      setAnswerText('');
      setShowIntent(false);

      if (data.completed) {
        notify('Interview complete! Generating hiring debrief 🎉');
        setView('debrief');
        loadLobbyData();
      } else {
        notify(`Turn ${evaluatedQ.turn_number} scored ${evaluatedQ.overall_question_score}/100!`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Evaluation failed. Please retry.';
      setErrorBanner(msg);
      notify(msg, 'error');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleEndEarly = async () => {
    if (!activeSession) return;
    const answeredCount = questions.filter((q) => q.answered_at).length;
    const promptMsg =
      answeredCount === 0
        ? 'No questions answered yet. End & discard active status?'
        : `End early after ${answeredCount} answered question(s) and generate your full debrief?`;
    if (!window.confirm(promptMsg)) return;

    stopVoiceDictation();
    setEndingEarly(true);
    try {
      const { data } = await api.post(`/mock-interviews/sessions/${activeSession.id}/complete`);
      setActiveSession(data.session);
      setQuestions(data.questions || []);
      loadLobbyData();
      if (data.session.status === 'abandoned') {
        setView('lobby');
        notify('Session closed.');
      } else {
        setView('debrief');
        notify('Session graded! 🎯');
      }
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to complete session', 'error');
    } finally {
      setEndingEarly(false);
    }
  };

  const handleDeleteSession = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this mock interview session permanently?')) return;
    try {
      await api.delete(`/mock-interviews/sessions/${id}`);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      notify('Session deleted');
    } catch {
      notify('Failed to delete session', 'error');
    }
  };

  const handleSaveStudyToPrepTracker = async (idx, topicText) => {
    try {
      const catMap = {
        dsa: 'DSA',
        system_design: 'System Design',
        behavioral: 'Behavioural',
        core_cs: 'Core CS',
      };
      await api.post('/prep-topics', {
        topic_name: topicText.slice(0, 190),
        category: catMap[activeSession?.interview_type] || 'Other',
        confidence_level: 2,
        notes: `Added from AI Mock Interview Debrief (${activeSession?.target_role})`,
      });
      setSavedStudyItems((prev) => ({ ...prev, [idx]: true }));
      notify('✅ Added to Prep Tracker!');
    } catch {
      notify('Could not add to Prep Tracker', 'error');
    }
  };

  // ─── Derived Stats & Selections ───────────────────────────────────────────
  const lobbyStats = useMemo(() => {
    const completed = sessions.filter((s) => s.status === 'completed' && s.overall_score != null);
    const avg = completed.length ? Math.round(completed.reduce((sum, s) => sum + s.overall_score, 0) / completed.length) : 0;
    const best = completed.length ? Math.max(...completed.map((s) => s.overall_score)) : 0;
    const inProg = sessions.filter((s) => s.status === 'in_progress').length;
    return { total: sessions.length, completed: completed.length, avg, best, inProg };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    if (historyFilter === 'all') return sessions;
    return sessions.filter((s) => s.status === historyFilter);
  }, [sessions, historyFilter]);

  const reviewedQuestion = useMemo(() => {
    const answered = questions.filter((q) => q.answered_at);
    if (!answered.length) return null;
    if (selectedTurnForReview) {
      return answered.find((q) => q.turn_number === selectedTurnForReview) || answered[answered.length - 1];
    }
    return answered[answered.length - 1];
  }, [questions, selectedTurnForReview]);

  const answeredList = useMemo(() => questions.filter((q) => q.answered_at), [questions]);

  // ═════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═════════════════════════════════════════════════════════════════════════
  return (
    <div className="page-wrap">
      <div className="bg-mesh" />
      <Navbar />

      {/* Toast */}
      {toast.msg && (
        <div
          style={{
            position: 'fixed',
            bottom: '1.5rem',
            right: '1.5rem',
            zIndex: 9999,
            background: toast.type === 'error' ? 'rgba(239,68,68,0.16)' : 'var(--bg-card)',
            border: `1px solid ${toast.type === 'error' ? 'rgba(239,68,68,0.4)' : 'var(--border-light)'}`,
            color: toast.type === 'error' ? '#fca5a5' : 'var(--text-primary)',
            borderRadius: 'var(--radius-sm)',
            padding: '0.78rem 1.25rem',
            fontSize: '0.88rem',
            fontWeight: 600,
            backdropFilter: 'blur(14px)',
            boxShadow: 'var(--shadow-md)',
            animation: 'fadeIn 0.25s ease',
          }}
        >
          {toast.msg}
        </div>
      )}

      <main className="container" style={{ padding: '2.25rem 2rem 4rem', position: 'relative', zIndex: 1 }}>
        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* VIEW 1: LOBBY / SIMULATION LAUNCH STUDIO                       */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {view === 'lobby' && (
          <div className="animate-fadein">
            {/* Page Hero */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                  <span className="badge badge-primary">🤖 Gemini AI Interviewer</span>
                  {lobbyStats.inProg > 0 && <span className="badge badge-warning">● {lobbyStats.inProg} Active Session</span>}
                </div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
                  AI Mock Interview Studio
                </h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginTop: '0.25rem' }}>
                  Turn-by-turn adaptive interviews tailored to your resume, weak topics & target company bar.
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              {[
                { label: 'Total Sessions', value: loadingLobby ? '—' : lobbyStats.total, icon: '🎙️', color: '#6366f1', sub: 'All interview simulations' },
                { label: 'Completed Loops', value: loadingLobby ? '—' : lobbyStats.completed, icon: '✅', color: '#10b981', sub: 'With full committee debrief' },
                { label: 'Average Score', value: loadingLobby ? '—' : `${lobbyStats.avg}/100`, icon: '📊', color: '#06b6d4', sub: 'Across graded rounds' },
                { label: 'Peak Score', value: loadingLobby ? '—' : `${lobbyStats.best}/100`, icon: '🏆', color: '#f59e0b', sub: 'Personal best performance' },
              ].map((st) => (
                <div key={st.label} className="card stat-card" style={{ padding: '1.15rem 1.35rem' }}>
                  <div className="stat-glow" style={{ background: st.color }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {st.label}
                    </p>
                    <span style={{ fontSize: '1.15rem' }}>{st.icon}</span>
                  </div>
                  <p style={{ fontSize: '1.75rem', fontWeight: 800, color: st.color, marginTop: '0.25rem' }}>{st.value}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{st.sub}</p>
                </div>
              ))}
            </div>

            {errorBanner && <div className="alert alert-danger"><span>⚠️</span> {errorBanner}</div>}

            {/* Two-Column Main Grid: Configurator + History */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
              {/* LEFT: Launch Configurator */}
              <form onSubmit={handleStartSession} className="card" style={{ padding: '1.75rem', borderColor: 'rgba(99,102,241,0.28)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800 }}>⚙️ Configure Simulation</h2>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Adaptive AI Engine</span>
                </div>

                {/* Target Role */}
                <div className="form-group">
                  <label className="form-label">Target Role</label>
                  <input
                    className="form-input"
                    value={config.target_role}
                    onChange={(e) => setConfig({ ...config, target_role: e.target.value })}
                    placeholder="e.g. SDE-1 Backend at Razorpay"
                    required
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.55rem' }}>
                    {ROLE_PRESETS.map((role) => (
                      <button
                        type="button"
                        key={role}
                        onClick={() => setConfig({ ...config, target_role: role })}
                        className={`btn btn-xs ${config.target_role === role ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ borderRadius: '999px' }}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Company Style */}
                <div className="form-group">
                  <label className="form-label">Company Archetype</label>
                  <select
                    className="form-input"
                    value={config.company_style}
                    onChange={(e) => setConfig({ ...config, company_style: e.target.value })}
                  >
                    {COMPANY_STYLES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Interview Track Cards */}
                <div className="form-group">
                  <label className="form-label">Interview Track</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.6rem' }}>
                    {TRACKS.map((tr) => {
                      const active = config.interview_type === tr.id;
                      return (
                        <button
                          type="button"
                          key={tr.id}
                          onClick={() => setConfig({ ...config, interview_type: tr.id })}
                          style={{
                            textAlign: 'left',
                            padding: '0.75rem 0.85rem',
                            borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                            transition: 'var(--transition)',
                            border: `1px solid ${active ? tr.color : 'var(--border)'}`,
                            background: active ? `${tr.color}18` : 'var(--bg-secondary)',
                            boxShadow: active ? `0 0 16px ${tr.color}25` : 'none',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                            <span style={{ fontSize: '1.1rem' }}>{tr.icon}</span>
                            {active && <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: tr.color }} />}
                          </div>
                          <p style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>{tr.label}</p>
                          <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.35, marginTop: '0.15rem' }}>{tr.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Difficulty + Questions Row */}
                <div className="form-row form-row-2" style={{ marginBottom: '1.15rem' }}>
                  <div>
                    <label className="form-label">Difficulty Bar</label>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      {DIFFICULTIES.map((d) => {
                        const active = config.difficulty === d.id;
                        return (
                          <button
                            type="button"
                            key={d.id}
                            onClick={() => setConfig({ ...config, difficulty: d.id })}
                            style={{
                              flex: 1,
                              padding: '0.55rem 0.5rem',
                              borderRadius: 'var(--radius-sm)',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                              transition: 'var(--transition)',
                              border: `1px solid ${active ? d.color : 'var(--border)'}`,
                              background: active ? `${d.color}20` : 'var(--bg-secondary)',
                              color: active ? d.color : 'var(--text-secondary)',
                            }}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Questions</label>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      {[3, 5, 7].map((cnt) => {
                        const active = config.total_questions === cnt;
                        return (
                          <button
                            type="button"
                            key={cnt}
                            onClick={() => setConfig({ ...config, total_questions: cnt })}
                            style={{
                              flex: 1,
                              padding: '0.55rem 0.5rem',
                              borderRadius: 'var(--radius-sm)',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                              border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                              background: active ? 'var(--primary-light)' : 'var(--bg-secondary)',
                              color: active ? '#818cf8' : 'var(--text-secondary)',
                            }}
                          >
                            {cnt} Qs
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Context Intelligence (Resume + Weak Topics) */}
                <div style={{ padding: '0.95rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-secondary)', border: '1px solid var(--border)', marginBottom: '1.35rem' }}>
                  <p style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#a5b4fc', marginBottom: '0.65rem' }}>
                    🧠 Personalization Context
                  </p>

                  <div style={{ marginBottom: '0.75rem' }}>
                    <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                      Tailor questions using Resume Vault:
                    </label>
                    <select
                      className="form-input"
                      value={config.resume_id}
                      onChange={(e) => setConfig({ ...config, resume_id: e.target.value })}
                      style={{ padding: '0.52rem 2rem 0.52rem 0.75rem', fontSize: '0.83rem' }}
                    >
                      <option value="">No resume attached (Standard track questions)</option>
                      {resumes.map((r) => (
                        <option key={r.id} value={String(r.id)}>
                          {r.is_primary ? '⭐ ' : '📄 '}
                          {r.original_name} {r.analysis?.ats_score != null ? `(ATS ${r.analysis.ats_score})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={config.use_weak_topics}
                      onChange={(e) => setConfig({ ...config, use_weak_topics: e.target.checked })}
                      style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }}
                    />
                    <span>
                      Target weak Prep Tracker topics{' '}
                      <span className="badge badge-muted" style={{ marginLeft: '0.25rem', fontSize: '0.68rem' }}>
                        {weakTopicsCount} weak topic{weakTopicsCount !== 1 ? 's' : ''}
                      </span>
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={startingSession}
                  className="btn btn-primary w-full"
                  style={{ padding: '0.88rem 1.25rem', fontSize: '0.96rem' }}
                >
                  {startingSession ? '⏳ Calibrating Interviewer & Generating Q1...' : '🎙️ Launch AI Mock Interview'}
                </button>
              </form>

              {/* RIGHT: Past & Active Sessions */}
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '1.15rem' }}>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 800 }}>📜 Interview History</h2>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'in_progress', label: 'Active' },
                      { id: 'completed', label: 'Completed' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setHistoryFilter(tab.id)}
                        className={`btn btn-xs ${historyFilter === tab.id ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loadingLobby ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
                    <div className="spinner" />
                  </div>
                ) : filteredSessions.length === 0 ? (
                  <div className="empty-state" style={{ padding: '3rem 1.5rem' }}>
                    <span className="empty-icon">🎙️</span>
                    <h3>No mock interviews yet</h3>
                    <p>Configure your role & track on the left to launch your first AI interview loop.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '610px', overflowY: 'auto', paddingRight: '0.2rem' }}>
                    {filteredSessions.map((s) => {
                      const trackMeta = TRACKS.find((t) => t.id === s.interview_type) || TRACKS[0];
                      const isLive = s.status === 'in_progress';
                      return (
                        <div
                          key={s.id}
                          onClick={() => openSession(s.id)}
                          style={{
                            padding: '1rem 1.1rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--bg-secondary)',
                            border: `1px solid ${isLive ? 'rgba(245,158,11,0.35)' : 'var(--border)'}`,
                            cursor: 'pointer',
                            transition: 'var(--transition)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.85rem',
                          }}
                          onMouseOver={(e) => (e.currentTarget.style.borderColor = isLive ? 'var(--warning)' : 'var(--border-focus)')}
                          onMouseOut={(e) => (e.currentTarget.style.borderColor = isLive ? 'rgba(245,158,11,0.35)' : 'var(--border)')}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.28rem' }}>
                              <span>{trackMeta.icon}</span>
                              <span style={{ fontWeight: 700, fontSize: '0.94rem' }}>{s.target_role}</span>
                              <span className="badge badge-muted" style={{ fontSize: '0.66rem' }}>
                                {s.difficulty}
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                              <span>{trackMeta.label}</span>
                              <span>·</span>
                              <span className="font-mono">
                                {s.answered_count ?? 0}/{s.total_questions} Qs
                              </span>
                              <span>·</span>
                              <span>
                                {new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexShrink: 0 }}>
                            {isLive ? (
                              <span className="badge badge-warning">● Resume</span>
                            ) : s.status === 'completed' ? (
                              <div style={{ textAlign: 'right' }}>
                                <div className="font-mono" style={{ fontSize: '1.05rem', fontWeight: 800, color: scoreColor(s.overall_score || 0) }}>
                                  {s.overall_score ?? '—'}/100
                                </div>
                                {s.verdict && <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{s.verdict}</div>}
                              </div>
                            ) : (
                              <span className="badge badge-muted">Ended</span>
                            )}

                            <button
                              type="button"
                              onClick={(e) => handleDeleteSession(e, s.id)}
                              className="btn btn-danger btn-icon btn-xs"
                              title="Delete session"
                            >
                              🗑
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* VIEW 2: LIVE INTERVIEW ROOM                                    */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {view === 'room' && activeSession && (
          <div className="animate-fadein">
            {/* Top Studio Command Bar */}
            <div
              className="card"
              style={{
                padding: '1rem 1.35rem',
                marginBottom: '1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    stopVoiceDictation();
                    loadLobbyData();
                    setView('lobby');
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  ← Lobby
                </button>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h1 style={{ fontSize: '1.1rem', fontWeight: 800 }}>{activeSession.target_role}</h1>
                    <span className="badge badge-primary">{activeSession.interview_type.replace(/_/g, ' ')}</span>
                    <span className="badge badge-muted">{activeSession.difficulty}</span>
                  </div>
                  <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{activeSession.company_style}</p>
                </div>
              </div>

              {/* Turn Progress Dots */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                {Array.from({ length: activeSession.total_questions }, (_, idx) => {
                  const turnNum = idx + 1;
                  const qObj = questions.find((q) => q.turn_number === turnNum);
                  const isDone = Boolean(qObj?.answered_at);
                  const isCurrent = turnNum === activeSession.current_turn && !isDone;
                  const isSelectedReview = reviewedQuestion?.turn_number === turnNum;

                  return (
                    <button
                      key={turnNum}
                      type="button"
                      disabled={!isDone}
                      onClick={() => isDone && setSelectedTurnForReview(turnNum)}
                      title={isDone ? `Turn ${turnNum}: ${qObj.overall_question_score}/100 (click to review)` : `Turn ${turnNum}`}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        cursor: isDone ? 'pointer' : 'default',
                        border: isSelectedReview
                          ? '2px solid #fff'
                          : isCurrent
                          ? '2px solid var(--primary)'
                          : `1px solid ${isDone ? scoreColor(qObj.overall_question_score || 0) : 'var(--border)'}`,
                        background: isDone
                          ? `${scoreColor(qObj.overall_question_score || 0)}25`
                          : isCurrent
                          ? 'var(--primary-light)'
                          : 'var(--bg-secondary)',
                        color: isDone
                          ? scoreColor(qObj.overall_question_score || 0)
                          : isCurrent
                          ? '#a5b4fc'
                          : 'var(--text-muted)',
                        boxShadow: isCurrent ? '0 0 12px var(--primary-glow)' : 'none',
                      }}
                    >
                      {turnNum}
                    </button>
                  );
                })}
              </div>

              {/* Timer + End Early */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  className="font-mono"
                  style={{
                    padding: '0.42rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    color: elapsedSec > 180 ? 'var(--warning)' : 'var(--info)',
                  }}
                >
                  ⏱ {formatDuration(elapsedSec)}
                </div>
                <button type="button" onClick={handleEndEarly} disabled={endingEarly || submittingAnswer} className="btn btn-danger btn-sm">
                  {endingEarly ? 'Grading...' : 'End & Grade'}
                </button>
              </div>
            </div>

            {errorBanner && <div className="alert alert-danger"><span>⚠️</span> {errorBanner}</div>}

            {/* Split Studio */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
              {/* LEFT PANE: Active Interviewer Prompt + Answer Composer */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', gridColumn: 'span 1' }}>
                {/* Previous Turns Quick Strip */}
                {answeredList.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {answeredList.map((aq) => (
                      <button
                        key={aq.id}
                        type="button"
                        onClick={() => setSelectedTurnForReview(aq.turn_number)}
                        className={`btn btn-xs ${reviewedQuestion?.turn_number === aq.turn_number ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        Q{aq.turn_number}: {aq.is_skipped ? 'Skipped' : `${aq.overall_question_score}/100`}
                      </button>
                    ))}
                  </div>
                )}

                {/* Active Question Stage */}
                {currentQuestion && (
                  <div
                    className="card"
                    style={{
                      padding: '1.65rem',
                      borderColor: 'rgba(99,102,241,0.35)',
                      background: 'linear-gradient(160deg, rgba(99,102,241,0.07) 0%, var(--bg-card) 55%)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.15rem',
                            boxShadow: '0 0 18px rgba(99,102,241,0.45)',
                            animation: submittingAnswer ? 'pulse 1.2s infinite' : 'none',
                          }}
                        >
                          🤖
                        </div>
                        <div>
                          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#a5b4fc', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Question {currentQuestion.turn_number} of {activeSession.total_questions}
                          </p>
                          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                            <span className="badge badge-info" style={{ fontSize: '0.66rem' }}>
                              {currentQuestion.category}
                            </span>
                            {currentQuestion.topic_tag && (
                              <span className="badge badge-muted" style={{ fontSize: '0.66rem' }}>
                                {currentQuestion.topic_tag}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {currentQuestion.interviewer_intent && (
                        <button type="button" onClick={() => setShowIntent((v) => !v)} className="btn btn-ghost btn-xs" style={{ color: '#c084fc' }}>
                          {showIntent ? '🙈 Hide Intent' : '💡 What Interviewer Tests'}
                        </button>
                      )}
                    </div>

                    <p style={{ fontSize: '1.12rem', fontWeight: 600, lineHeight: 1.65, color: 'var(--text-primary)' }}>
                      {currentQuestion.question_text}
                    </p>

                    {showIntent && currentQuestion.interviewer_intent && (
                      <div
                        className="animate-fadein"
                        style={{
                          marginTop: '1rem',
                          padding: '0.75rem 0.95rem',
                          borderRadius: 'var(--radius-sm)',
                          background: 'rgba(168,85,247,0.08)',
                          border: '1px solid rgba(168,85,247,0.22)',
                          fontSize: '0.82rem',
                          color: '#e9d5ff',
                        }}
                      >
                        <strong>🎯 Interviewer Intent:</strong> {currentQuestion.interviewer_intent}
                      </div>
                    )}
                  </div>
                )}

                {/* Answer Composer */}
                <div className="card" style={{ padding: '1.35rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>
                      Your Answer
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={toggleVoiceDictation}
                          className={`btn btn-xs ${isListening ? 'btn-danger' : 'btn-secondary'}`}
                          style={{ animation: isListening ? 'pulse 1.2s infinite' : 'none' }}
                        >
                          {isListening ? '⏹ Stop Mic' : '🎤 Dictate Answer'}
                        </button>
                      )}
                      <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {answerText.trim() ? answerText.trim().split(/\s+/).length : 0} words
                      </span>
                    </div>
                  </div>

                  <textarea
                    rows={8}
                    className="form-input"
                    value={answerText}
                    disabled={submittingAnswer}
                    onChange={(e) => setAnswerText(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitAnswer(false);
                      }
                    }}
                    placeholder="Structure your answer clearly: core intuition, trade-offs, complexity, or STAR breakdown... (Press Ctrl + Enter to submit)"
                    style={{ resize: 'vertical', lineHeight: 1.65, fontSize: '0.94rem' }}
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.95rem' }}>
                    <button
                      type="button"
                      disabled={submittingAnswer}
                      onClick={() => handleSubmitAnswer(true)}
                      className="btn btn-secondary btn-sm"
                    >
                      ⏭️ Skip Question
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Ctrl + Enter</span>
                      <button
                        type="button"
                        disabled={submittingAnswer || answerText.trim().length < 2}
                        onClick={() => handleSubmitAnswer(false)}
                        className="btn btn-primary"
                      >
                        {submittingAnswer
                          ? currentQuestion?.turn_number >= activeSession.total_questions
                            ? '⏳ Grading Final Turn & Compiling Debrief...'
                            : '⏳ Evaluating & Generating Next Q...'
                          : currentQuestion?.turn_number >= activeSession.total_questions
                          ? 'Submit & Finish Interview →'
                          : 'Submit & Next Question →'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT PANE: Live Coach / Instant Turn Evaluation */}
              <div className="card" style={{ padding: '1.35rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '0.98rem', fontWeight: 800 }}>
                    {reviewedQuestion ? '📊 Live Coach Feedback' : '🧭 Interview Playbook'}
                  </h3>
                  {reviewedQuestion && (
                    <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      ⏱ {formatDuration(reviewedQuestion.time_spent_seconds || 0)}
                    </span>
                  )}
                </div>

                {reviewedQuestion ? (
                  <EvaluationPanel question={reviewedQuestion} />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ padding: '1rem', borderRadius: 'var(--radius-sm)', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
                      <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#a5b4fc', marginBottom: '0.45rem' }}>
                        How Your Answers Are Scored
                      </p>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                        After you submit each answer, Gemini evaluates you across <strong>Clarity (1–10)</strong>,{' '}
                        <strong>Correctness (1–10)</strong>, and <strong>Depth (1–10)</strong>, then adapts the next question dynamically!
                      </p>
                    </div>

                    <div style={{ padding: '1rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                      <p style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#34d399', marginBottom: '0.55rem' }}>
                        💡 Track Checklist ({activeSession.interview_type.replace(/_/g, ' ')})
                      </p>
                      <ul style={{ paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {(TRACK_TIPS[activeSession.interview_type] || TRACK_TIPS.mixed).map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* VIEW 3: EXECUTIVE DEBRIEF REPORT                               */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {view === 'debrief' && activeSession && (
          <div className="animate-fadein">
            {/* Committee Header Card */}
            <div
              className="card"
              style={{
                padding: '2rem',
                marginBottom: '1.75rem',
                borderColor: 'rgba(99,102,241,0.32)',
                background: 'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(168,85,247,0.05) 45%, var(--bg-card) 100%)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem', flexWrap: 'wrap' }}>
                  <ScoreRing score={activeSession.overall_score ?? activeSession.final_summary?.overall_score ?? 0} size={124} stroke={10} label="Committee Score" />
                  <div style={{ maxWidth: '580px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                      <VerdictBadge verdict={activeSession.verdict || activeSession.final_summary?.verdict} />
                      <span className="badge badge-muted">{activeSession.interview_type.replace(/_/g, ' ')}</span>
                      <span className="badge badge-muted">{activeSession.difficulty}</span>
                    </div>
                    <h1 style={{ fontSize: '1.65rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.45rem' }}>
                      {activeSession.target_role} — Final Debrief
                    </h1>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                      {activeSession.final_summary?.summary || 'Session completed.'}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      loadLobbyData();
                      setView('lobby');
                    }}
                    className="btn btn-secondary"
                  >
                    ← Back to Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      loadLobbyData();
                      setView('lobby');
                    }}
                    className="btn btn-primary"
                  >
                    + New Mock Loop
                  </button>
                </div>
              </div>
            </div>

            {/* 4-Dimension Breakdown */}
            {activeSession.final_summary?.dimension_scores && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                {[
                  { key: 'technical_accuracy', label: 'Technical Accuracy', icon: '🎯' },
                  { key: 'clarity', label: 'Communication Clarity', icon: '💬' },
                  { key: 'depth', label: 'Concept & Edge Depth', icon: '🔬' },
                  { key: 'problem_solving', label: 'Problem Solving', icon: '🧩' },
                ].map(({ key, label, icon }) => {
                  const val = activeSession.final_summary.dimension_scores[key] ?? 0;
                  const col = scoreColor(val);
                  return (
                    <div key={key} className="card" style={{ padding: '1.15rem 1.35rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                          {icon} {label}
                        </span>
                        <span className="font-mono" style={{ fontWeight: 800, color: col }}>
                          {val}%
                        </span>
                      </div>
                      <div style={{ height: '8px', borderRadius: '999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${val}%`, background: col, borderRadius: '999px', transition: 'width 0.8s ease' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Diagnostic Insights Grid (Strengths / Gaps / Study Plan + Prep Tracker integration) */}
            {activeSession.final_summary && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
                <div className="card" style={{ borderColor: 'rgba(16,185,129,0.22)', background: 'rgba(16,185,129,0.04)' }}>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#34d399', marginBottom: '0.85rem' }}>✅ Top Strengths</h3>
                  <ul style={{ paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    {(activeSession.final_summary.top_strengths || []).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="card" style={{ borderColor: 'rgba(245,158,11,0.22)', background: 'rgba(245,158,11,0.04)' }}>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#fbbf24', marginBottom: '0.85rem' }}>⚠️ Critical Gaps</h3>
                  <ul style={{ paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    {(activeSession.final_summary.critical_gaps || []).map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>

                <div className="card" style={{ borderColor: 'rgba(99,102,241,0.25)', background: 'rgba(99,102,241,0.04)' }}>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#a5b4fc', marginBottom: '0.85rem' }}>🎯 Actionable Study Plan</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {(activeSession.final_summary.study_plan || []).map((item, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '0.65rem 0.75rem',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.65rem',
                        }}
                      >
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{item}</span>
                        <button
                          type="button"
                          disabled={Boolean(savedStudyItems[i])}
                          onClick={() => handleSaveStudyToPrepTracker(i, item)}
                          className={`btn btn-xs ${savedStudyItems[i] ? 'btn-success' : 'btn-secondary'}`}
                          style={{ flexShrink: 0 }}
                        >
                          {savedStudyItems[i] ? '✓ Saved' : '+ Prep'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Turn-by-Turn Transcript */}
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1rem' }}>📝 Question-by-Question Breakdown</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              {questions.map((q) => (
                <div key={q.id} className="card" style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="badge badge-primary">Q{q.turn_number}</span>
                      <span className="badge badge-info">{q.category}</span>
                      {q.topic_tag && <span className="badge badge-muted">{q.topic_tag}</span>}
                      <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        ⏱ {formatDuration(q.time_spent_seconds || 0)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      {q.evaluation?.verdict_tag && <VerdictBadge verdict={q.evaluation.verdict_tag} />}
                      <span className="font-mono" style={{ fontWeight: 800, fontSize: '1rem', color: scoreColor(q.overall_question_score || 0) }}>
                        {q.overall_question_score ?? 0}/100
                      </span>
                    </div>
                  </div>

                  <p style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '0.85rem' }}>{q.question_text}</p>

                  <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-secondary)', border: '1px solid var(--border)', marginBottom: '1rem' }}>
                    <p style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '0.35rem' }}>
                      Your Response
                    </p>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                      {q.is_skipped ? '(Question skipped)' : q.user_answer || '—'}
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', marginBottom: '0.9rem' }}>
                    <RubricBar label="Clarity" value={q.clarity_score} />
                    <RubricBar label="Correctness" value={q.correctness_score} />
                    <RubricBar label="Depth" value={q.depth_score} />
                  </div>

                  {q.evaluation && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
                      <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.18)', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        <strong style={{ color: '#a5b4fc', display: 'block', marginBottom: '0.3rem' }}>🤖 Feedback</strong>
                        {q.evaluation.feedback}
                      </div>
                      {q.evaluation.ideal_answer_outline && (
                        <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.18)', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                          <strong style={{ color: '#c084fc', display: 'block', marginBottom: '0.3rem' }}>✨ Model Answer Outline</strong>
                          {q.evaluation.ideal_answer_outline}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
