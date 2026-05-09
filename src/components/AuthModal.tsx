import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, X, ChevronRight, User as UserIcon } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInAnonymously 
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'profile'>('login');
  
  useEffect(() => {
    const user = auth.currentUser;
    if (user && isOpen && mode !== 'profile') {
      const checkProfile = async () => {
        try {
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          if (!docSnap.exists()) {
            setMode('profile');
          } else {
            onSuccess();
          }
        } catch (e) {
          setMode('profile');
        }
      };
      checkProfile();
    }
  }, [isOpen]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Profile fields
  const [ageGroup, setAgeGroup] = useState<string>('');
  const [gender, setGender] = useState<string>('');

  const renderFirebaseError = (message: string) => {
    if (message.includes('auth/admin-restricted-operation') || message.includes('auth/operation-not-allowed')) {
      return "This sign-in method is not enabled. Please enable it in the Firebase Console under Authentication > Sign-in method.";
    }
    return message;
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let userCred;
      if (mode === 'signup') {
        userCred = await createUserWithEmailAndPassword(auth, email, password);
        setMode('profile');
      } else {
        userCred = await signInWithEmailAndPassword(auth, email, password);
        // Check if profile exists
        const docRef = doc(db, 'users', userCred.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          setMode('profile');
        } else {
          onSuccess();
        }
      }
    } catch (err: any) {
      setError(renderFirebaseError(err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleAnonymousAuth = async () => {
    setError('');
    setLoading(true);
    try {
      const userCred = await signInAnonymously(auth);
      const docRef = doc(db, 'users', userCred.user.uid);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        setMode('profile');
      } else {
        onSuccess();
      }
    } catch (err: any) {
      setError(renderFirebaseError(err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ageGroup || !gender) {
      setError("Please fill out all fields");
      return;
    }
    
    setError('');
    setLoading(true);
    const user = auth.currentUser;
    if (!user) return;

    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email || null,
        gender,
        ageGroup,
        isAnonymous: user.isAnonymous,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      onSuccess();
    } catch (err: any) {
      setError(renderFirebaseError(err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden shadow-black/20"
          >
            <div className="absolute top-4 right-4 z-10">
              <button 
                onClick={onClose}
                className="p-2 rounded-full hover:bg-black/5 text-zinc-400 hover:text-zinc-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8">
              {mode !== 'profile' ? (
                <>
                  <div className="text-center mb-8">
                    <h2 className="text-2xl font-display font-semibold tracking-tight text-zinc-900">
                      {mode === 'login' ? 'Welcome back' : 'Create an account'}
                    </h2>
                    <p className="text-zinc-500 text-sm mt-2">
                      {mode === 'login' ? 'Enter your details to continue.' : 'Sign up to start chatting.'}
                    </p>
                  </div>

                  <form onSubmit={handleEmailAuth} className="space-y-4">
                    {error && (
                      <div className="p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">
                        {error}
                      </div>
                    )}
                    
                    <div className="space-y-3">
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                        <input 
                          type="email" 
                          placeholder="Email address"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                          required
                        />
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                        <input 
                          type="password" 
                          placeholder="Password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                          required
                        />
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      disabled={loading}
                      className="w-full py-3 px-4 bg-zinc-900 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Sign Up'}
                      {!loading && <ChevronRight className="w-4 h-4" />}
                    </button>
                  </form>

                  <div className="my-6 flex items-center">
                    <div className="flex-1 border-t border-black/5" />
                    <span className="px-4 text-xs text-zinc-400 font-medium tracking-wide uppercase">or</span>
                    <div className="flex-1 border-t border-black/5" />
                  </div>

                  <button 
                    onClick={handleAnonymousAuth}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-white border border-black/10 text-zinc-900 rounded-xl text-sm font-medium hover:bg-zinc-50 transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    <UserIcon className="w-4 h-4" />
                    Sign in anonymously
                  </button>

                  <div className="mt-8 text-center">
                    <button 
                      onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                      className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors font-medium"
                    >
                      {mode === 'login' ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-center mb-8">
                    <h2 className="text-2xl font-display font-semibold tracking-tight text-zinc-900">
                      Complete Profile
                    </h2>
                    <p className="text-zinc-500 text-sm mt-2">
                      Help us find the right match for you.
                    </p>
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    {error && (
                      <div className="p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">
                        {error}
                      </div>
                    )}
                    
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">Age Group</label>
                        <select 
                          value={ageGroup}
                          onChange={(e) => setAgeGroup(e.target.value)}
                          className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                          required
                        >
                          <option value="" disabled>Select age group</option>
                          <option value="Under 18">Under 18</option>
                          <option value="18-24">18-24</option>
                          <option value="25-34">25-34</option>
                          <option value="35-44">35-44</option>
                          <option value="45-54">45-54</option>
                          <option value="55-64">55-64</option>
                          <option value="65+">65+</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">Gender</label>
                        <select 
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                          required
                        >
                          <option value="" disabled>Select gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      disabled={loading}
                      className="w-full py-3 px-4 bg-zinc-900 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
                    >
                      {loading ? 'Saving...' : 'Start Chatting'}
                      {!loading && <ChevronRight className="w-4 h-4" />}
                    </button>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
