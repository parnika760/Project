import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export default function Navbar() {
  const { t } = useTranslation();

  return (
    <nav className="bg-white border-b-2 border-slate-300">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center text-2xl">
            🌱
          </div>
          <div className="flex">
            <span className="font-bold text-xl text-slate-800">FruitGuard</span>
            <span className="font-light text-xl text-slate-800">AI</span>
          </div>
        </div>

        {/* Nav Links */}
        <div className="flex gap-8 items-center">
          <Link
            to="/diagnostic"
            className="text-slate-800 hover:text-slate-600 font-medium transition"
          >
            {t('navbar.diagnosticTool')}
          </Link>
          <Link
            to="/how-it-works"
            className="text-slate-800 hover:text-slate-600 font-medium transition"
          >
            {t('navbar.howItWorks')}
          </Link>
          <Link
            to="/api-docs"
            className="text-slate-800 hover:text-slate-600 font-medium transition"
          >
            {t('navbar.apiDocs')}
          </Link>
        </div>
      </div>
    </nav>
  );
}
