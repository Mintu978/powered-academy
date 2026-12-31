import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Brain,
  Code2,
  ShieldCheck,
  Award,
  Layers,
  Database,
  Bot,
  Rocket,
  Star,
  Play,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CourseCard } from '../components/CourseCard';
import { countLessons } from '../lib/format';

export function HomePage() {
  const { courses, cms } = useApp();

  const publishedCourses = courses.filter((c) => c.isPublished);
  const featured =
    cms.featuredCourseIds?.length > 0
      ? cms.featuredCourseIds
          .map((id) => publishedCourses.find((c) => c.id === id))
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
      : publishedCourses.filter((c) => c.isFeatured).slice(0, 4);

  const totalLessons = publishedCourses.reduce((acc, c) => acc + countLessons(c), 0);
  const totalStudents = publishedCourses.reduce((acc, c) => acc + (c.enrolledCount || 0), 0);

  const categories = Array.from(new Set(publishedCourses.map((c) => c.category))).map((name) => {
    const count = publishedCourses.filter((c) => c.category === name).length;
    const iconMap: Record<string, React.ReactNode> = {
      Foundations: <Rocket className="h-5 w-5 text-sky-400" />,
      'Full-Stack AI': <Code2 className="h-5 w-5 text-indigo-400" />,
      'LLM Engineering': <Bot className="h-5 w-5 text-emerald-400" />,
      'Semantic Search & Vectors': <Database className="h-5 w-5 text-violet-400" />,
      'RAG & AI Agents': <Brain className="h-5 w-5 text-cyan-400" />,
      'Full-Stack Projects': <Layers className="h-5 w-5 text-amber-400" />,
    };
    return { name, count, icon: iconMap[name] || <Sparkles className="h-5 w-5 text-indigo-400" /> };
  });

  const valueProps = [
    {
      icon: <Brain className="h-6 w-6 text-indigo-400" />,
      title: 'Gemini AI Study Assistant',
      desc: 'Every lesson includes a context-aware AI tutor that summarizes videos, explains code simply, and quizzes you on demand.',
    },
    {
      icon: <Video className="h-6 w-6 text-emerald-400" />,
      title: '57+ Hands-On Video Lessons',
      desc: 'Curated YouTube-embedded masterclasses paired with downloadable PDFs, task lists, API docs, and full session notes.',
    },
    {
      icon: <ShieldCheck className="h-6 w-6 text-amber-400" />,
      title: 'Chapa, Telebirr & Bank Checkout',
      desc: 'Seamless local ETB & global USD pricing with Chapa gateway checkout plus manual receipt upload and instant admin unlock.',
    },
    {
      icon: <Award className="h-6 w-6 text-violet-400" />,
      title: 'Verified Completion Certificates',
      desc: 'Reach 100% progress on any course to automatically unlock a high-resolution, downloadable completion certificate.',
    },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Hero Section */}
      <section className="relative border-b border-slate-800/70 bg-grid-pattern">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-600/15 blur-[120px]" />
        <div className="pointer-events-none absolute top-40 right-0 h-[320px] w-[420px] rounded-full bg-violet-600/10 blur-[100px]" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            {cms.heroBadge && (
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-300 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{cms.heroBadge}</span>
              </div>
            )}

            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
              {cms.heroTitle}
            </h1>

            <p className="mt-6 text-base leading-relaxed text-slate-300 sm:text-lg">
              {cms.heroSubtitle}
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Link
                to="/courses"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-500 transition-all hover:-translate-y-0.5"
              >
                {cms.heroPrimaryCta || 'Explore Courses'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/courses/phase-4-orientation-essential-tools"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-7 py-3.5 text-sm font-semibold text-slate-100 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all"
              >
                <Play className="h-4 w-4 text-emerald-400" />
                {cms.heroSecondaryCta || 'Start Free Orientation'}
              </Link>
            </div>

            <div className="mt-14 grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-8 sm:gap-8">
              <div>
                <p className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {publishedCourses.length}
                </p>
                <p className="mt-1 text-xs text-slate-400 sm:text-sm">Structured Tracks</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {totalLessons}+
                </p>
                <p className="mt-1 text-xs text-slate-400 sm:text-sm">Video Lessons</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {totalStudents.toLocaleString()}+
                </p>
                <p className="mt-1 text-xs text-slate-400 sm:text-sm">Active Enrollments</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Propositions */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {valueProps.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6 transition-colors hover:border-slate-700"
            >
              <div className="mb-4 inline-flex rounded-xl border border-slate-700/80 bg-slate-900 p-3">
                {item.icon}
              </div>
              <h3 className="font-display text-base font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Courses */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Curated Tracks
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              Featured AI Engineering Courses
            </h2>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            View all courses
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {featured.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="border-y border-slate-800/70 bg-slate-950/60">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Browse by Track
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              Explore Course Categories
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                to={`/courses?category=${encodeURIComponent(cat.name)}`}
                className="group flex flex-col items-center rounded-2xl border border-slate-800 bg-slate-900/50 p-5 text-center transition-all hover:-translate-y-0.5 hover:border-indigo-500/40"
              >
                <div className="mb-3 rounded-xl border border-slate-800 bg-slate-950 p-3 group-hover:scale-110 transition-transform">
                  {cat.icon}
                </div>
                <span className="font-display text-sm font-semibold text-white">{cat.name}</span>
                <span className="mt-1 text-xs text-slate-400">
                  {cat.count} {cat.count === 1 ? 'course' : 'courses'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {cms.testimonials?.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Student Stories
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              Trusted by Builders Across Ethiopia & Beyond
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {cms.testimonials.map((t) => (
              <div
                key={t.id}
                className="flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6"
              >
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: t.rating || 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="flex-1 text-sm leading-relaxed text-slate-300">“{t.content}”</p>
                <div className="mt-6 flex items-center gap-3 border-t border-slate-800/80 pt-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/20 font-display text-xs font-bold text-indigo-300 border border-indigo-500/30">
                    {t.avatarInitials}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{t.name}</p>
                    <p className="text-xs text-slate-400">
                      {t.role} • {t.company}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/90 via-slate-900 to-violet-950/80 px-6 py-16 text-center sm:px-12">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 border border-indigo-400/30">
              <Users className="h-3.5 w-3.5" />
              Start Learning Today
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
              Ready to ship your next AI-powered product?
            </h2>
            <p className="mt-3 text-sm text-slate-300 sm:text-base">
              Create a free account to unlock the Phase 4 Orientation track immediately, or enroll in a flagship cohort using Chapa or Telebirr.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-3 text-sm font-bold text-slate-950 hover:bg-indigo-100 transition-colors"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/courses"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-7 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Browse Full Catalog
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
