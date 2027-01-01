 import React from 'react';
 import { Routes, Route, Navigate } from 'react-router-dom';
 import { useAuth } from './lib/AuthContext';
 
 import Layout from './components/Layout';
 import DashboardPage from './pages/DashboardPage';
 import GoalsPage from './pages/GoalsPage';
 import ShoppingPage from './pages/ShoppingPage';
 import MoviesPage from './pages/MoviesPage';
 import LeisurePage from './pages/LeisurePage';
 import NotesPage from './pages/NotesPage';
 import AuthPage from './pages/AuthPage';
 
 function App() {
   const { user, family, loading } = useAuth();
 
   if (loading) {
     return (
       <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 animate-gradient">
         <div className="flex flex-col items-center gap-6 fade-in">
           <div className="text-6xl drop-shadow-lg select-none">🏠</div>
           <h1 className="text-4xl font-bold text-white tracking-tight drop-shadow-md">
             FamilyHub
           </h1>
           <div className="relative w-12 h-12">
             <div className="absolute inset-0 rounded-full border-4 border-white/30" />
             <div className="absolute inset-0 rounded-full border-4 border-t-white border-r-transparent border-b-transparent border-l-transparent animate-spin" />
           </div>
           <p className="text-white/80 text-lg font-medium tracking-wide">
             Загрузка...
           </p>
         </div>
         <style>{`
           @keyframes gradient-shift {
             0% { background-position: 0% 50%; }
             50% { background-position: 100% 50%; }
             100% { background-position: 0% 50%; }
           }
           .animate-gradient {
             background-size: 200% 200%;
             animation: gradient-shift 4s ease infinite;
           }
         `}</style>
       </div>
     );
   }
 
   if (!user || !family) {
     return <AuthPage />;
   }
 
   return (
     <Routes>
       <Route element={<Layout />}>
         <Route index element={<DashboardPage />} />
         <Route path="/goals" element={<GoalsPage />} />
         <Route path="/shopping" element={<ShoppingPage />} />
         <Route path="/movies" element={<MoviesPage />} />
         <Route path="/leisure" element={<LeisurePage />} />
         <Route path="/notes" element={<NotesPage />} />
       </Route>
       <Route path="*" element={<Navigate to="/" replace />} />
     </Routes>
   );
 }
 
 export default App;
