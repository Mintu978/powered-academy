import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Star,
  Clock,
  BookOpen,
  Users,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  Lock,
  FileText,
  Sparkles,
  Award,
  ShieldCheck,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { countLessons, formatCurrency, formatDate, formatTotalDuration, getCoursePrice } from '../lib/format';
import { getYouTubeEmbedUrl } from '../lib/youtube';
import { Lesson } from '../types';

export function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { courses, reviews, currency, user, isEnrolled, getPendingRequest, enrollFree, addReview, notify } = useApp();

  const course = useMemo(
    () => courses.find((c) => c.slug === slug || c.id === slug),
    [courses, slug]
  );

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Course not found</h1>
        <Link to="/courses" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </div>
    );
  }

  const courseReviews = reviews.filter((r) => r.courseId === course.id);
  const price = getCoursePrice(course, currency);
  const lessonsCount = countLessons(course);
  const totalDuration = formatTotalDuration(course);
  const enrolled = isEnrolled(course.id);
  const pendingReq = getPendingRequest(course.id);
  const firstPreview =
    course.sections.flatMap((s) => s.lessons).find((l) => l.isFreePreview) ||
    course.sections[0]?.lessons[0] ||
    null;

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const handlePrimaryAction = async () => {
    if (enrolled) {
      navigate(`/learn/${course.id}`);
      return;
    }
    if (price.isFree) {
      if (!user) {
        notify('Sign in to enroll in this free course.', 'info');
        navigate(`/login?redirect=/courses/${course.slug}`);
        return;
      }
      await enrollFree(course.id);
      navigate(`/learn/${course.id}`);
      return;
    }
    navigate(`/checkout/${course.id}`);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify('Please sign in to leave a review.', 'info');
      navigate(`/login?redirect=/courses/${course.slug}`);
      return;
    }
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      await addReview(course.id, reviewRating, reviewComment);
      setReviewComment('');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Hero Banner */}
      <section className="border-b border-slate-800/80 bg-gradient-to-b from-slate-900/90 via-[#0b0f19] to-[#07090f]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Link to="/courses" className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Courses
          </Link>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="rounded-md bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 text-xs font-semibold text-indigo-300">
                  {course.category}
                </span>
                <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
                  {course.level}
                </span>
                {price.isFree && (
                  <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    Free Course
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {course.title}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-300">{course.subtitle}</p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-sm text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {course.rating.toFixed(1)}
                  <span className="font-normal text-slate-400">({course.reviewsCount} reviews)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-indigo-400" />
                  {course.enrolledCount.toLocaleString()} students
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-indigo-400" />
                  {lessonsCount} lessons
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-indigo-400" />
                  {totalDuration}
                </span>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <img
                  src={course.instructor.avatarUrl}
                  alt={course.instructor.name}
                  className="h-10 w-10 rounded-full object-cover border border-slate-700"
                />
                <div className="text-sm">
                  <p className="font-semibold text-white">{course.instructor.name}</p>
                  <p className="text-xs text-slate-400">{course.instructor.title}</p>
                </div>
              </div>
            </div>

            {/* Sticky Purchase Card */}
            <div className="lg:col-span-1">
              <div className="lg:sticky lg:top-24 overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl">
                <div className="relative aspect-video bg-slate-950">
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                  {firstPreview && (
                    <button
                      onClick={() => setPreviewLesson(firstPreview)}
                      className="group absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 hover:bg-slate-950/40 transition-colors"
                    >
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-600/40 transition-transform group-hover:scale-110">
                        <Play className="h-6 w-6 fill-white ml-0.5" />
                      </div>
                      <span className="mt-2.5 text-xs font-semibold text-white">Preview this course</span>
                    </button>
                  )}
                </div>

                <div className="p-6">
                  <div className="flex items-baseline gap-2.5">
                    <span className={`font-display text-3xl font-bold ${price.isFree ? 'text-emerald-400' : 'text-white'}`}>
                      {formatCurrency(price.final, currency)}
                    </span>
                    {price.discountPercent > 0 && !price.isFree && (
                      <>
                        <span className="text-sm text-slate-500 line-through">
                          {formatCurrency(price.base, currency)}
                        </span>
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                          {price.discountPercent}% OFF
                        </span>
                      </>
                    )}
                  </div>

                  {pendingReq && !enrolled && (
                    <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                      Your purchase request (<strong>{pendingReq.txRef}</strong>) is currently <strong>Pending</strong> admin approval.
                    </div>
                  )}

                  <button
                    onClick={handlePrimaryAction}
                    className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition-all ${
                      enrolled
                        ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25'
                        : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/25'
                    }`}
                  >
                    {enrolled ? (
                      <>
                        <Play className="h-4 w-4" />
                        Open Course Player
                      </>
                    ) : price.isFree ? (
                      <>
                        <Play className="h-4 w-4" />
                        Enroll for Free
                      </>
                    ) : pendingReq ? (
                      'View / Submit Payment'
                    ) : (
                      'Buy Now (Chapa / Telebirr)'
                    )}
                  </button>

                  {!enrolled && !price.isFree && (
                    <p className="mt-2.5 text-center text-[11px] text-slate-400">
                      Pay via Chapa, Telebirr, or CBE Bank • Instant unlock on approval
                    </p>
                  )}

                  <div className="mt-6 space-y-2.5 border-t border-slate-800 pt-5 text-xs text-slate-300">
                    <p className="font-semibold text-white mb-2">This course includes:</p>
                    <div className="flex items-center gap-2">
                      <Play className="h-4 w-4 text-indigo-400 shrink-0" />
                      <span>{lessonsCount} embedded HD YouTube lessons ({totalDuration})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />
                      <span>Gemini AI Study Assistant inside every lesson</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-indigo-400 shrink-0" />
                      <span>Downloadable PDFs, class notes & GitHub repos</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-indigo-400 shrink-0" />
                      <span>Downloadable completion certificate at 100%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0" />
                      <span>Lifetime access once approved</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-12">
            {/* About */}
            <section>
              <h2 className="font-display text-2xl font-bold text-white mb-3">About this course</h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">{course.description}</p>
            </section>

            {/* Outcomes */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
              <h2 className="font-display text-xl font-bold text-white mb-4">What you'll learn</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {course.outcomes.map((o, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{o}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Prerequisites */}
            {course.prerequisites?.length > 0 && (
              <section>
                <h2 className="font-display text-xl font-bold text-white mb-3">Prerequisites</h2>
                <ul className="space-y-2 text-sm text-slate-300 list-disc pl-5">
                  {course.prerequisites.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Full Curriculum Accordion */}
            <section>
              <div className="flex items-end justify-between mb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Course Curriculum</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {course.sections.length} sections • {lessonsCount} lessons • {totalDuration} total length
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {course.sections.map((section) => {
                  const isOpen = openSections[section.id] ?? true;
                  return (
                    <div key={section.id} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/40">
                      <button
                        onClick={() => toggleSection(section.id)}
                        className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-slate-800/40 transition-colors"
                      >
                        <div>
                          <h3 className="font-display text-base font-bold text-white">{section.title}</h3>
                          {section.description && (
                            <p className="mt-0.5 text-xs text-slate-400">{section.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0 ml-4">
                          <span className="text-xs text-slate-400">{section.lessons.length} lessons</span>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <ul className="divide-y divide-slate-800/70 border-t border-slate-800">
                          {section.lessons.map((lesson) => {
                            const canWatch = enrolled || lesson.isFreePreview;
                            return (
                              <li
                                key={lesson.id}
                                className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm hover:bg-slate-800/25 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {canWatch ? (
                                    <Play className="h-4 w-4 text-indigo-400 shrink-0" />
                                  ) : (
                                    <Lock className="h-4 w-4 text-slate-500 shrink-0" />
                                  )}
                                  <span className="truncate text-slate-200">{lesson.title}</span>
                                  {lesson.resources?.length > 0 && (
                                    <span className="hidden sm:inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                                      <FileText className="h-3 w-3 text-indigo-400" />
                                      {lesson.resources.length}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  {lesson.isFreePreview && (
                                    <button
                                      onClick={() => setPreviewLesson(lesson)}
                                      className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-colors"
                                    >
                                      Preview
                                    </button>
                                  )}
                                  <span className="font-mono text-xs text-slate-400">{lesson.duration}</span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Instructor Bio */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
              <h2 className="font-display text-xl font-bold text-white mb-4">Instructor</h2>
              <div className="flex flex-col sm:flex-row gap-5">
                <img
                  src={course.instructor.avatarUrl}
                  alt={course.instructor.name}
                  className="h-20 w-20 rounded-2xl object-cover border border-slate-700 shrink-0"
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-white">{course.instructor.name}</h3>
                  <p className="text-sm text-indigo-400">{course.instructor.title}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{course.instructor.bio}</p>
                </div>
              </div>
            </section>

            {/* Student Reviews */}
            <section>
              <h2 className="font-display text-2xl font-bold text-white mb-5">
                Student Reviews ({courseReviews.length})
              </h2>

              <form onSubmit={handleReviewSubmit} className="mb-8 rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-4">
                <p className="text-sm font-semibold text-white">Leave a review</p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-5 w-5 ${star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={3}
                  placeholder="Share what you liked about this course..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingReview || !reviewComment.trim()}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </form>

              <div className="space-y-4">
                {courseReviews.length === 0 ? (
                  <p className="text-sm text-slate-400">No reviews yet. Be the first to review this course!</p>
                ) : (
                  courseReviews.map((rev) => (
                    <div key={rev.id} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-white">{rev.userName}</p>
                        <span className="text-xs text-slate-500">{formatDate(rev.createdAt)}</span>
                      </div>
                      <div className="mt-1 flex gap-0.5">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <p className="mt-2.5 text-sm text-slate-300">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Free Preview Video Modal */}
      {previewLesson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => setPreviewLesson(null)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  Free Lesson Preview
                </p>
                <h3 className="font-display text-base font-bold text-white">{previewLesson.title}</h3>
              </div>
              <button
                onClick={() => setPreviewLesson(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              {getYouTubeEmbedUrl(previewLesson.youtubeUrl, true) ? (
                <iframe
                  src={getYouTubeEmbedUrl(previewLesson.youtubeUrl, true)!}
                  title={previewLesson.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  Invalid YouTube URL for this lesson.
                </div>
              )}
            </div>
            {previewLesson.notes && (
              <div className="border-t border-slate-800 px-5 py-4 text-sm text-slate-300">
                {previewLesson.notes}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
