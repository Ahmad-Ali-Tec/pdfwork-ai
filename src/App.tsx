
import { useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';

import { auth } from './firebase';
import type { PageRoute, ToolId } from './types/pdf';
import { navigate, useRoute, Link } from './seo/router';
import { pagePath, toolRoute } from './seo/routes';
import { Header } from './components/Header';
import { Homepage } from './components/Homepage';
import { AboutPage } from './components/AboutPage';
import { PrivacyPage } from './components/PrivacyPage';
import { ContactPage } from './components/ContactPage';
import { Footer } from './components/Footer';

export default function App() {
  const route = useRoute();
  const currentPage = route.page === 'notfound' ? null : route.page;
  const activeTool = route.tool;
  const setCurrentPage = (page: PageRoute) => navigate(pagePath(page));
  const setActiveTool = (tool: ToolId | null) => navigate(tool ? toolRoute(tool).path : '/');

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [showAuth, setShowAuth] = useState(false);
  const [isLogin, setIsLogin] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Monitor Firebase authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Select PDF tool
  const handleSelectTool = (tool: ToolId | null) => {
    setActiveTool(tool);

    if (tool !== null) {
      setTimeout(() => {
        document.getElementById('pdf-workspace')?.scrollIntoView({
          behavior: 'smooth',
        });
      }, 40);
    }
  };

  // Login and registration
  const handleAuthentication = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setAuthError('');
    setAuthLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }

      setShowAuth(false);
      setEmail('');
      setPassword('');
    } catch (error) {
      const firebaseError = error as { code?: string };

      const messages: Record<string, string> = {
        'auth/invalid-email': 'Please enter a valid email address.',
        'auth/invalid-credential': 'Incorrect email or password.',
        'auth/email-already-in-use': 'This email is already registered.',
        'auth/weak-password': 'Password must contain at least 6 characters.',
        'auth/too-many-requests': 'Too many attempts. Please try again later.',
        'auth/network-request-failed':
          'Network error. Check your internet connection.',
      };

      setAuthError(
        messages[firebaseError.code || ''] ||
          'Authentication failed. Please try again.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      setActiveTool(null);
    } catch {
      setAuthError('Unable to log out. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc] text-slate-900">

      {/* Website Header */}
      <Header
        currentPage={currentPage ?? 'home'}
        onNavigatePage={setCurrentPage}
        onSelectTool={handleSelectTool}
        onAuthClick={() => { setShowAuth(true); setAuthError(''); }}
        userEmail={user?.email ?? null}
        authLoading={loading}
        onLogout={handleLogout}
      />

      {/* Website Pages */}
      <div className="flex-1">

        {currentPage === null && (
          <main className="text-center py-24 px-4">
            <h1 className="text-3xl font-bold">Page not found</h1>
            <p className="mt-4"><Link to="/" className="text-blue-700 underline">See all PDF tools</Link></p>
          </main>
        )}

        {currentPage === 'home' && (
          <Homepage
            activeTool={activeTool}
            onSelectTool={setActiveTool}
          />
        )}

        {currentPage === 'about' && (
          <AboutPage onNavigatePage={setCurrentPage} />
        )}

        {currentPage === 'privacy' && (
          <PrivacyPage onNavigatePage={setCurrentPage} />
        )}

        {currentPage === 'contact' && (
          <ContactPage onNavigatePage={setCurrentPage} />
        )}

      </div>

      {/* Website Footer */}
      <Footer
        onNavigatePage={setCurrentPage}
      />

      {/* Login and Registration Popup */}
      {showAuth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">

          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">

            <div className="mb-6 flex items-center justify-between">

              <h2 className="text-2xl font-bold">
                {isLogin ? 'Welcome Back' : 'Create Account'}
              </h2>

              <button
                onClick={() => setShowAuth(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-2xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close"
              >
                ×
              </button>

            </div>

            <form onSubmit={handleAuthentication} className="space-y-4">

              <input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />

              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (minimum 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />

              {authError && (
                <p className="text-sm text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="min-h-11 w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {authLoading
                  ? 'Please wait...'
                  : isLogin
                    ? 'Login'
                    : 'Create Account'}
              </button>

            </form>

            <p className="mt-5 text-center text-sm text-slate-600">

              {isLogin
                ? "Don't have an account?"
                : 'Already have an account?'}

              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setAuthError('');
                }}
                className="ml-2 min-h-11 px-2 font-semibold text-blue-700 hover:text-blue-800"
              >
                {isLogin ? 'Sign Up' : 'Login'}
              </button>

            </p>

          </div>
        </div>
      )}

    </div>
  );
}
