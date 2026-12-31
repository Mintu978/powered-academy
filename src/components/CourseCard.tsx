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
    <article className="group ev-card flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F0B27A] hover:shadow-md">
      <Link to={`/courses/${course.slug}`} className="relative aspect-video overflow-hidden bg-slate-100">
        <img
          src={course.thumbnailUrl}
          alt={course.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80';
          }}
        />
        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span className="rounded-md bg-white/95 px-2 py-0.5 text-[10.5px] font-bold text-[#2563EB] shadow-sm">
            {course.category}
          </span>
          <span className="rounded-md bg-slate-900/80 px-2 py-0.5 text-[10.5px] font-semibold text-white">
            {course.level}
          </span>
        </div>
        {price.discountPercent > 0 && !price.isFree && (
          <span className="absolute right-2.5 top-2.5 rounded-md bg-[#E6842A] px-2 py-0.5 text-[10.5px] font-bold text-white shadow-sm">
            -{price.discountPercent}%
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-medium text-slate-500">{course.instructor.name}</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {course.rating.toFixed(1)}
          </span>
        </div>

        <Link to={`/courses/${course.slug}`}>
          <h3 className="font-display text-[15.5px] font-bold leading-snug text-slate-900 group-hover:text-[#D4731A] transition-colors line-clamp-2">
            {course.title}
          </h3>
        </Link>

        <div className="mt-3 flex items-center gap-4 text-[11.5px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5 text-[#E6842A]" />
            {lessonsCount} lessons
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {duration}
          </span>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
            <div className="flex items-baseline gap-1.5">
              <span className={`font-display text-base font-extrabold ${price.isFree ? 'text-emerald-600' : 'text-slate-900'}`}>
                {formatCurrency(price.final, currency)}
              </span>
              {price.discountPercent > 0 && !price.isFree && (
                <span className="text-[11px] text-slate-400 line-through">
                  {formatCurrency(price.base, currency)}
                </span>
              )}
            </div>
            {pending && !enrolled && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                Pending
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-100 transition-colors"
            >
              View Course
            </Link>
            <button
              onClick={handleBuy}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold text-white transition-colors ${
                enrolled
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#E6842A] hover:bg-[#D4731A]'
              }`}
            >
              {enrolled ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Open
                </>
              ) : price.isFree ? (
                <>
                  <Play className="h-3 w-3" />
                  Start Free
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
