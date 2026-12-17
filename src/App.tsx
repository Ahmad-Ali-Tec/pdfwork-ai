
import { useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';

import { auth } from './firebase';
import {
  fetchProfile,
  claimWeeklyCredits,
  ApiError,
  type UserProfile,
} from './components/userCredits';

import type { PageRoute, ToolId } from './types/pdf';
import { Header } from './components/Header';
import { Homepage } from './components/Homepage';
import { AboutPage } from './components/AboutPage';
import { PrivacyPage } from './components/PrivacyPage';
import { ContactPage } from './components/ContactPage';
import { Footer } from './components/Footer';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [showAuth, setShowAuth] = useState(false);
  const [isLogin, setIsLogin] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [creditMessage, setCreditMessage] = useState('');
  const [claiming, setClaiming] = useState(false);

  // Monitor Firebase authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Load the backend profile (and credits) whenever the logged-in user changes.
  // The first call creates the account in D1 with the 500 signup credits.
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setCreditMessage('');
      return;
    }

    let cancelled = false;
    fetchProfile()
      .then((p) => {
        if (!cancelled) {
          setProfile(p);
          setCreditMessage('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setCreditMessage(
            err instanceof ApiError ? err.message : 'Could not load credits.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleClaimWeekly = async () => {
    setClaiming(true);
    setCreditMessage('');
    try {
      const result = await claimWeeklyCredits();
      setCreditMessage(`+${result.granted} credits added!`);
      setProfile(await fetchProfile());
    } catch (err) {
      setCreditMessage(
        err instanceof ApiError ? err.message : 'Could not claim credits.'
      );
    } finally {
      setClaiming(false);
    }
  };

  // Select PDF tool
  const handleSelectTool = (tool: ToolId | null) => {
    setCurrentPage('home');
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
        // The backend profile + 500 signup credits are created automatically
        // by the /api/me call that runs when the user state changes.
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
      setCurrentPage('home');
    } catch {
      setAuthError('Unable to log out. Please try again.');
    }
  };

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#081022] text-white">
        Loading PDFWork AI...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#081022] text-slate-50">

      {/* Website Header */}
      <Header
        currentPage={currentPage}
        onNavigatePage={setCurrentPage}
        onSelectTool={handleSelectTool}
      />

      {/* Account Controls */}
      <div className="flex justify-end items-center gap-3 px-6 py-3">

        {user ? (
          <>
            {profile && (
              <span className="rounded-lg border border-blue-500/40 bg-blue-500/10 px-3 py-2 text-sm font-semibold text-blue-300">
                {profile.credits} credits
              </span>
            )}

            {profile?.weeklyBonusAvailable && (
              <button
                onClick={handleClaimWeekly}
                disabled={claiming}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {claiming ? 'Claiming...' : 'Claim +500 weekly'}
              </button>
            )}

            {creditMessage && (
              <span className="text-sm text-amber-300">{creditMessage}</span>
            )}

            <span className="text-sm text-slate-300">
              {user.email}
            </span>

            <button
              onClick={handleLogout}
              className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            >
              Logout
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              setShowAuth(true);
              setAuthError('');
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            Login / Sign Up
          </button>
        )}

      </div>

      {/* Website Pages */}
      <div className="flex-1">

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
        onSelectTool={handleSelectTool}
      />

      {/* Login and Registration Popup */}
      {showAuth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#101c35] p-6 shadow-2xl">

            <div className="mb-6 flex items-center justify-between">

              <h2 className="text-2xl font-bold">
                {isLogin ? 'Welcome Back' : 'Create Account'}
              </h2>

              <button
                onClick={() => setShowAuth(false)}
                className="text-2xl text-slate-400 hover:text-white"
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
                className="w-full rounded-lg border border-slate-600 bg-[#081022] p-3 text-white outline-none focus:border-blue-500"
              />

              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (minimum 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-600 bg-[#081022] p-3 text-white outline-none focus:border-blue-500"
              />

              {authError && (
                <p className="text-sm text-red-400">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {authLoading
                  ? 'Please wait...'
                  : isLogin
                    ? 'Login'
                    : 'Create Account'}
              </button>

            </form>

            <p className="mt-5 text-center text-sm text-slate-300">

              {isLogin
                ? "Don't have an account?"
                : 'Already have an account?'}

              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setAuthError('');
                }}
                className="ml-2 font-semibold text-blue-400 hover:text-blue-300"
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
