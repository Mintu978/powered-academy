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
  FolderOpen,
  Sparkles,
  Award,
  ShieldCheck,
  X,
  Download,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { countLessons, formatCurrency, formatDate, formatTotalDuration, getCoursePrice } from '../lib/format';
import { getYouTubeEmbedUrl } from '../lib/youtube';
import { Lesson } from '../types';

/**
 * Evangadi-inspired Course Curriculum & Detail View:
 * - Clean circular/rounded orange-ring emblem header + description
 * - Full-width collapsible warm PEACH (#FCE4C8) week/section banners
 * - Nested crisp white sub-cards with semantic colored video / PDF / notes icons
 * - Numbered clickable lesson links opening the embedded YouTube preview or full player
 */
export function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { courses, reviews, currency, user, isEnrolled, getPendingRequest, enrollFree, addReview, notify } = useApp();

  const course = useMemo(
    () => courses.find((c) => c.slug === slug || c.id === slug),
    [courses, slug]
  );

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [openSubCards, setOpenSubCards] = useState<Record<string, boolean>>({});
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  if (!course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Course not found</h1>
        <Link to="/courses" className="mt-4 inline-flex rounded-lg bg-[#E6842A] px-5 py-2.5 text-sm font-bold text-white">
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
  const allResources = course.sections.flatMap((s) => s.lessons.flatMap((l) => l.resources || []));
  const firstPreview =
    course.sections.flatMap((s) => s.lessons).find((l) => l.isFreePreview) ||
    course.sections[0]?.lessons[0] ||
    null;

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const toggleSubCard = (key: string, defaultOpen = true) => {
    setOpenSubCards((prev) => ({ ...prev, [key]: !(prev[key] ?? defaultOpen) }));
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
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header label pill (exact frame_04 style) */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-display text-sm font-bold text-slate-800">Learning Materials</span>
        <span className="ev-pill-sky rounded-md px-2.5 py-1 text-[11.5px] font-semibold">
          Find course materials and documents.
        </span>
      </div>

      {/* Course Main Card Container (matches frame_07!) */}
      <div className="ev-card p-5 sm:p-8 space-y-8">
        {/* Top Phase Header with Circular Emblem */}
        <div className="flex flex-col lg:flex-row lg:items-start gap-6 justify-between border-b border-slate-100 pb-7">
          <div className="flex items-start gap-5 flex-1">
            <div className="flex h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E6842A] via-rose-500 to-amber-500 text-white font-display text-2xl font-extrabold ring-4 ring-[#FCE4C8]">
              AP
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="rounded bg-[#FFF3E6] px-2 py-0.5 text-[11px] font-bold text-[#D4731A]">
                  {course.category}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {course.level}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900">
                {course.title}
              </h1>
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-slate-500">
                {course.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {course.rating.toFixed(1)} ({course.reviewsCount})
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  {course.enrolledCount.toLocaleString()} students
                </span>
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5 text-[#E6842A]" />
                  {lessonsCount} lessons
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {totalDuration}
                </span>
              </div>
            </div>
          </div>

          {/* Right Action Purchase Box */}
          <div className="w-full lg:w-[290px] shrink-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline gap-2">
                <span className={`font-display text-2xl font-extrabold ${price.isFree ? 'text-emerald-600' : 'text-slate-900'}`}>
                  {formatCurrency(price.final, currency)}
                </span>
                {price.discountPercent > 0 && !price.isFree && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatCurrency(price.base, currency)}
                  </span>
                )}
              </div>
              {price.discountPercent > 0 && !price.isFree && (
                <span className="rounded bg-[#E6842A] px-2 py-0.5 text-[10.5px] font-bold text-white">
                  -{price.discountPercent}%
                </span>
              )}
            </div>

            {pendingReq && !enrolled && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                Payment <strong>{pendingReq.txRef}</strong> is <strong>Pending</strong> approval.
              </div>
            )}

            <button
              onClick={handlePrimaryAction}
              className={`flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold text-white shadow-sm transition-colors ${
                enrolled
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#E6842A] hover:bg-[#D4731A]'
              }`}
            >
              {enrolled ? (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Open Video Player
                </>
              ) : price.isFree ? (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Enroll Free & Watch
                </>
              ) : (
                'Buy Now (Chapa / Telebirr)'
              )}
            </button>

            {firstPreview && (
              <button
                onClick={() => setPreviewLesson(firstPreview)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:border-[#E6842A] hover:text-[#D4731A] transition-colors"
              >
                <Play className="h-3 w-3 text-rose-500" />
                Watch Free Preview
              </button>
            )}

            <div className="space-y-1.5 pt-2 border-t border-slate-200 text-[11px] text-slate-600">
              <div className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-[#E6842A]" /> Gemini AI Study Assistant</div>
              <div className="flex items-center gap-2"><Award className="h-3.5 w-3.5 text-amber-500" /> Completion Certificate at 100%</div>
              <div className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Lifetime Access on Approval</div>
            </div>
          </div>
        </div>

        {/* SIGNATURE EVANGADI WARM PEACH ACCORDION CURRICULUM */}
        <div className="space-y-4">
          {course.sections.map((section) => {
            const isSecOpen = openSections[section.id] ?? true;
            const secResources = section.lessons.flatMap((l) =>
              (l.resources || []).map((r) => ({ ...r, lessonTitle: l.title }))
            );
            const videosKey = `${section.id}-videos`;
            const resourcesKey = `${section.id}-resources`;
            const isVideosOpen = openSubCards[videosKey] ?? true;
            const isResOpen = openSubCards[resourcesKey] ?? true;

            return (
              <div key={section.id} className="overflow-hidden rounded-lg border border-[#F3D5B5]">
                {/* Peach Week Banner */}
                <button
                  onClick={() => toggleSection(section.id)}
                  className="ev-week-header flex w-full items-center justify-between px-5 py-3.5 text-left"
                >
                  <div>
                    <h2 className="font-display text-[15.5px] sm:text-base font-bold text-slate-900">
                      {section.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline text-xs font-medium text-slate-700">
                      {section.lessons.length} videos
                    </span>
                    {isSecOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-700" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-700" />
                    )}
                  </div>
                </button>

                {isSecOpen && (
                  <div className="bg-white p-4 sm:p-5 space-y-3">
                    {section.description && (
                      <p className="text-xs text-slate-500 pb-1">{section.description}</p>
                    )}

                    {/* Project Videos Sub-Card (Red video icon, exact frame_09 & frame_17 style!) */}
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <button
                        onClick={() => toggleSubCard(videosKey, true)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded bg-rose-50 text-rose-500">
                            <Play className="h-3.5 w-3.5 fill-rose-500" />
                          </span>
                          <span className="font-display text-[14px] font-bold text-slate-800">
                            Videos ({section.lessons.length})
                          </span>
                        </div>
                        {isVideosOpen ? (
                          <ChevronUp className="h-4 w-4 text-slate-500" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-500" />
                        )}
                      </button>

                      {isVideosOpen && (
                        <ul className="divide-y divide-slate-100 border-t border-slate-100 px-3 py-1">
                          {section.lessons.map((lesson) => {
                            const canWatch = enrolled || lesson.isFreePreview;
                            return (
                              <li key={lesson.id} className="flex items-center justify-between gap-3 px-2 py-2.5 hover:bg-[#FFF9F2] rounded-md transition-colors">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (enrolled) navigate(`/learn/${course.id}`);
                                    else if (lesson.isFreePreview) setPreviewLesson(lesson);
                                    else navigate(`/checkout/${course.id}`);
                                  }}
                                  className="flex items-center gap-2.5 text-left min-w-0 group flex-1"
                                >
                                  <span
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                                      canWatch ? 'bg-rose-50 text-rose-500' : 'bg-slate-100 text-slate-400'
                                    }`}
                                  >
                                    {canWatch ? <Play className="h-3 w-3 fill-current" /> : <Lock className="h-3 w-3" />}
                                  </span>
                                  <span className="truncate text-[13.5px] font-medium text-[#1E3A5F] group-hover:text-[#D4731A] transition-colors">
                                    {lesson.title}
                                  </span>
                                </button>
                                <div className="flex items-center gap-2.5 shrink-0">
                                  {lesson.isFreePreview && (
                                    <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
                                      Preview
                                    </span>
                                  )}
                                  <span className="font-mono text-[11px] text-slate-400">{lesson.duration}</span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    {/* Resource Files / PDFs / Class Notes Sub-Card (Amber folder icon, exact frame_07 & frame_17 style!) */}
                    {secResources.length > 0 && (
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <button
                          onClick={() => toggleSubCard(resourcesKey, true)}
                          className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-6 w-6 items-center justify-center rounded bg-amber-50 text-amber-500">
                              <FolderOpen className="h-3.5 w-3.5" />
                            </span>
                            <span className="font-display text-[14px] font-bold text-slate-800">
                              Project Resource Files & Notes ({secResources.length})
                            </span>
                          </div>
                          {isResOpen ? (
                            <ChevronUp className="h-4 w-4 text-slate-500" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-500" />
                          )}
                        </button>

                        {isResOpen && (
                          <ul className="divide-y divide-slate-100 border-t border-slate-100 px-3 py-1">
                            {secResources.map((res) => {
                              const isLocal = res.url.startsWith('/');
                              return (
                                <li key={res.id} className="px-2 py-2.5">
                                  <a
                                    href={res.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    download={isLocal ? true : undefined}
                                    className="flex items-center justify-between gap-3 group"
                                  >
                                    <span className="flex items-center gap-2.5 min-w-0">
                                      <FileText
                                        className={`h-4 w-4 shrink-0 ${
                                          res.type === 'pdf'
                                            ? 'text-rose-500'
                                            : res.type === 'notes'
                                              ? 'text-blue-500'
                                              : 'text-teal-600'
                                        }`}
                                      />
                                      <span className="truncate text-[13px] font-medium text-[#D4731A] group-hover:underline">
                                        {res.title}
                                      </span>
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                                      {res.size && <span>{res.size}</span>}
                                      {isLocal ? <Download className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                                    </span>
                                  </a>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Learning Outcomes & Prerequisites */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 border-t border-slate-100 pt-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
            <h3 className="font-display text-sm font-bold text-slate-900 mb-3">What you'll learn</h3>
            <ul className="space-y-2">
              {course.outcomes.map((o, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 mb-2">Prerequisites</h3>
              <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                {course.prerequisites.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
            <div className="border-t border-slate-200 pt-3 flex items-center gap-3">
              <img src={course.instructor.avatarUrl} alt={course.instructor.name} className="h-11 w-11 rounded-full object-cover border border-slate-200" />
              <div>
                <p className="text-xs font-bold text-slate-900">{course.instructor.name}</p>
                <p className="text-[11px] text-[#D4731A]">{course.instructor.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{allResources.length} downloadable resource files attached</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="border-t border-slate-100 pt-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Student Reviews ({courseReviews.length})
          </h3>
          <form onSubmit={handleReviewSubmit} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button type="button" key={star} onClick={() => setReviewRating(star)}>
                  <Star className={`h-4 w-4 ${star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your thoughts on this course..."
              className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:border-[#E6842A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingReview || !reviewComment.trim()}
              className="rounded-lg bg-[#E6842A] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D4731A] disabled:opacity-50"
            >
              {submittingReview ? 'Posting...' : 'Post Review'}
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {courseReviews.map((rev) => (
              <div key={rev.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{rev.userName}</span>
                  <span className="text-[11px] text-slate-400">{formatDate(rev.createdAt)}</span>
                </div>
                <div className="mt-1 flex gap-0.5">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-600">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Preview Video Modal */}
      {previewLesson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
          onClick={() => setPreviewLesson(null)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#FCE4C8] px-5 py-3.5">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#9A4A0B]">Free Lesson Preview</p>
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">{previewLesson.title}</h3>
              </div>
              <button onClick={() => setPreviewLesson(null)} className="rounded-lg p-1.5 text-slate-700 hover:bg-white/60">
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
                <div className="flex h-full items-center justify-center text-sm text-slate-300">
                  Invalid YouTube URL for this lesson.
                </div>
              )}
            </div>
            {previewLesson.notes && (
              <div className="border-t border-slate-100 px-5 py-3.5 text-xs text-slate-600">{previewLesson.notes}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
