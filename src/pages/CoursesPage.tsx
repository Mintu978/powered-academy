import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CourseCard } from '../components/CourseCard';
import { getCoursePrice } from '../lib/format';

export function CoursesPage() {
  const { courses, currency } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [level, setLevel] = useState('All');
  const [priceFilter, setPriceFilter] = useState<'All' | 'Free' | 'Paid'>('All');
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'featured' | 'rating' | 'price-asc' | 'price-desc' | 'students'>('featured');

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) setCategory(paramCat);
  }, [searchParams]);

  const published = useMemo(() => courses.filter((c) => c.isPublished), [courses]);
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(published.map((c) => c.category)))],
    [published]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published
      .filter((c) => {
        if (category !== 'All' && c.category !== category) return false;
        if (level !== 'All' && c.level !== level) return false;
        const p = getCoursePrice(c, currency);
        if (priceFilter === 'Free' && !p.isFree) return false;
        if (priceFilter === 'Paid' && p.isFree) return false;
        if (minRating > 0 && c.rating < minRating) return false;
        if (q) {
          const hay = `${c.title} ${c.subtitle} ${c.category} ${c.instructor.name} ${(c.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'students') return b.enrolledCount - a.enrolledCount;
        if (sortBy === 'price-asc') return getCoursePrice(a, currency).final - getCoursePrice(b, currency).final;
        if (sortBy === 'price-desc') return getCoursePrice(b, currency).final - getCoursePrice(a, currency).final;
        return Number(b.isFeatured) - Number(a.isFeatured);
      });
  }, [published, category, level, priceFilter, minRating, query, sortBy, currency]);

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setLevel('All');
    setPriceFilter('All');
    setMinRating(0);
    setSortBy('featured');
    setSearchParams({});
  };

  const hasFilters = query || category !== 'All' || level !== 'All' || priceFilter !== 'All' || minRating > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
          Course Catalog
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
          Learn AI-Powered Full-Stack Engineering
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
          Filter by category, level, price, or rating. Every course embeds curated YouTube lessons, downloadable resources, and our AI Study Assistant.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="mb-8 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses, topics (RAG, ChatGPT, Embeddings, Abe Garage)..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as 'All' | 'Free' | 'Paid')}
              className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">Any Price</option>
              <option value="Free">Free</option>
              <option value="Paid">Paid</option>
            </select>

            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value={0}>Any Rating</option>
              <option value={4.5}>4.5+ Stars</option>
              <option value={4.8}>4.8+ Stars</option>
              <option value={5}>5.0 Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rating">Highest Rated</option>
              <option value="students">Most Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  category === cat
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="mb-5 flex items-center justify-between text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Showing <strong className="text-white">{filtered.length}</strong> of {published.length} courses
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 p-16 text-center">
          <p className="font-display text-lg font-bold text-white">No courses match your filters</p>
          <p className="mt-1 text-sm text-slate-400">Try broadening your search query or clearing active filters.</p>
          <button
            onClick={clearFilters}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
