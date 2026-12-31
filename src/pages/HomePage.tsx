import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Rocket,
  ChevronRight,
  Star,
  Brain,
  ShieldCheck,
  Award,
  Video,
  Code2,
  Bot,
  Database,
  Layers,
  Play,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CourseCard } from '../components/CourseCard';
import { countLessons, formatTotalDuration } from '../lib/format';

function useCountdown() {
  const [secs, setSecs] = useState(20 * 3600 + 19 * 60 + 28);
  useEffect(() => {
    const id = setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  const days = Math.floor(secs / 86400);
  const hrs = Math.floor((secs % 86400) / 3600);
  const min = Math.floor((secs % 3600) / 60);
  const sec = secs % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return { days: pad(days), hrs: pad(hrs), min: pad(min), sec: pad(sec) };
}

export function HomePage() {
  const { courses, cms, user, enrollments } = useApp();
  const countdown = useCountdown();

  const publishedCourses = courses.filter((c) => c.isPublished);
  const featured =
    cms.featuredCourseIds?.length > 0
      ? cms.featuredCourseIds
          .map((id) => publishedCourses.find((c) => c.id === id))
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
      : publishedCourses.filter((c) => c.isFeatured).slice(0, 4);

  const totalLessons = publishedCourses.reduce((acc, c) => acc + countLessons(c), 0);
  const myEnrolledCount = user ? enrollments.filter((e) => e.userId === user.id).length : 0;

  const trackIcons = [
    <Play className="h-6 w-6 text-[#E6842A]" key="p" />,
    <Code2 className="h-6 w-6 text-rose-500" key="c" />,
    <Bot className="h-6 w-6 text-emerald-600" key="b" />,
    <Database className="h-6 w-6 text-violet-600" key="d" />,
    <Brain className="h-6 w-6 text-sky-600" key="br" />,
    <Layers className="h-6 w-6 text-amber-600" key="l" />,
  ];

  const trackRingBg = [
    'bg-[#FFF3E6] border-[#F6D3AD]',
    'bg-rose-50 border-rose-200',
    'bg-emerald-50 border-emerald-200',
    'bg-violet-50 border-violet-200',
    'bg-sky-50 border-sky-200',
    'bg-amber-50 border-amber-200',
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* Evangadi-style Launchpad / Hero Countdown Banner Card */}
      <section className="ev-card p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#FFF3E6] border border-[#F6D3AD]">
          <Rocket className="h-10 w-10 text-[#E6842A]" />
        </div>

        <div className="flex-1 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF3E6] px-2.5 py-1 text-[11px] font-bold text-[#D4731A]">
            {cms.heroBadge || 'AI Cohort Launchpad'}
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[26px]">
            {cms.heroTitle}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-slate-500">
            {cms.heroSubtitle}
          </p>
        </div>

        <div className="w-full md:w-auto flex flex-col items-start md:items-center shrink-0 gap-2.5 border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
          <span className="text-[11px] font-semibold text-slate-500">Next Cohort Enrollment</span>
          <div className="flex items-center gap-2 font-mono text-xl sm:text-2xl font-bold text-[#1E3A5F]">
            <div className="text-center">
              <span>{countdown.days}</span>
              <span className="block font-sans text-[9.5px] font-medium text-slate-400">days</span>
            </div>
            <span className="text-slate-300 -mt-3">:</span>
            <div className="text-center">
              <span>{countdown.hrs}</span>
              <span className="block font-sans text-[9.5px] font-medium text-slate-400">hrs</span>
            </div>
            <span className="text-slate-300 -mt-3">:</span>
            <div className="text-center">
              <span>{countdown.min}</span>
              <span className="block font-sans text-[9.5px] font-medium text-slate-400">min</span>
            </div>
            <span className="text-slate-300 -mt-3">:</span>
            <div className="text-center">
              <span>{countdown.sec}</span>
              <span className="block font-sans text-[9.5px] font-medium text-slate-400">sec</span>
            </div>
          </div>
          <Link
            to="/courses"
            className="w-full md:w-auto inline-flex items-center justify-center rounded-lg bg-[#E6842A] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#D4731A] transition-colors"
          >
            {cms.heroPrimaryCta || 'Explore Courses'}
          </Link>
        </div>
      </section>

      {/* My Courses — Featured Program Card (exact frame_01 style) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-lg font-extrabold text-slate-900">My Courses</h2>
          <span className="ev-pill-sky rounded-md px-2.5 py-1 text-[11.5px] font-semibold">
            Unlock Your Potential, One Course at a Time
          </span>
        </div>

        <Link
          to="/courses/week-1-intro-ai-app-dev-netflix-clone"
          className="ev-card group flex flex-col sm:flex-row sm:items-center gap-5 p-6 transition-all hover:border-[#F0B27A] hover:shadow-md"
        >
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E6842A] to-rose-500 text-white font-display text-xl font-extrabold shadow-sm">
            AP
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-xl font-extrabold text-slate-900 group-hover:text-[#D4731A] transition-colors">
              AI Powered Fullstack Application Development
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">
              {publishedCourses.length} Structured Tracks • {totalLessons} Embedded YouTube Lessons • Downloadable PDFs & Notes
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                {user && myEnrolledCount > 0 ? `${myEnrolledCount} Enrolled` : 'Open Enrollment'}
              </span>
              <span className="ev-pill-sky rounded-md px-2.5 py-0.5 text-[11px] font-semibold">
                Chapa & Telebirr
              </span>
              <span className="rounded-md bg-[#FFF3E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#D4731A]">
                Gemini AI Assistant
              </span>
            </div>
          </div>
          <ChevronRight className="hidden sm:block h-5 w-5 text-slate-400 group-hover:text-[#E6842A] group-hover:translate-x-0.5 transition-all shrink-0" />
        </Link>
      </section>

      {/* Phase Curriculum Roadmap List (exact frame_03 style) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Program Roadmap
            </h2>
            <span className="ev-pill-sky rounded-md px-2.5 py-1 text-[11.5px] font-semibold">
              Chart Your Course to Success
            </span>
          </div>
          <Link to="/courses" className="text-xs font-bold text-[#D4731A] hover:underline">
            View full catalog →
          </Link>
        </div>

        <div className="space-y-3">
          {publishedCourses.map((course, idx) => (
            <Link
              key={course.id}
              to={`/courses/${course.slug}`}
              className="ev-card group flex items-center gap-4 p-4 sm:p-5 transition-all hover:border-[#F0B27A] hover:shadow-md"
            >
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 ${
                  trackRingBg[idx % trackRingBg.length]
                }`}
              >
                {trackIcons[idx % trackIcons.length]}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-[15.5px] sm:text-base font-bold text-slate-900 group-hover:text-[#D4731A] transition-colors">
                  {course.title}
                </h3>
                <p className="mt-1 text-xs sm:text-[13px] text-slate-500 line-clamp-2">
                  {course.subtitle}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700 font-semibold">{course.level}</span>
                  <span>• {countLessons(course)} lessons</span>
                  <span>• {formatTotalDuration(course)}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                    • <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {course.rating.toFixed(1)}
                  </span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-[#E6842A] shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Courses Grid ("Other Courses" section) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-lg font-extrabold text-slate-900">Other Courses</h2>
          <span className="ev-pill-sky rounded-md px-2.5 py-1 text-[11.5px] font-semibold">
            Broaden Your Knowledge with Other Courses
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {featured.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>

      {/* Value Props Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: <Brain className="h-5 w-5 text-[#E6842A]" />, title: 'AI Study Assistant', desc: 'Context-aware Gemini tutor inside every lesson.' },
          { icon: <Video className="h-5 w-5 text-rose-500" />, title: '57+ Video Lessons', desc: 'Embedded YouTube lessons with PDFs & class notes.' },
          { icon: <ShieldCheck className="h-5 w-5 text-emerald-600" />, title: 'Chapa & Telebirr', desc: 'Local ETB & USD checkout with manual receipt upload.' },
          { icon: <Award className="h-5 w-5 text-amber-600" />, title: 'Certificates', desc: 'Auto-generated downloadable PNG/PDF certificates.' },
        ].map((item) => (
          <div key={item.title} className="ev-card p-5 flex items-start gap-3.5">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 shrink-0">{item.icon}</div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{item.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Testimonials */}
      {cms.testimonials?.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-extrabold text-slate-900">Student Reviews</h2>
            <span className="ev-pill-sky rounded-md px-2.5 py-1 text-[11.5px] font-semibold">
              From Developers Building Real AI Apps
            </span>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {cms.testimonials.map((t) => (
              <div key={t.id} className="ev-card p-5 flex flex-col">
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: t.rating || 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="flex-1 text-[13px] leading-relaxed text-slate-600">“{t.content}”</p>
                <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF3E6] text-xs font-bold text-[#D4731A]">
                    {t.avatarInitials}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{t.name}</p>
                    <p className="text-[11px] text-slate-500">{t.role} • {t.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
