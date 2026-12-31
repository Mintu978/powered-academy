import React, { useMemo, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Download, Printer, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { countLessons, formatDate } from '../lib/format';

export function CertificatePage() {
  const { courseId } = useParams();
  const { user, courses, cms, getEnrollment } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const course = useMemo(() => courses.find((c) => c.id === courseId || c.slug === courseId), [courses, courseId]);
  const enrollment = course ? getEnrollment(course.id) : undefined;

  if (!user || !course) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-xl font-bold text-white">Certificate unavailable</h1>
        <Link to="/dashboard" className="mt-4 inline-block text-indigo-400 underline">Back to My Learning</Link>
      </div>
    );
  }

  const total = countLessons(course);
  const completed = enrollment?.completedLessonIds?.length || 0;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (!enrollment || (pct < 100 && !enrollment.certificateId)) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <Award className="mx-auto h-12 w-12 text-slate-600 mb-3" />
          <h1 className="font-display text-xl font-bold text-white">Certificate Locked ({pct}%)</h1>
          <p className="mt-2 text-sm text-slate-400">Complete all {total} lessons to unlock your downloadable completion certificate.</p>
          <Link to={`/learn/${course.id}`} className="mt-5 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white">
            Continue Course
          </Link>
        </div>
      </div>
    );
  }

  const certId = enrollment.certificateId || `CERT-APA-${course.id.slice(-4).toUpperCase()}`;
  const issuedDate = formatDate(enrollment.completedAt || new Date().toISOString());

  const downloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1130;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dark luxury background
    const grad = ctx.createLinearGradient(0, 0, 1600, 1130);
    grad.addColorStop(0, '#070b14');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1600, 1130);

    // Borders
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 10;
    ctx.strokeRect(48, 48, 1504, 1034);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 72, 1456, 986);

    // Text
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a5b4fc';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(cms.siteName.toUpperCase(), 800, 195);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('CERTIFICATE OF COMPLETION', 800, 265);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '26px sans-serif';
    ctx.fillText('This certifies that', 800, 380);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 74px Georgia, serif';
    ctx.fillText(user.name, 800, 485);

    ctx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(420, 520);
    ctx.lineTo(1180, 520);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '26px sans-serif';
    ctx.fillText('has successfully completed 100% of the curriculum for', 800, 595);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(course.title, 800, 675, 1280);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px sans-serif';
    ctx.fillText(`Issued on ${issuedDate}   •   Certificate ID: ${certId}`, 800, 770);

    // Signature line
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 34px Georgia, serif';
    ctx.fillText(course.instructor.name, 800, 910);
    ctx.strokeStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(600, 930);
    ctx.lineTo(1000, 930);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '18px sans-serif';
    ctx.fillText(course.instructor.title, 800, 965);

    const link = document.createElement('a');
    link.download = `${certId}-${user.name.replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Learning
        </Link>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            Print / PDF
          </button>
          <button
            onClick={downloadPng}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <Download className="h-4 w-4" />
            Download PNG
          </button>
        </div>
      </div>

      {/* Rendered Certificate Card */}
      <div className="relative overflow-hidden rounded-3xl border-4 border-indigo-500/70 bg-gradient-to-br from-[#070b14] via-[#0f1629] to-[#0a0f1c] p-8 sm:p-16 text-center shadow-2xl">
        <div className="pointer-events-none absolute inset-4 rounded-2xl border border-amber-400/35" />

        <div className="relative space-y-6">
          <div className="flex flex-col items-center">
            <Award className="h-12 w-12 text-amber-400 mb-3" />
            <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-indigo-300">
              {cms.siteName}
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-amber-400">
              Certificate of Completion
            </p>
          </div>

          <div className="py-2">
            <p className="text-sm text-slate-400">This certifies that</p>
            <h1 className="mt-2 font-serif text-4xl font-bold text-white sm:text-5xl">
              {user.name}
            </h1>
            <div className="mx-auto mt-4 h-px w-64 bg-indigo-500/50" />
          </div>

          <div className="space-y-2">
            <p className="text-sm text-slate-400">has successfully completed 100% of the curriculum for</p>
            <h2 className="font-display text-2xl font-bold text-slate-100 sm:text-3xl">
              {course.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-slate-400">
            <span>Issued: <strong className="text-white">{issuedDate}</strong></span>
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified ID: <strong className="font-mono">{certId}</strong>
            </span>
          </div>

          <div className="pt-8">
            <p className="font-serif text-2xl italic text-white">{course.instructor.name}</p>
            <div className="mx-auto mt-2 h-px w-48 bg-slate-600" />
            <p className="mt-1.5 text-xs text-slate-400">{course.instructor.title}</p>
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
