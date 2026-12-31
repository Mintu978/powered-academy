import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Youtube, Send, Github, Linkedin } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { cms } = useApp();

  return (
    <footer className="border-t border-slate-800/80 bg-[#05070c] no-print">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 font-display text-sm font-bold text-white">
                {cms.logoText || 'AP'}
              </div>
              <span className="font-display text-lg font-bold text-white">{cms.siteName}</span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">{cms.siteTagline}</p>
            <div className="flex items-center gap-3 pt-1">
              {cms.socialLinks.youtube && (
                <a href={cms.socialLinks.youtube} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:border-indigo-500/40 hover:text-white transition-colors" aria-label="YouTube">
                  <Youtube className="h-4 w-4" />
                </a>
              )}
              {cms.socialLinks.telegram && (
                <a href={cms.socialLinks.telegram} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:border-indigo-500/40 hover:text-white transition-colors" aria-label="Telegram">
                  <Send className="h-4 w-4" />
                </a>
              )}
              {cms.socialLinks.github && (
                <a href={cms.socialLinks.github} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:border-indigo-500/40 hover:text-white transition-colors" aria-label="GitHub">
                  <Github className="h-4 w-4" />
                </a>
              )}
              {cms.socialLinks.linkedin && (
                <a href={cms.socialLinks.linkedin} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:border-indigo-500/40 hover:text-white transition-colors" aria-label="LinkedIn">
                  <Linkedin className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/courses" className="hover:text-white transition-colors">Course Catalog</Link></li>
              <li><Link to="/dashboard" className="hover:text-white transition-colors">My Learning Portal</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Student Login</Link></li>
              <li><Link to="/admin" className="hover:text-white transition-colors">Admin Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
              Contact
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-indigo-400 shrink-0" />
                <span>{cms.contactEmail}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-indigo-400 shrink-0" />
                <span>{cms.contactPhone}</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>{cms.contactAddress}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} {cms.siteName}. All rights reserved.</p>
          <p>Powered by Gemini AI • Payments via Chapa, Telebirr & Bank Transfer</p>
        </div>
      </div>
    </footer>
  );
}
