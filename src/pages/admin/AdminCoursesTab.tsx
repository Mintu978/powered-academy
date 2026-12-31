import React, { useState } from 'react';
import { Plus, Edit3, Copy, Trash2, Eye, EyeOff, ArrowUp, ArrowDown, Save, X, Video, FileText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../../components/StatusBadge';
import { countLessons, formatCurrency, slugify } from '../../lib/format';
import { getYouTubeThumbnailUrl } from '../../lib/youtube';
import { Course, CourseLevel, Lesson, Section } from '../../types';

function createEmptyCourse(): Course {
  return {
    id: '', slug: '', title: '', subtitle: '', description: '', category: 'Full-Stack AI', level: 'Beginner',
    thumbnailUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80',
    priceETB: 3000, priceUSD: 28, discountPercent: 0,
    instructor: { name: 'Evangadi Tech Team', title: 'Senior AI & Full-Stack Instructor', bio: 'Practicing engineer.', avatarUrl: 'https://ui-avatars.com/api/?name=ET&background=E6842A&color=fff' },
    outcomes: ['Build production-ready AI features end-to-end'], prerequisites: ['Basic HTML, CSS, and JavaScript'],
    sections: [{ id: `sec-${Date.now()}`, title: 'Week 1: Getting Started', description: '', lessons: [{ id: `les-${Date.now()}`, title: '1 - Welcome & Setup', youtubeUrl: '', duration: '15:00', notes: '', isFreePreview: true, resources: [] }] }],
    rating: 5.0, reviewsCount: 0, enrolledCount: 0, isPublished: true, isFeatured: false, tags: [],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
}

export function AdminCoursesTab() {
  const { courses, currency, apiFetch, refresh, notify } = useApp();
  const [editing, setEditing] = useState<Course | null>(null);
  const [editorTab, setEditorTab] = useState<'details' | 'curriculum'>('details');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!editing || !editing.title.trim()) { notify('Course title is required.', 'error'); return; }
    setSaving(true);
    try {
      const payload: Course = { ...editing, slug: editing.slug.trim() || slugify(editing.title) };
      if (editing.id) await apiFetch(`/api/admin/courses/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await apiFetch('/api/admin/courses', { method: 'POST', body: JSON.stringify(payload) });
      await refresh();
      notify(`Saved "${payload.title}"!`);
      setEditing(null);
    } catch (err: any) { notify(err.message || 'Save failed', 'error'); } finally { setSaving(false); }
  };

  const handleDuplicate = async (course: Course) => { await apiFetch(`/api/admin/courses/${course.id}/duplicate`, { method: 'POST' }); await refresh(); notify(`Duplicated "${course.title}".`); };
  const handleTogglePublish = async (course: Course) => { await apiFetch(`/api/admin/courses/${course.id}`, { method: 'PUT', body: JSON.stringify({ isPublished: !course.isPublished }) }); await refresh(); notify(course.isPublished ? 'Unpublished.' : 'Published!'); };
  const handleDelete = async (course: Course) => { if (!window.confirm(`Delete "${course.title}"?`)) return; await apiFetch(`/api/admin/courses/${course.id}`, { method: 'DELETE' }); await refresh(); notify('Deleted.', 'info'); };

  const addSection = () => { if (!editing) return; setEditing({ ...editing, sections: [...editing.sections, { id: `sec-${Date.now()}`, title: `Week ${editing.sections.length + 1}: New Section`, description: '', lessons: [] }] }); };
  const moveSection = (i: number, d: -1 | 1) => { if (!editing) return; const t = i + d; if (t < 0 || t >= editing.sections.length) return; const c = [...editing.sections]; [c[i], c[t]] = [c[t], c[i]]; setEditing({ ...editing, sections: c }); };
  const updateSection = (i: number, p: Partial<Section>) => { if (!editing) return; const c = [...editing.sections]; c[i] = { ...c[i], ...p }; setEditing({ ...editing, sections: c }); };
  const deleteSection = (i: number) => { if (!editing) return; setEditing({ ...editing, sections: editing.sections.filter((_, idx) => idx !== i) }); };
  const addLesson = (si: number) => { if (!editing) return; const c = [...editing.sections]; c[si] = { ...c[si], lessons: [...c[si].lessons, { id: `les-${Date.now()}`, title: `${c[si].lessons.length + 1} - New Lesson`, youtubeUrl: '', duration: '20:00', notes: '', isFreePreview: false, resources: [] }] }; setEditing({ ...editing, sections: c }); };
  const updateLesson = (si: number, li: number, p: Partial<Lesson>) => { if (!editing) return; const c = [...editing.sections]; const ls = [...c[si].lessons]; ls[li] = { ...ls[li], ...p }; c[si] = { ...c[si], lessons: ls }; setEditing({ ...editing, sections: c }); };
  const moveLesson = (si: number, li: number, d: -1 | 1) => { if (!editing) return; const c = [...editing.sections]; const ls = [...c[si].lessons]; const t = li + d; if (t < 0 || t >= ls.length) return; [ls[li], ls[t]] = [ls[t], ls[li]]; c[si] = { ...c[si], lessons: ls }; setEditing({ ...editing, sections: c }); };
  const deleteLesson = (si: number, li: number) => { if (!editing) return; const c = [...editing.sections]; c[si] = { ...c[si], lessons: c[si].lessons.filter((_, i) => i !== li) }; setEditing({ ...editing, sections: c }); };
  const addResource = (si: number, li: number) => { if (!editing) return; const cur = editing.sections[si].lessons[li].resources || []; updateLesson(si, li, { resources: [...cur, { id: `res-${Date.now()}`, title: 'PDF Resource', url: '', type: 'pdf' }] }); };

  if (editing) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button onClick={() => setEditing(null)} className="text-xs font-semibold text-slate-500 hover:text-slate-900">← Back to Courses</button>
            <h2 className="font-display text-xl font-extrabold text-slate-900">{editing.id ? `Edit: ${editing.title}` : 'Create New Course'}</h2>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6842A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D4731A] disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving...' : 'Save Course'}</button>
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={() => setEditorTab('details')} className={`rounded-lg px-4 py-2 text-xs font-bold ${editorTab === 'details' ? 'bg-[#E6842A] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>Course Details</button>
          <button onClick={() => setEditorTab('curriculum')} className={`rounded-lg px-4 py-2 text-xs font-bold ${editorTab === 'curriculum' ? 'bg-[#E6842A] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>Curriculum & YouTube Links ({editing.sections.reduce((a, s) => a + s.lessons.length, 0)})</button>
        </div>

        {editorTab === 'details' ? (
          <div className="ev-card grid grid-cols-1 gap-5 lg:grid-cols-2 p-6">
            <div className="space-y-3.5">
              <div><label className="mb-1 block text-xs font-semibold text-slate-700">Title *</label><input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
              <div><label className="mb-1 block text-xs font-semibold text-slate-700">Slug</label><input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-900" /></div>
              <div><label className="mb-1 block text-xs font-semibold text-slate-700">Subtitle</label><input value={editing.subtitle} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
              <div><label className="mb-1 block text-xs font-semibold text-slate-700">Description</label><textarea rows={4} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="mb-1 block text-xs font-semibold text-slate-700">Category</label><input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
                <div><label className="mb-1 block text-xs font-semibold text-slate-700">Level</label><select value={editing.level} onChange={(e) => setEditing({ ...editing, level: e.target.value as CourseLevel })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div>
              </div>
            </div>
            <div className="space-y-3.5">
              <div><label className="mb-1 block text-xs font-semibold text-slate-700">Thumbnail URL</label><input value={editing.thumbnailUrl} onChange={(e) => setEditing({ ...editing, thumbnailUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" />{editing.thumbnailUrl && <img src={editing.thumbnailUrl} alt="" className="mt-2 h-24 w-44 rounded-lg object-cover border border-slate-200" />}</div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="mb-1 block text-xs font-semibold text-slate-700">Price ETB</label><input type="number" min={0} value={editing.priceETB} onChange={(e) => setEditing({ ...editing, priceETB: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
                <div><label className="mb-1 block text-xs font-semibold text-slate-700">Price USD</label><input type="number" min={0} value={editing.priceUSD} onChange={(e) => setEditing({ ...editing, priceUSD: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
                <div><label className="mb-1 block text-xs font-semibold text-slate-700">Discount %</label><input type="number" min={0} max={99} value={editing.discountPercent} onChange={(e) => setEditing({ ...editing, discountPercent: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="mb-1 block text-xs font-semibold text-slate-700">Instructor</label><input value={editing.instructor.name} onChange={(e) => setEditing({ ...editing, instructor: { ...editing.instructor, name: e.target.value } })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
                <div><label className="mb-1 block text-xs font-semibold text-slate-700">Title</label><input value={editing.instructor.title} onChange={(e) => setEditing({ ...editing, instructor: { ...editing.instructor, title: e.target.value } })} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900" /></div>
              </div>
              <div className="flex gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" checked={editing.isPublished} onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })} className="accent-[#E6842A]" /> Published</label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} className="accent-[#E6842A]" /> Featured</label>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {editing.sections.map((section, sIdx) => (
              <div key={section.id} className="overflow-hidden rounded-lg border border-[#F3D5B5] bg-white">
                <div className="bg-[#FCE4C8] px-4 py-3 flex items-center gap-2">
                  <input value={section.title} onChange={(e) => updateSection(sIdx, { title: e.target.value })} className="flex-1 rounded-lg border border-[#EBC79D] bg-white/80 px-3 py-1.5 text-sm font-bold text-slate-900" />
                  <button onClick={() => moveSection(sIdx, -1)} className="rounded p-1.5 text-slate-700 hover:bg-white/60"><ArrowUp className="h-3.5 w-3.5" /></button>
                  <button onClick={() => moveSection(sIdx, 1)} className="rounded p-1.5 text-slate-700 hover:bg-white/60"><ArrowDown className="h-3.5 w-3.5" /></button>
                  <button onClick={() => deleteSection(sIdx)} className="rounded p-1.5 text-rose-600 hover:bg-white/60"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                <div className="p-4 space-y-3">
                  {section.lessons.map((lesson, lIdx) => {
                    const thumb = getYouTubeThumbnailUrl(lesson.youtubeUrl);
                    return (
                      <div key={lesson.id} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-start gap-3">
                          {thumb ? <img src={thumb} alt="" className="h-12 w-20 rounded-md object-cover border border-slate-200 shrink-0" /> : <div className="flex h-12 w-20 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 shrink-0"><Video className="h-4 w-4" /></div>}
                          <div className="flex-1 min-w-[200px] grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input value={lesson.title} onChange={(e) => updateLesson(sIdx, lIdx, { title: e.target.value })} placeholder="Lesson title" className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900" />
                            <input value={lesson.duration} onChange={(e) => updateLesson(sIdx, lIdx, { duration: e.target.value })} placeholder="25:00" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-700" />
                            <input value={lesson.youtubeUrl} onChange={(e) => updateLesson(sIdx, lIdx, { youtubeUrl: e.target.value })} placeholder="Paste YouTube URL (https://youtu.be/...)" className="sm:col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-[#2563EB]" />
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={() => moveLesson(sIdx, lIdx, -1)} className="rounded p-1 text-slate-500 hover:bg-slate-200"><ArrowUp className="h-3.5 w-3.5" /></button>
                            <button onClick={() => moveLesson(sIdx, lIdx, 1)} className="rounded p-1 text-slate-500 hover:bg-slate-200"><ArrowDown className="h-3.5 w-3.5" /></button>
                            <button onClick={() => deleteLesson(sIdx, lIdx)} className="rounded p-1 text-rose-500 hover:bg-rose-50"><X className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>
                        <textarea rows={2} value={lesson.notes} onChange={(e) => updateLesson(sIdx, lIdx, { notes: e.target.value })} placeholder="Class notes / description for AI Study Assistant..." className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-700" />
                        <div className="flex items-center justify-between text-xs">
                          <label className="inline-flex items-center gap-1.5 font-medium text-emerald-700 cursor-pointer"><input type="checkbox" checked={lesson.isFreePreview} onChange={(e) => updateLesson(sIdx, lIdx, { isFreePreview: e.target.checked })} className="accent-emerald-600" /> Free preview</label>
                          <button type="button" onClick={() => addResource(sIdx, lIdx)} className="inline-flex items-center gap-1 font-semibold text-[#D4731A] hover:underline"><FileText className="h-3.5 w-3.5" /> + Add Resource</button>
                        </div>
                      </div>
                    );
                  })}
                  <button type="button" onClick={() => addLesson(sIdx)} className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#E6842A]/50 bg-[#FFF7ED] px-3.5 py-2 text-xs font-bold text-[#D4731A] hover:bg-[#FCE4C8]">
                    <Plus className="h-3.5 w-3.5" /> Add YouTube Lesson
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={addSection} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white py-3.5 text-sm font-bold text-slate-600 hover:border-[#E6842A] hover:text-[#D4731A]">
              <Plus className="h-4 w-4" /> Add Curriculum Week / Section
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Full CRUD — reorder weeks & lessons, paste YouTube URLs, and manage downloadable PDFs.</p>
        <button onClick={() => { setEditing(createEmptyCourse()); setEditorTab('details'); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6842A] px-4 py-2 text-xs font-bold text-white hover:bg-[#D4731A]">
          <Plus className="h-4 w-4" /> New Course
        </button>
      </div>

      <div className="space-y-3">
        {courses.map((course) => (
          <div key={course.id} className="ev-card flex flex-col sm:flex-row sm:items-center gap-4 p-4">
            <img src={course.thumbnailUrl} alt={course.title} className="h-18 w-32 rounded-lg object-cover border border-slate-200 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 truncate">{course.title}</h3>
                <StatusBadge status={course.isPublished ? 'Published' : 'Draft'} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{course.category} • {course.level} • {course.sections.length} sections • {countLessons(course)} lessons • {course.enrolledCount} students</p>
              <p className="mt-0.5 text-xs font-bold text-[#D4731A]">{formatCurrency(currency === 'ETB' ? course.priceETB : course.priceUSD, currency)}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={() => { setEditing(structuredClone(course)); setEditorTab('curriculum'); }} className="inline-flex items-center gap-1 rounded-lg bg-[#FFF3E6] border border-[#F3D5B5] px-3 py-1.5 text-xs font-bold text-[#D4731A] hover:bg-[#FCE4C8]"><Edit3 className="h-3.5 w-3.5" /> Edit</button>
              <button onClick={() => handleTogglePublish(course)} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50" title="Publish/Unpublish">{course.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
              <button onClick={() => handleDuplicate(course)} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50" title="Duplicate"><Copy className="h-3.5 w-3.5" /></button>
              <button onClick={() => handleDelete(course)} className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
