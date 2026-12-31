import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Save,
  X,
  Video,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../../components/StatusBadge';
import { countLessons, formatCurrency, slugify } from '../../lib/format';
import { getYouTubeThumbnailUrl } from '../../lib/youtube';
import { Course, CourseLevel, Lesson, Section } from '../../types';

function createEmptyCourse(): Course {
  return {
    id: '',
    slug: '',
    title: '',
    subtitle: '',
    description: '',
    category: 'Full-Stack AI',
    level: 'Beginner',
    thumbnailUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80',
    priceETB: 3000,
    priceUSD: 28,
    discountPercent: 0,
    instructor: {
      name: 'Evangadi Tech Team',
      title: 'Senior AI & Full-Stack Instructor',
      bio: 'Practicing engineer teaching real-world AI-powered applications.',
      avatarUrl: 'https://ui-avatars.com/api/?name=ET&background=4f46e5&color=fff',
    },
    outcomes: ['Build production-ready AI features end-to-end'],
    prerequisites: ['Basic HTML, CSS, and JavaScript'],
    sections: [
      {
        id: `sec-${Date.now()}`,
        title: 'Module 1: Getting Started',
        description: '',
        lessons: [
          {
            id: `les-${Date.now()}`,
            title: 'Lesson 1: Welcome & Overview',
            youtubeUrl: '',
            duration: '15:00',
            notes: '',
            isFreePreview: true,
            resources: [],
          },
        ],
      },
    ],
    rating: 5.0,
    reviewsCount: 0,
    enrolledCount: 0,
    isPublished: true,
    isFeatured: false,
    tags: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function AdminCoursesTab() {
  const { courses, currency, apiFetch, refresh, notify } = useApp();
  const [editing, setEditing] = useState<Course | null>(null);
  const [editorTab, setEditorTab] = useState<'details' | 'curriculum'>('details');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!editing || !editing.title.trim()) {
      notify('Course title is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload: Course = {
        ...editing,
        slug: editing.slug.trim() || slugify(editing.title),
      };
      if (editing.id) {
        await apiFetch(`/api/admin/courses/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify(`Updated "${payload.title}"!`);
      } else {
        await apiFetch('/api/admin/courses', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify(`Created "${payload.title}"!`);
      }
      await refresh();
      setEditing(null);
    } catch (err: any) {
      notify(err.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (course: Course) => {
    await apiFetch(`/api/admin/courses/${course.id}/duplicate`, { method: 'POST' });
    await refresh();
    notify(`Duplicated "${course.title}" as draft.`);
  };

  const handleTogglePublish = async (course: Course) => {
    await apiFetch(`/api/admin/courses/${course.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isPublished: !course.isPublished }),
    });
    await refresh();
    notify(course.isPublished ? 'Course unpublished.' : 'Course published!');
  };

  const handleDelete = async (course: Course) => {
    if (!window.confirm(`Delete "${course.title}" permanently?`)) return;
    await apiFetch(`/api/admin/courses/${course.id}`, { method: 'DELETE' });
    await refresh();
    notify(`Deleted "${course.title}".`, 'info');
  };

  // Curriculum mutations
  const addSection = () => {
    if (!editing) return;
    const next: Section = {
      id: `sec-${Date.now()}`,
      title: `Module ${editing.sections.length + 1}: New Section`,
      description: '',
      lessons: [],
    };
    setEditing({ ...editing, sections: [...editing.sections, next] });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    if (!editing) return;
    const target = idx + dir;
    if (target < 0 || target >= editing.sections.length) return;
    const copy = [...editing.sections];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setEditing({ ...editing, sections: copy });
  };

  const updateSection = (idx: number, patch: Partial<Section>) => {
    if (!editing) return;
    const copy = [...editing.sections];
    copy[idx] = { ...copy[idx], ...patch };
    setEditing({ ...editing, sections: copy });
  };

  const deleteSection = (idx: number) => {
    if (!editing) return;
    setEditing({ ...editing, sections: editing.sections.filter((_, i) => i !== idx) });
  };

  const addLesson = (sIdx: number) => {
    if (!editing) return;
    const copy = [...editing.sections];
    const newLesson: Lesson = {
      id: `les-${Date.now()}`,
      title: `Lesson ${copy[sIdx].lessons.length + 1}`,
      youtubeUrl: '',
      duration: '20:00',
      notes: '',
      isFreePreview: false,
      resources: [],
    };
    copy[sIdx] = { ...copy[sIdx], lessons: [...copy[sIdx].lessons, newLesson] };
    setEditing({ ...editing, sections: copy });
  };

  const updateLesson = (sIdx: number, lIdx: number, patch: Partial<Lesson>) => {
    if (!editing) return;
    const copy = [...editing.sections];
    const lessons = [...copy[sIdx].lessons];
    lessons[lIdx] = { ...lessons[lIdx], ...patch };
    copy[sIdx] = { ...copy[sIdx], lessons };
    setEditing({ ...editing, sections: copy });
  };

  const moveLesson = (sIdx: number, lIdx: number, dir: -1 | 1) => {
    if (!editing) return;
    const copy = [...editing.sections];
    const lessons = [...copy[sIdx].lessons];
    const target = lIdx + dir;
    if (target < 0 || target >= lessons.length) return;
    [lessons[lIdx], lessons[target]] = [lessons[target], lessons[lIdx]];
    copy[sIdx] = { ...copy[sIdx], lessons };
    setEditing({ ...editing, sections: copy });
  };

  const deleteLesson = (sIdx: number, lIdx: number) => {
    if (!editing) return;
    const copy = [...editing.sections];
    copy[sIdx] = { ...copy[sIdx], lessons: copy[sIdx].lessons.filter((_, i) => i !== lIdx) };
    setEditing({ ...editing, sections: copy });
  };

  const addResource = (sIdx: number, lIdx: number) => {
    if (!editing) return;
    const current = editing.sections[sIdx].lessons[lIdx].resources || [];
    updateLesson(sIdx, lIdx, {
      resources: [...current, { id: `res-${Date.now()}`, title: 'Resource PDF', url: '', type: 'pdf' }],
    });
  };

  // Editor View
  if (editing) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <button onClick={() => setEditing(null)} className="text-xs text-slate-400 hover:text-white mb-1">
              ← Back to Courses
            </button>
            <h2 className="font-display text-2xl font-bold text-white">
              {editing.id ? `Edit Course: ${editing.title}` : 'Create New Course'}
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={() => setEditing(null)} className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Course'}
            </button>
          </div>
        </div>

        <div className="flex gap-2 border-b border-slate-800 pb-3">
          <button
            onClick={() => setEditorTab('details')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${editorTab === 'details' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400'}`}
          >
            Course Details & Pricing
          </button>
          <button
            onClick={() => setEditorTab('curriculum')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${editorTab === 'curriculum' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400'}`}
          >
            Curriculum & YouTube Lessons ({editing.sections.reduce((a, s) => a + s.lessons.length, 0)})
          </button>
        </div>

        {editorTab === 'details' ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Title *</label>
                <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">URL Slug</label>
                <input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="auto-generated-from-title" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Subtitle</label>
                <input value={editing.subtitle} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Description</label>
                <textarea rows={4} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Category</label>
                  <input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Level</label>
                  <select value={editing.level} onChange={(e) => setEditing({ ...editing, level: e.target.value as CourseLevel })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white">
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Thumbnail URL</label>
                <input value={editing.thumbnailUrl} onChange={(e) => setEditing({ ...editing, thumbnailUrl: e.target.value })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white" />
                {editing.thumbnailUrl && (
                  <img src={editing.thumbnailUrl} alt="Thumbnail preview" className="mt-2 h-28 w-52 rounded-xl object-cover border border-slate-700" />
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Price (ETB)</label>
                  <input type="number" min={0} value={editing.priceETB} onChange={(e) => setEditing({ ...editing, priceETB: Number(e.target.value) })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Price (USD)</label>
                  <input type="number" min={0} value={editing.priceUSD} onChange={(e) => setEditing({ ...editing, priceUSD: Number(e.target.value) })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Discount %</label>
                  <input type="number" min={0} max={99} value={editing.discountPercent} onChange={(e) => setEditing({ ...editing, discountPercent: Number(e.target.value) })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Instructor Name</label>
                  <input value={editing.instructor.name} onChange={(e) => setEditing({ ...editing, instructor: { ...editing.instructor, name: e.target.value } })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Instructor Title</label>
                  <input value={editing.instructor.title} onChange={(e) => setEditing({ ...editing, instructor: { ...editing.instructor, title: e.target.value } })} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Learning Outcomes (one per line)</label>
                <textarea rows={3} value={editing.outcomes.join('\n')} onChange={(e) => setEditing({ ...editing, outcomes: e.target.value.split('\n').filter(Boolean) })} className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white" />
              </div>
              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                  <input type="checkbox" checked={editing.isPublished} onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })} className="rounded accent-indigo-600" />
                  Published
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                  <input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} className="rounded accent-amber-500" />
                  Featured on Homepage
                </label>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {editing.sections.map((section, sIdx) => (
              <div key={section.id} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    value={section.title}
                    onChange={(e) => updateSection(sIdx, { title: e.target.value })}
                    className="flex-1 min-w-[220px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-bold text-white"
                  />
                  <div className="flex items-center gap-1">
                    <button onClick={() => moveSection(sIdx, -1)} className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-white" title="Move section up"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button onClick={() => moveSection(sIdx, 1)} className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-white" title="Move section down"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button onClick={() => deleteSection(sIdx)} className="rounded-lg border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/10" title="Delete section"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>

                <div className="space-y-3 pl-2 sm:pl-4 border-l-2 border-slate-800">
                  {section.lessons.map((lesson, lIdx) => {
                    const thumb = getYouTubeThumbnailUrl(lesson.youtubeUrl);
                    return (
                      <div key={lesson.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
                        <div className="flex flex-wrap items-start gap-3">
                          {thumb ? (
                            <img src={thumb} alt="" className="h-12 w-20 rounded-lg object-cover border border-slate-700 shrink-0" />
                          ) : (
                            <div className="flex h-12 w-20 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-500 shrink-0">
                              <Video className="h-4 w-4" />
                            </div>
                          )}
                          <div className="flex-1 min-w-[200px] grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              value={lesson.title}
                              onChange={(e) => updateLesson(sIdx, lIdx, { title: e.target.value })}
                              placeholder="Lesson title"
                              className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                            />
                            <input
                              value={lesson.duration}
                              onChange={(e) => updateLesson(sIdx, lIdx, { duration: e.target.value })}
                              placeholder="25:00"
                              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-white"
                            />
                            <input
                              value={lesson.youtubeUrl}
                              onChange={(e) => updateLesson(sIdx, lIdx, { youtubeUrl: e.target.value })}
                              placeholder="Paste YouTube URL (https://youtu.be/... or youtube.com/watch?v=...)"
                              className="sm:col-span-3 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-indigo-300"
                            />
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={() => moveLesson(sIdx, lIdx, -1)} className="rounded p-1 text-slate-400 hover:text-white"><ArrowUp className="h-3.5 w-3.5" /></button>
                            <button onClick={() => moveLesson(sIdx, lIdx, 1)} className="rounded p-1 text-slate-400 hover:text-white"><ArrowDown className="h-3.5 w-3.5" /></button>
                            <button onClick={() => deleteLesson(sIdx, lIdx)} className="rounded p-1 text-rose-400 hover:bg-rose-500/10"><X className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          value={lesson.notes}
                          onChange={(e) => updateLesson(sIdx, lIdx, { notes: e.target.value })}
                          placeholder="Lesson notes / context used by the Gemini AI Study Assistant..."
                          className="w-full rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-xs text-slate-200"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs text-emerald-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={lesson.isFreePreview}
                              onChange={(e) => updateLesson(sIdx, lIdx, { isFreePreview: e.target.checked })}
                              className="accent-emerald-500"
                            />
                            Free preview lesson
                          </label>
                          <button
                            type="button"
                            onClick={() => addResource(sIdx, lIdx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            + Add Resource Link
                          </button>
                        </div>

                        {lesson.resources?.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            {lesson.resources.map((res, rIdx) => (
                              <div key={res.id} className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 items-center">
                                <input
                                  value={res.title}
                                  onChange={(e) => {
                                    const next = [...lesson.resources];
                                    next[rIdx] = { ...next[rIdx], title: e.target.value };
                                    updateLesson(sIdx, lIdx, { resources: next });
                                  }}
                                  placeholder="Title"
                                  className="sm:col-span-4 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-white"
                                />
                                <input
                                  value={res.url}
                                  onChange={(e) => {
                                    const next = [...lesson.resources];
                                    next[rIdx] = { ...next[rIdx], url: e.target.value };
                                    updateLesson(sIdx, lIdx, { resources: next });
                                  }}
                                  placeholder="https://... or /resources/pdfs/..."
                                  className="sm:col-span-7 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-mono text-slate-300"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateLesson(sIdx, lIdx, {
                                      resources: lesson.resources.filter((_, i) => i !== rIdx),
                                    })
                                  }
                                  className="sm:col-span-1 text-rose-400 hover:text-rose-300 justify-self-center"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => addLesson(sIdx)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-700 px-3.5 py-2 text-xs font-medium text-indigo-300 hover:border-indigo-500/50 hover:bg-indigo-500/5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add YouTube Lesson
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addSection}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 py-4 text-sm font-semibold text-slate-300 hover:border-indigo-500/50 hover:text-white"
            >
              <Plus className="h-4 w-4" />
              Add Curriculum Section
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Courses & Curriculum Builder</h2>
          <p className="text-sm text-slate-400">Create, edit, duplicate, publish/unpublish, reorder sections, and embed YouTube video links.</p>
        </div>
        <button
          onClick={() => {
            setEditing(createEmptyCourse());
            setEditorTab('details');
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          New Course
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {courses.map((course) => (
          <div
            key={course.id}
            className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 hover:border-slate-700 transition-colors"
          >
            <img src={course.thumbnailUrl} alt={course.title} className="h-20 w-36 rounded-xl object-cover border border-slate-800 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-white truncate">{course.title}</h3>
                <StatusBadge status={course.isPublished ? 'Published' : 'Draft'} />
                {course.isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    <Sparkles className="h-2.5 w-2.5" />
                    Featured
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {course.category} • {course.level} • {course.sections.length} sections • {countLessons(course)} YouTube lessons • {course.enrolledCount} students
              </p>
              <p className="mt-1 text-xs font-semibold text-indigo-300">
                {formatCurrency(currency === 'ETB' ? course.priceETB : course.priceUSD, currency)}
                {course.discountPercent > 0 && ` (-${course.discountPercent}% off)`}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  setEditing(structuredClone(course));
                  setEditorTab('curriculum');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/20 border border-indigo-500/30 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-600/30"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
              <button onClick={() => handleTogglePublish(course)} className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:text-white" title={course.isPublished ? 'Unpublish' : 'Publish'}>
                {course.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
              <button onClick={() => handleDuplicate(course)} className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:text-white" title="Duplicate course">
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => handleDelete(course)} className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20" title="Delete course">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
