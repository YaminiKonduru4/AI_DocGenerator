import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { Dashboard } from './pages/Dashboard';
import { NewProject } from './pages/NewProject';
import { Editor } from './pages/Editor';
import { Project, User } from './types';
import { dbService } from './services/dbService';

// Mock Authentication
const mockUser: User = { id: '1', name: 'Demo User', email: 'demo@docugen.ai' };

const Layout: React.FC<{ children: React.ReactNode; user: User | null; onLogout: () => void; onNavigateHome: () => void }> = ({ children, user, onLogout, onNavigateHome }) => {
  const location = useLocation();
  const isEditor = location.pathname.includes('editor');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      <Header 
        user={user} 
        onLogout={onLogout} 
        onNavigateHome={onNavigateHome} 
      />
      <main className={isEditor ? '' : ''}>
        {children}
      </main>
    </div>
  );
};

const LoginScreen: React.FC<{ onLogin: () => void }> = ({ onLogin }) => (
  <div className="min-h-screen flex items-center justify-center bg-[url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop')] bg-cover bg-center">
    <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"></div>
    <div className="relative bg-slate-800/90 p-10 rounded-2xl shadow-2xl border border-slate-600 max-w-md w-full text-center">
      <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/20">
        <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </div>
      <h1 className="text-3xl font-bold text-white mb-2">DocuGen AI</h1>
      <p className="text-slate-400 mb-8">Intelligent Document Authoring Platform</p>
      
      <button 
        onClick={onLogin}
        className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-lg font-bold hover:from-cyan-400 hover:to-blue-500 transition-all shadow-lg hover:shadow-cyan-500/25 flex items-center justify-center gap-2"
      >
        Sign in with Demo Account
      </button>
      <p className="mt-6 text-xs text-slate-500">By continuing, you agree to our Terms of Service.</p>
    </div>
  </div>
);

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(false);

  // Fetch projects from DB on login
  useEffect(() => {
    if (user) {
      setLoading(true);
      dbService.getProjects(user.id)
        .then(data => setProjects(data))
        .catch(err => console.error("Failed to load projects", err))
        .finally(() => setLoading(false));
    }
  }, [user]);

  const handleLogin = () => setUser(mockUser);
  const handleLogout = () => {
    setUser(null);
    setCurrentProject(null);
    setProjects([]);
  };

  const createProject = async (project: Project) => {
    if (!user) return;
    try {
      await dbService.createProject(project, user.id);
      setProjects([project, ...projects]);
      setIsCreating(false);
      setCurrentProject(project);
    } catch (e) {
      alert("Failed to save project to database. Check console for details.");
    }
  };

  const updateProject = async (updated: Project) => {
    // Optimistic update
    const newProjects = projects.map(p => p.id === updated.id ? updated : p);
    setProjects(newProjects);
    setCurrentProject(updated);

    // DB update in background
    try {
      await dbService.updateProject(updated);
    } catch (e) {
      console.error("Failed to sync update to DB");
      // Ideally revert state here on failure
    }
  };

  const handleGoHome = () => {
    setCurrentProject(null);
    setIsCreating(false);
    window.location.hash = '#/';
  };

  return (
    <HashRouter>
      {!user ? (
        <LoginScreen onLogin={handleLogin} />
      ) : (
        <Layout user={user} onLogout={handleLogout} onNavigateHome={handleGoHome}>
           {currentProject ? (
             <Editor 
                project={currentProject} 
                onUpdateProject={updateProject} 
                onClose={() => setCurrentProject(null)} 
             />
           ) : isCreating ? (
             <NewProject 
                onCancel={() => setIsCreating(false)} 
                onProjectCreated={createProject} 
             />
           ) : (
             <Dashboard 
                projects={projects} 
                onCreateNew={() => setIsCreating(true)}
                onOpenProject={setCurrentProject}
             />
           )}
           {loading && !currentProject && !isCreating && (
              <div className="fixed inset-0 flex items-center justify-center bg-slate-900/50 z-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
              </div>
           )}
        </Layout>
      )}
    </HashRouter>
  );
}