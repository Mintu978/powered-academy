import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  FileText,
  Download,
  ExternalLink,
  Sparkles,
  Send,
  BookOpen,
  Award,
  Loader2,
  Lock,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getYouTubeEmbedUrl } from '../lib/youtube';
import { ChatMessage, Lesson } from '../types';
import { MarkdownLite } from '../components/MarkdownLite';

export function CoursePlayerPage() {
  const { courseId } = useParams();
  const { courses, user, isEnrolled, getEnrollment, toggleLessonComplete, apiFetch, geminiConfigured, notify } = useApp();

  const course = useMemo(() => courses.find((c) => c.id === courseId || c.slug === courseId), [courses, courseId]);
  const allLessons: Lesson[] = useMemo(
    () => (course ? course.sections.flatMap((s) => s.lessons) : []),
    [course]
  );

  const [activeLessonId, setActiveLessonId] = useState<string>('');
  const [rightTab, setRightTab] = useState<'curriculum' | 'ai'>('curriculum');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // AI Study Assistant state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (allLessons.length && !activeLessonId) {
      setActiveLessonId(allLessons[0].id);
    }
  }, [allLessons, activeLessonId]);

  const activeLesson = useMemo(
    () => allLessons.find((l) => l.id === activeLessonId) || allLessons[0],
    [allLessons, activeLessonId]
  );

  // Reset AI intro greeting when lesson changes
  useEffect(() => {
    if (!activeLesson) return;
    setMessages([
      {
        id: `intro-${activeLesson.id}`,
        role: 'assistant',
        provider: geminiConfigured ? 'gemini' : 'local',
        timestamp: new Date().toISOString(),
        content: `Hi${user ? ` ${user.name.split(' ')[0]}` : ''}! I'm your **AI Study Assistant** for **${activeLesson.title}**. Ask me anything about this lesson, or tap a quick prompt below!`,
      },
    ]);
  }, [activeLesson?.id, geminiConfigured, user?.name]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiLoading]);

  if (!course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Course not found</h1>
        <Link to="/courses" className="mt-4 inline-block text-indigo-400 underline">Back to Catalog</Link>
      </div>
    );
  }

  const enrolled = isEnrolled(course.id);
  const enrollment = getEnrollment(course.id);
  const completedIds = new Set(enrollment?.completedLessonIds || []);

  if (!enrolled && !activeLesson?.isFreePreview) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <Lock className="mx-auto h-10 w-10 text-amber-400 mb-3" />
          <h1 className="font-display text-xl font-bold text-white">Course Locked</h1>
          <p className="mt-2 text-sm text-slate-400">
            Purchase this course or wait for admin approval to unlock all {allLessons.length} video lessons and resources.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link to={`/checkout/${course.id}`} className="rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
              Purchase Course
            </Link>
            <Link to={`/courses/${course.slug}`} className="rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-slate-300">
              Back to Details
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeIndex = allLessons.findIndex((l) => l.id === activeLesson?.id);
  const prevLesson = activeIndex > 0 ? allLessons[activeIndex - 1] : null;
  const nextLesson = activeIndex < allLessons.length - 1 ? allLessons[activeIndex + 1] : null;
  const progressPct = allLessons.length > 0 ? Math.min(100, Math.round((completedIds.size / allLessons.length) * 100)) : 0;
  const embedUrl = getYouTubeEmbedUrl(activeLesson?.youtubeUrl);

  const handleToggleComplete = async (lessonId: string) => {
    if (!user || !enrollment) {
      notify('Enroll in the course to track completion progress.', 'info');
      return;
    }
    const nextState = !completedIds.has(lessonId);
    const updated = await toggleLessonComplete(course.id, lessonId, nextState);
    if (nextState && updated.completedLessonIds.length >= allLessons.length) {
      notify('🎉 Congratulations! You reached 100% — your certificate is ready!');
    }
  };

  const sendAiMessage = async (promptText?: string) => {
    const text = (promptText ?? aiInput).trim();
    if (!text || !activeLesson || aiLoading) return;
    setAiInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setAiLoading(true);
    try {
      const res = await apiFetch('/api/ai/study-assistant', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          courseTitle: course.title,
          lessonTitle: activeLesson.title,
          lessonNotes: activeLesson.notes,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          provider: res.provider,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err: any) {
      notify(err.message || 'AI Assistant error', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const quickPrompts = [
    'Summarize this lesson',
    'Key takeaways',
    'Quiz me (3 questions)',
    'Explain like I am a beginner',
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#05070c]">
      {/* Compact Player Header */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-slate-800 bg-[#070a12]/95 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">My Learning</span>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-bold text-white">{course.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2.5">
            <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${progressPct === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-slate-300">{progressPct}%</span>
          </div>

          {progressPct === 100 && (
            <Link
              to={`/certificates/${course.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Award className="h-3.5 w-3.5" />
              Certificate
            </Link>
          )}

          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          >
            {sidebarOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Video & Lesson Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="aspect-video w-full bg-black border-b border-slate-800">
            {embedUrl ? (
              <iframe
                key={activeLesson?.id}
                src={embedUrl}
                title={activeLesson?.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No valid YouTube URL configured for this lesson.
              </div>
            )}
          </div>

          <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-6">
            {/* Lesson Title + Controls */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-medium text-indigo-400">
                  Lesson {activeIndex + 1} of {allLessons.length} • {activeLesson?.duration}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">{activeLesson?.title}</h2>
              </div>

              {activeLesson && (
                <button
                  onClick={() => handleToggleComplete(activeLesson.id)}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shrink-0 transition-colors ${
                    completedIds.has(activeLesson.id)
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                      : 'bg-indigo-600 text-white hover:bg-indigo-500'
                  }`}
                >
                  {completedIds.has(activeLesson.id) ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Completed
                    </>
                  ) : (
                    <>
                      <Circle className="h-4 w-4" />
                      Mark as Complete
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Prev / Next Navigation */}
            <div className="flex items-center justify-between gap-3 border-y border-slate-800/80 py-3">
              <button
                disabled={!prevLesson}
                onClick={() => prevLesson && setActiveLessonId(prevLesson.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous Lesson
              </button>
              <button
                onClick={() => {
                  setSidebarOpen(true);
                  setRightTab('ai');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ask AI Study Assistant
              </button>
              <button
                disabled={!nextLesson}
                onClick={() => nextLesson && setActiveLessonId(nextLesson.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30"
              >
                Next Lesson
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Lesson Notes */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-300 mb-2">
                Lesson Notes
              </h3>
              <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                {activeLesson?.notes || 'Watch the lesson above and use the AI Study Assistant sidebar for summaries, explanations, and quizzes.'}
              </p>
            </div>

            {/* Downloadable Resources */}
            {activeLesson?.resources && activeLesson.resources.length > 0 && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-300 mb-3">
                  Lesson Resources & Downloads
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {activeLesson.resources.map((res) => {
                    const isLocal = res.url.startsWith('/');
                    return (
                      <a
                        key={res.id}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        download={isLocal ? true : undefined}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 hover:border-indigo-500/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="h-4 w-4 text-indigo-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">{res.title}</p>
                            <p className="text-[10px] uppercase text-slate-500">
                              {res.type}{res.size ? ` • ${res.size}` : ''}
                            </p>
                          </div>
                        </div>
                        {isLocal ? (
                          <Download className="h-4 w-4 text-slate-400 shrink-0" />
                        ) : (
                          <ExternalLink className="h-4 w-4 text-slate-400 shrink-0" />
                        )}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Right Sidebar: Curriculum & Gemini AI Study Assistant */}
        {sidebarOpen && (
          <aside className="flex w-full flex-col border-t border-slate-800 bg-[#080c15] lg:w-[390px] lg:border-l lg:border-t-0 lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14">
            <div className="grid grid-cols-2 border-b border-slate-800">
              <button
                onClick={() => setRightTab('curriculum')}
                className={`flex items-center justify-center gap-1.5 py-3 text-xs font-semibold transition-colors ${
                  rightTab === 'curriculum'
                    ? 'border-b-2 border-indigo-500 text-white bg-slate-900/50'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Curriculum ({allLessons.length})
              </button>
              <button
                onClick={() => setRightTab('ai')}
                className={`flex items-center justify-center gap-1.5 py-3 text-xs font-semibold transition-colors ${
                  rightTab === 'ai'
                    ? 'border-b-2 border-indigo-500 text-indigo-300 bg-indigo-500/5'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Study Assistant
              </button>
            </div>

            {rightTab === 'curriculum' ? (
              <div className="flex-1 overflow-y-auto p-3 space-y-4">
                {course.sections.map((section) => (
                  <div key={section.id}>
                    <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {section.title}
                    </p>
                    <ul className="space-y-1">
                      {section.lessons.map((les) => {
                        const isActive = les.id === activeLesson?.id;
                        const isDone = completedIds.has(les.id);
                        return (
                          <li
                            key={les.id}
                            className={`flex items-start gap-2 rounded-xl p-2.5 transition-colors ${
                              isActive
                                ? 'bg-indigo-600/20 border border-indigo-500/40'
                                : 'hover:bg-slate-800/60 border border-transparent'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleComplete(les.id)}
                              className="mt-0.5 shrink-0"
                              title={isDone ? 'Mark incomplete' : 'Mark complete'}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                              ) : (
                                <Circle className="h-4 w-4 text-slate-500 hover:text-slate-300" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveLessonId(les.id)}
                              className="flex-1 text-left min-w-0"
                            >
                              <p className={`text-xs font-medium leading-snug ${isActive ? 'text-white' : 'text-slate-300'}`}>
                                {les.title}
                              </p>
                              <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                                <span className="font-mono">{les.duration}</span>
                                {les.resources?.length > 0 && (
                                  <span className="inline-flex items-center gap-0.5 text-indigo-400">
                                    <FileText className="h-2.5 w-2.5" />
                                    {les.resources.length} res
                                  </span>
                                )}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-1 flex-col min-h-[420px] lg:min-h-0">
                <div className="flex items-center justify-between border-b border-slate-800/70 bg-slate-950/50 px-4 py-2">
                  <span className="text-[11px] font-medium text-slate-400 truncate">
                    Context: {activeLesson?.title}
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    geminiConfigured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-500/20 text-indigo-300'
                  }`}>
                    {geminiConfigured ? 'Gemini Live' : 'AI Coach'}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl p-3.5 text-sm ${
                        msg.role === 'user'
                          ? 'ml-8 bg-indigo-600 text-white'
                          : 'mr-4 border border-slate-800 bg-slate-900/90 text-slate-200'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <p className="text-xs leading-relaxed">{msg.content}</p>
                      ) : (
                        <MarkdownLite content={msg.content} />
                      )}
                    </div>
                  ))}
                  {aiLoading && (
                    <div className="mr-8 flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 text-xs text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                      Thinking about this lesson...
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Quick Prompt Chips */}
                <div className="flex flex-wrap gap-1.5 border-t border-slate-800/60 px-3 pt-2.5 pb-1">
                  {quickPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendAiMessage(p)}
                      disabled={aiLoading}
                      className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] font-medium text-slate-300 hover:border-indigo-500/50 hover:text-white transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendAiMessage();
                  }}
                  className="flex gap-2 p-3"
                >
                  <input
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask Gemini about this lesson..."
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading || !aiInput.trim()}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
