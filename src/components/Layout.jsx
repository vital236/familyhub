 import React, { useState, useEffect } from 'react';
 import { Outlet, NavLink } from 'react-router-dom';
 import {
   Home,
   Target,
   ShoppingCart,
   Film,
   Dice6,
   StickyNote,
   LogOut,
   Moon,
   Sun,
   Menu,
 } from 'lucide-react';
 import { useAuth } from '../lib/AuthContext';
 
 const NAV_ITEMS = [
   { to: '/', label: 'Главная', icon: Home },
   { to: '/goals', label: 'Цели', icon: Target },
   { to: '/shopping', label: 'Покупки', icon: ShoppingCart },
   { to: '/movies', label: 'Кино', icon: Film },
   { to: '/leisure', label: 'Досуг', icon: Dice6 },
   { to: '/notes', label: 'Заметки', icon: StickyNote },
 ];
 
 function Layout() {
   const { user, profile, signOut } = useAuth();
   const [dark, setDark] = useState(() => {
     if (typeof window === 'undefined') return false;
     return localStorage.getItem('familyhub-dark') === 'true';
   });
   const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
 
   useEffect(() => {
     const root = document.documentElement;
     if (dark) {
       root.classList.add('dark');
     } else {
       root.classList.remove('dark');
     }
     localStorage.setItem('familyhub-dark', String(dark));
   }, [dark]);
 
   const toggleDark = () => setDark((prev) => !prev);
 
   const navLinkClass = ({ isActive }) =>
     [
       'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
       isActive
         ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
         : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10',
     ].join(' ');
 
   const mobileNavClass = ({ isActive }) =>
     [
       'flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-lg text-[10px] font-medium transition-colors duration-200',
       isActive
         ? 'text-indigo-500 dark:text-indigo-400'
         : 'text-gray-500 dark:text-gray-400',
     ].join(' ');
 
   const userInitial = profile?.display_name?.[0] || profile?.avatar_emoji || user?.email?.[0] || '?';
 
   return (
     <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
       {/* ===== Desktop Sidebar ===== */}
       <aside className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-64 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-r border-gray-200 dark:border-gray-700 z-30">
         {/* Logo */}
         <div className="flex items-center gap-2 px-6 py-6">
           <span className="text-3xl select-none">🏠</span>
           <span className="text-xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
             FamilyHub
           </span>
         </div>
 
         {/* Nav links */}
         <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
           {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
             <NavLink key={to} to={to} end={to === '/'} className={navLinkClass}>
               <Icon size={20} />
               <span>{label}</span>
             </NavLink>
           ))}
         </nav>
 
         {/* Dark mode toggle */}
         <div className="px-4 py-2">
           <button
             onClick={toggleDark}
             className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors duration-200"
             aria-label="Переключить тему"
           >
             {dark ? <Sun size={20} /> : <Moon size={20} />}
             <span>{dark ? 'Светлая тема' : 'Тёмная тема'}</span>
           </button>
         </div>
 
         {/* User info */}
         <div className="px-4 py-4 border-t border-gray-200 dark:border-gray-700">
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-md select-none">
               {userInitial}
             </div>
             <div className="flex-1 min-w-0">
               <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">
                 {profile?.display_name || user?.email || 'Пользователь'}
               </p>
             </div>
             <button
               onClick={signOut}
               className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors duration-200"
               aria-label="Выйти"
               title="Выйти"
             >
               <LogOut size={18} />
             </button>
           </div>
         </div>
       </aside>
 
       {/* ===== Mobile Header ===== */}
       <header className="md:hidden fixed top-0 inset-x-0 h-14 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4 z-30">
         <div className="flex items-center gap-2">
           <span className="text-2xl select-none">🏠</span>
           <span className="text-lg font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
             FamilyHub
           </span>
         </div>
         <div className="flex items-center gap-2">
           <button
             onClick={toggleDark}
             className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
             aria-label="Переключить тему"
           >
             {dark ? <Sun size={20} /> : <Moon size={20} />}
           </button>
           <button
             onClick={signOut}
             className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
             aria-label="Выйти"
             title="Выйти"
           >
             <LogOut size={18} />
           </button>
           <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow select-none">
             {userInitial}
           </div>
         </div>
       </header>
 
       {/* ===== Main Content ===== */}
       <main className="md:ml-64 min-h-screen pt-14 md:pt-0 pb-20 md:pb-0">
         <div className="p-4 md:p-8 max-w-7xl mx-auto slide-up">
           <Outlet />
         </div>
       </main>
 
       {/* ===== Mobile Bottom Navigation ===== */}
       <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-t border-gray-200 dark:border-gray-700 z-30 safe-area-pb">
         <div className="grid grid-cols-6 h-16">
           {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
             <NavLink key={to} to={to} end={to === '/'} className={mobileNavClass}>
               <Icon size={22} />
               <span>{label}</span>
             </NavLink>
           ))}
         </div>
       </nav>
     </div>
   );
 }
 
 export default Layout;
