import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import LogoMark from '../components/LogoMark';

function signInMessage(err) {
  const code = err && err.code ? err.code : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in was cancelled.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.';
  }
  return 'Could not sign in with Google. Check your connection and try again.';
}

export default function LandingView() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [signInError, setSignInError] = useState('');
  const navigate = useNavigate();
  const { user, role, signInTeacher, loading } = useAuthStore();
  const isTeacher = user && role === 'teacher';

  const handleJoin = (e) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setError('Enter the 6-character code shown on the projector.');
      return;
    }
    if (cleanCode.length !== 6) {
      setError('Session codes are 6 characters long.');
      return;
    }
    navigate(`/join/${cleanCode}`);
  };

  const handleTeacherSignIn = async () => {
    setSignInError('');
    try {
      await signInTeacher();
      navigate('/lectures');
    } catch (err) {
      setSignInError(signInMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-forest-50 flex flex-col p-4 md:p-8">
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between py-2">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-xl font-extrabold tracking-tight text-forest-900">
            Lost-o-meter
          </span>
        </div>
        {isTeacher && (
          <button
            type="button"
            onClick={() => navigate('/lectures')}
            className="min-h-[40px] px-4 text-sm font-bold text-forest-900 bg-white hover:bg-forest-100 border border-forest-200 rounded-xl transition-colors"
          >
            My lectures
          </button>
        )}
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-md w-full bg-white rounded-2xl p-6 sm:p-8 border border-forest-100 shadow-xl">
          <h1 className="text-2xl md:text-3xl font-extrabold text-forest-900 tracking-tight text-center text-balance">
            Lost in class? Tell your teacher anonymously.
          </h1>
          <p className="text-sm md:text-base text-forest-600 mt-2 text-center text-pretty">
            One tap tells your teacher which slide lost you. You don't need an account or an app.
          </p>

          <form onSubmit={handleJoin} noValidate className="mt-8">
            <label htmlFor="join-code" className="block text-sm font-bold text-forest-900 mb-2">
              Session code
            </label>
            <input
              id="join-code"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={6}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                setError('');
              }}
              placeholder="e.g. K7MP2Q"
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? 'join-code-error' : 'join-code-help'}
              className="w-full text-center text-2xl font-mono font-black tracking-[0.25em] py-3 px-4 rounded-xl border-2 border-forest-200 bg-forest-50 placeholder:text-forest-400 placeholder:font-semibold placeholder:tracking-normal focus:outline-none focus:border-forest-700 focus:bg-white transition-colors"
            />
            {error ? (
              <p id="join-code-error" role="alert" className="text-sm font-semibold text-lost-dark mt-2">
                {error}
              </p>
            ) : (
              <p id="join-code-help" className="text-sm text-forest-600 mt-2">
                6 letters and numbers, shown on the projector.
              </p>
            )}

            <button
              type="submit"
              className="mt-5 w-full min-h-[52px] bg-forest-900 hover:bg-forest-700 text-white font-extrabold text-base rounded-xl shadow-lg transition active:scale-[0.99]"
            >
              Join session
            </button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-forest-100" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-xs font-semibold uppercase tracking-wider text-forest-600">
                For teachers
              </span>
            </div>
          </div>

          {isTeacher ? (
            <button
              type="button"
              onClick={() => navigate('/lectures')}
              className="w-full min-h-[48px] px-4 rounded-xl border border-forest-200 hover:bg-forest-50 text-forest-900 text-sm font-bold transition-colors"
            >
              Go to my lectures
            </button>
          ) : (
            <button
              type="button"
              onClick={handleTeacherSignIn}
              disabled={loading}
              className="w-full min-h-[48px] px-4 rounded-xl border border-forest-200 hover:bg-forest-50 disabled:opacity-60 text-forest-900 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              {loading ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
          {signInError && (
            <p role="alert" className="text-sm font-semibold text-lost-dark mt-3 text-center">
              {signInError}
            </p>
          )}
        </div>
      </main>

      <footer className="max-w-4xl mx-auto w-full text-center text-xs text-forest-600 py-4">
        Lost-o-meter · Frontend Frameworks & Technologies capstone · Alliance University
      </footer>
    </div>
  );
}
