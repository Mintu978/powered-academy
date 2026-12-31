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

  useEffect(() => {
    if (!activeLesson) return;
    setMessages([
      {
        id: `intro-${activeLesson.id}`,
        role: 'assistant',
        provider: geminiConfigured ? 'gemini' : 'local',
        timestamp: new Date().toISOString(),
        content: `Hi${user ? ` ${user.name.split(' ')[0]}` : ''}! I'm your **AI Study Assistant** for **${activeLesson.title}**. Ask a question about this lesson, or tap a quick prompt below!`,
      },
    ]);
  }, [activeLesson?.id, geminiConfigured, user?.name]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiLoading]);

  if (!course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Course not found</h1>
        <Link to="/courses" className="mt-4 inline-block font-semibold text-[#D4731A] underline">Back to Catalog</Link>
      </div>
    );
  }

  const enrolled = isEnrolled(course.id);
  const enrollment = getEnrollment(course.id);
  const completedIds = new Set(enrollment?.completedLessonIds || []);

  if (!enrolled && !activeLesson?.isFreePreview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4">
        <div className="ev-card max-w-md p-8 text-center">
          <Lock className="mx-auto h-10 w-10 text-[#E6842A] mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900">Course Locked</h1>
          <p className="mt-2 text-sm text-slate-500">Purchase this course or wait for admin approval to unlock all {allLessons.length} video lessons.</p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link to={`/checkout/${course.id}`} className="rounded-lg bg-[#E6842A] py-2.5 text-sm font-bold text-white hover:bg-[#D4731A]">
              Purchase Course
            </Link>
            <Link to={`/courses/${course.slug}`} className="rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700">
              Back to Curriculum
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
      notify('Congratulations! You reached 100% — your certificate is ready!');
    }
  };

  const sendAiMessage = async (promptText?: string) => {
    const text = (promptText ?? aiInput).trim();
    if (!text || !activeLesson || aiLoading) return;
    setAiInput('');

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', content: text, timestamp: new Date().toISOString() },
    ]);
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
        { id: `a-${Date.now()}`, role: 'assistant', content: res.reply, provider: res.provider, timestamp: new Date().toISOString() },
      ]);
    } catch (err: any) {
      notify(err.message || 'AI Assistant error', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const quickPrompts = ['Summarize this lesson', 'Key takeaways', 'Quiz me (3 questions)', 'Explain like I am a beginner'];

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA]">
      {/* Top Player Bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={`/courses/${course.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Curriculum</span>
          </Link>
          <h1 className="truncate font-display text-sm font-bold text-slate-900">{course.title}</h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2.5">
            <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${progressPct === 100 ? 'bg-emerald-500' : 'bg-[#E6842A]'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-xs font-bold text-slate-700">{progressPct}%</span>
          </div>

          {progressPct === 100 && (
            <Link
              to={`/certificates/${course.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
            >
              <Award className="h-3.5 w-3.5" />
              Certificate
            </Link>
          )}

          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 hover:bg-slate-100"
          >
            {sidebarOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Video & Notes Column */}
        <main className="flex-1 overflow-y-auto">
          <div className="aspect-video w-full bg-black border-b border-slate-200">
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
              <div className="flex h-full items-center justify-center text-sm text-slate-300">
                No valid YouTube URL configured for this lesson.
              </div>
            )}
          </div>

          <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#D4731A]">
                  Video {activeIndex + 1} of {allLessons.length} • {activeLesson?.duration}
                </p>
                <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  {activeLesson?.title}
                </h2>
              </div>

              {activeLesson && (
                <button
                  onClick={() => handleToggleComplete(activeLesson.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold shrink-0 transition-colors ${
                    completedIds.has(activeLesson.id)
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-[#E6842A] text-white hover:bg-[#D4731A]'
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

            <div className="ev-card flex items-center justify-between gap-2 px-3 py-2.5">
              <button
                disabled={!prevLesson}
                onClick={() => prevLesson && setActiveLessonId(prevLesson.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                onClick={() => {
                  setSidebarOpen(true);
                  setRightTab('ai');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF3E6] border border-[#F3D5B5] px-3 py-1.5 text-xs font-bold text-[#D4731A] hover:bg-[#FCE4C8]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ask AI Study Assistant
              </button>
              <button
                disabled={!nextLesson}
                onClick={() => nextLesson && setActiveLessonId(nextLesson.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-35"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="ev-card p-5">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Class Notes & Description
              </h3>
              <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {activeLesson?.notes || 'Watch the lesson above and use the AI Study Assistant sidebar for summaries, explanations, and quizzes.'}
              </p>
            </div>

            {activeLesson?.resources && activeLesson.resources.length > 0 && (
              <div className="ev-card p-5">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Downloadable Resources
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
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 hover:border-[#E6842A] transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="h-4 w-4 text-[#E6842A] shrink-0" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-800">{res.title}</p>
                            <p className="text-[10px] uppercase text-slate-400">
                              {res.type}{res.size ? ` • ${res.size}` : ''}
                            </p>
                          </div>
                        </div>
                        {isLocal ? <Download className="h-4 w-4 text-slate-400" /> : <ExternalLink className="h-4 w-4 text-slate-400" />}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Right Sidebar: Evangadi Peach-Header Curriculum & AI Study Assistant */}
        {sidebarOpen && (
          <aside className="flex w-full flex-col border-t border-slate-200 bg-white lg:w-[390px] lg:border-l lg:border-t-0 lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14">
            <div className="grid grid-cols-2 border-b border-slate-200">
              <button
                onClick={() => setRightTab('curriculum')}
                className={`flex items-center justify-center gap-1.5 py-3 text-xs font-bold transition-colors ${
                  rightTab === 'curriculum'
                    ? 'border-b-2 border-[#E6842A] text-[#D4731A] bg-[#FFF9F2]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Curriculum ({allLessons.length})
              </button>
              <button
                onClick={() => setRightTab('ai')}
                className={`flex items-center justify-center gap-1.5 py-3 text-xs font-bold transition-colors ${
                  rightTab === 'ai'
                    ? 'border-b-2 border-[#E6842A] text-[#D4731A] bg-[#FFF9F2]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Study Assistant
              </button>
            </div>

            {rightTab === 'curriculum' ? (
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {course.sections.map((section) => (
                  <div key={section.id} className="overflow-hidden rounded-lg border border-[#F3D5B5]">
                    <div className="bg-[#FCE4C8] px-3 py-2 text-[11px] font-bold text-slate-900">
                      {section.title}
                    </div>
                    <ul className="divide-y divide-slate-100 bg-white">
                      {section.lessons.map((les) => {
                        const isActive = les.id === activeLesson?.id;
                        const isDone = completedIds.has(les.id);
                        return (
                          <li
                            key={les.id}
                            className={`flex items-start gap-2 px-3 py-2.5 transition-colors ${
                              isActive ? 'bg-[#FFF3E6]' : 'hover:bg-slate-50'
                            }`}
                          >
                            <button type="button" onClick={() => handleToggleComplete(les.id)} className="mt-0.5 shrink-0">
                              {isDone ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <Circle className="h-4 w-4 text-slate-300 hover:text-slate-500" />
                              )}
                            </button>
                            <button type="button" onClick={() => setActiveLessonId(les.id)} className="flex-1 text-left min-w-0">
                              <p className={`text-xs font-medium leading-snug ${isActive ? 'text-[#B45309] font-bold' : 'text-slate-700'}`}>
                                {les.title}
                              </p>
                              <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400">
                                <span className="font-mono">{les.duration}</span>
                                {les.resources?.length > 0 && <span className="text-[#D4731A]">• {les.resources.length} resource</span>}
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
                <div className="flex items-center justify-between border-b border-slate-100 bg-[#FFF7ED] px-4 py-2">
                  <span className="text-[11px] font-medium text-slate-600 truncate">
                    {activeLesson?.title}
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    geminiConfigured ? 'bg-emerald-100 text-emerald-700' : 'bg-[#FCE4C8] text-[#9A4A0B]'
                  }`}>
                    {geminiConfigured ? 'Gemini Live' : 'AI Coach'}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl p-3.5 text-sm ${
                        msg.role === 'user'
                          ? 'ml-8 bg-[#E6842A] text-white'
                          : 'mr-4 border border-slate-200 bg-white text-slate-800 shadow-xs'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <p className="text-xs leading-relaxed font-medium">{msg.content}</p>
                      ) : (
                        <MarkdownLite content={msg.content} />
                      )}
                    </div>
                  ))}
                  {aiLoading && (
                    <div className="mr-8 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-[#E6842A]" />
                      Thinking...
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-white px-3 pt-2.5 pb-1">
                  {quickPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendAiMessage(p)}
                      disabled={aiLoading}
                      className="rounded-full border border-[#F3D5B5] bg-[#FFF7ED] px-2.5 py-1 text-[10px] font-semibold text-[#9A4A0B] hover:bg-[#FCE4C8]"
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
                  className="flex gap-2 p-3 bg-white"
                >
                  <input
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask Gemini about this lesson..."
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#E6842A] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading || !aiInput.trim()}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6842A] text-white hover:bg-[#D4731A] disabled:opacity-50"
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
