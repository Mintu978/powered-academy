import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, BookOpen, Star, Play, CheckCircle2 } from 'lucide-react';
import { Course } from '../types';
import { useApp } from '../context/AppContext';
import { countLessons, formatCurrency, formatTotalDuration, getCoursePrice } from '../lib/format';

export function CourseCard({ course }: { course: Course }) {
  const { currency, isEnrolled, getPendingRequest, enrollFree, user, notify } = useApp();
  const navigate = useNavigate();
  const price = getCoursePrice(course, currency);
  const lessonsCount = countLessons(course);
  const duration = formatTotalDuration(course);
  const enrolled = isEnrolled(course.id);
  const pending = getPendingRequest(course.id);

  const handleBuy = async () => {
    if (enrolled) {
      navigate(`/learn/${course.id}`);
      return;
    }
    if (price.isFree) {
      if (!user) {
        notify('Please sign in to enroll in this free course.', 'info');
        navigate(`/login?redirect=/courses/${course.slug}`);
        return;
      }
      await enrollFree(course.id);
      navigate(`/learn/${course.id}`);
      return;
    }
    navigate(`/checkout/${course.id}`);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/50 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-2xl hover:shadow-indigo-950/40">
      <Link to={`/courses/${course.slug}`} className="relative aspect-video overflow-hidden bg-slate-950">
        <img
          src={course.thumbnailUrl}
          alt={course.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-md bg-slate-950/85 px-2.5 py-1 text-[11px] font-semibold text-indigo-300 backdrop-blur-sm border border-indigo-500/25">
            {course.category}
          </span>
          <span className="rounded-md bg-slate-950/85 px-2 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-sm border border-slate-700/70">
            {course.level}
          </span>
        </div>
        {price.discountPercent > 0 && !price.isFree && (
          <span className="absolute right-3 top-3 rounded-md bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-slate-950">
            -{price.discountPercent}%
          </span>
        )}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-medium text-amber-300">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span>{course.rating.toFixed(1)}</span>
          <span className="text-slate-400">({course.reviewsCount})</span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link to={`/courses/${course.slug}`}>
          <h3 className="font-display text-lg font-bold leading-snug text-white group-hover:text-indigo-300 transition-colors line-clamp-2">
            {course.title}
          </h3>
        </Link>
        <p className="mt-2 text-xs font-medium text-slate-400">by {course.instructor.name}</p>

        <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
            {lessonsCount} lessons
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-indigo-400" />
            {duration}
          </span>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between border-t border-slate-800/80 pt-4">
            <div className="flex items-baseline gap-2">
              <span className={`font-display text-lg font-bold ${price.isFree ? 'text-emerald-400' : 'text-white'}`}>
                {formatCurrency(price.final, currency)}
              </span>
              {price.discountPercent > 0 && !price.isFree && (
                <span className="text-xs text-slate-500 line-through">
                  {formatCurrency(price.base, currency)}
                </span>
              )}
            </div>
            {pending && !enrolled && (
              <span className="text-[11px] font-medium text-amber-400">Pending approval</span>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 hover:text-white transition-colors"
            >
              View Course
            </Link>
            <button
              onClick={handleBuy}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                enrolled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-indigo-600 text-white hover:bg-indigo-500'
              }`}
            >
              {enrolled ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Continue
                </>
              ) : price.isFree ? (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Enroll Free
                </>
              ) : (
                'Buy Now'
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
