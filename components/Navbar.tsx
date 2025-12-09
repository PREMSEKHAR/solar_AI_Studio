import React from 'react';
import { Sun } from 'lucide-react';

export const Navbar: React.FC = () => {
  return (
    <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-2 cursor-pointer" onClick={() => window.location.reload()}>
            <div className="bg-emerald-600 p-1.5 rounded-lg">
              <Sun className="h-6 w-6 text-yellow-300 fill-yellow-300" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Helios</span>
          </div>
          <div className="hidden md:flex space-x-8 text-sm font-medium text-slate-600">
            <a href="#" className="hover:text-emerald-600 transition-colors">How it works</a>
            <a href="#" className="hover:text-emerald-600 transition-colors">Reviews</a>
            <a href="#" className="hover:text-emerald-600 transition-colors">Technology</a>
          </div>
          <div>
            <a href="#" className="text-sm font-medium text-emerald-600 hover:text-emerald-700">
              Sign in
            </a>
          </div>
        </div>
      </div>
    </nav>
  );
};
