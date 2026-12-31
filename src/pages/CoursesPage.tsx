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
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Course Catalog</h1>
        <span className="ev-pill-sky rounded-md px-2.5 py-1 text-xs font-semibold">
          Find course materials and documents.
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="ev-card p-4 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses (Netflix Clone, ChatGPT, Embeddings, RAG, Abe Garage)..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:border-[#E6842A] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#E6842A] focus:outline-none"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as 'All' | 'Free' | 'Paid')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#E6842A] focus:outline-none"
            >
              <option value="All">Any Price</option>
              <option value="Free">Free</option>
              <option value="Paid">Paid</option>
            </select>

            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#E6842A] focus:outline-none"
            >
              <option value={0}>Any Rating</option>
              <option value={4.5}>4.5+ Stars</option>
              <option value={4.8}>4.8+ Stars</option>
              <option value={5}>5.0 Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#E6842A] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rating">Highest Rated</option>
              <option value="students">Most Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  category === cat
                    ? 'bg-[#E6842A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-[#F0B27A] hover:text-[#D4731A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          {hasFilters && (
            <button onClick={clearFilters} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline">
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Showing <strong className="text-slate-800">{filtered.length}</strong> of {published.length} courses
      </div>

      {filtered.length === 0 ? (
        <div className="ev-card p-16 text-center">
          <p className="font-display text-lg font-bold text-slate-900">No courses match your filters</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing active filters or searching another topic.</p>
          <button onClick={clearFilters} className="mt-4 rounded-lg bg-[#E6842A] px-5 py-2 text-xs font-bold text-white">
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
