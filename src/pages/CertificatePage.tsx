import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Download, Printer, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { countLessons, formatDate } from '../lib/format';

export function CertificatePage() {
  const { courseId } = useParams();
  const { user, courses, cms, getEnrollment } = useApp();

  const course = useMemo(() => courses.find((c) => c.id === courseId || c.slug === courseId), [courses, courseId]);
  const enrollment = course ? getEnrollment(course.id) : undefined;

  if (!user || !course) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-xl font-bold text-slate-900">Certificate unavailable</h1>
        <Link to="/dashboard" className="mt-4 inline-block font-semibold text-[#D4731A] underline">Back to My Learning</Link>
      </div>
    );
  }

  const total = countLessons(course);
  const completed = enrollment?.completedLessonIds?.length || 0;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (!enrollment || (pct < 100 && !enrollment.certificateId)) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="ev-card p-8">
          <Award className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900">Certificate Locked ({pct}%)</h1>
          <p className="mt-2 text-sm text-slate-500">Complete all {total} lessons to unlock your downloadable completion certificate.</p>
          <Link to={`/learn/${course.id}`} className="mt-5 inline-block rounded-lg bg-[#E6842A] px-6 py-2.5 text-sm font-bold text-white">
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

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 1600, 1130);
    ctx.strokeStyle = '#E6842A';
    ctx.lineWidth = 14;
    ctx.strokeRect(48, 48, 1504, 1034);
    ctx.strokeStyle = '#FCE4C8';
    ctx.lineWidth = 6;
    ctx.strokeRect(72, 72, 1456, 986);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#E6842A';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(cms.siteName.toUpperCase(), 800, 195);

    ctx.fillStyle = '#1F2937';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('CERTIFICATE OF COMPLETION', 800, 265);

    ctx.fillStyle = '#64748B';
    ctx.font = '26px sans-serif';
    ctx.fillText('This certifies that', 800, 380);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 74px Georgia, serif';
    ctx.fillText(user.name, 800, 485);

    ctx.strokeStyle = '#F3D5B5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(420, 520);
    ctx.lineTo(1180, 520);
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '26px sans-serif';
    ctx.fillText('has successfully completed 100% of the curriculum for', 800, 595);

    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(course.title, 800, 675, 1280);

    ctx.fillStyle = '#64748B';
    ctx.font = '22px sans-serif';
    ctx.fillText(`Issued on ${issuedDate}   •   Certificate ID: ${certId}`, 800, 770);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'italic 34px Georgia, serif';
    ctx.fillText(course.instructor.name, 800, 910);
    ctx.strokeStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(600, 930);
    ctx.lineTo(1000, 930);
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = '18px sans-serif';
    ctx.fillText(course.instructor.title, 800, 965);

    const link = document.createElement('a');
    link.download = `${certId}-${user.name.replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Learning
        </Link>
        <div className="flex items-center gap-2.5">
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
            <Printer className="h-4 w-4" /> Print / PDF
          </button>
          <button onClick={downloadPng} className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6842A] px-4 py-2 text-xs font-bold text-white hover:bg-[#D4731A]">
            <Download className="h-4 w-4" /> Download PNG
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border-[6px] border-[#E6842A] bg-white p-8 sm:p-16 text-center shadow-lg">
        <div className="pointer-events-none absolute inset-4 rounded-xl border-2 border-[#FCE4C8]" />
        <div className="relative space-y-6">
          <div className="flex flex-col items-center">
            <Award className="h-12 w-12 text-[#E6842A] mb-3" />
            <p className="font-display text-sm font-extrabold uppercase tracking-[0.25em] text-[#E6842A]">
              {cms.siteName}
            </p>
            <p className="mt-1.5 text-xs font-bold uppercase tracking-[0.3em] text-slate-700">
              Certificate of Completion
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500">This certifies that</p>
            <h1 className="mt-2 font-serif text-4xl font-bold text-slate-900 sm:text-5xl">{user.name}</h1>
            <div className="mx-auto mt-4 h-0.5 w-64 bg-[#FCE4C8]" />
          </div>
          <div>
            <p className="text-sm text-slate-500">has successfully completed 100% of the curriculum for</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-800 sm:text-3xl">{course.title}</h2>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 pt-3 text-xs text-slate-500">
            <span>Issued: <strong className="text-slate-900">{issuedDate}</strong></span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" />
              ID: <strong className="font-mono">{certId}</strong>
            </span>
          </div>
          <div className="pt-8">
            <p className="font-serif text-2xl italic text-slate-900">{course.instructor.name}</p>
            <div className="mx-auto mt-2 h-px w-48 bg-slate-300" />
            <p className="mt-1.5 text-xs text-slate-500">{course.instructor.title}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
