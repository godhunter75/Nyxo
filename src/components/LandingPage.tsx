import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Shield, Zap, Sparkles, ArrowRight, LogOut } from "lucide-react";
import { AuthModal } from "./AuthModal";
import { auth, db } from "../lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";

interface LandingPageProps {
  onStart: () => void;
  onlineCount: number;
}

export function LandingPage({ onStart, onlineCount }: LandingPageProps) {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleStartInteraction = async () => {
    if (currentUser) {
      // Check if profile exists
      try {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          onStart();
        } else {
          setIsAuthModalOpen(true);
        }
      } catch (err) {
        setIsAuthModalOpen(true);
      }
    } else {
      setIsAuthModalOpen(true);
    }
  };

  const handleSignOut = () => {
    signOut(auth);
  };

  // Quick start via Enter key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') handleStartInteraction();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleStartInteraction]);

  return (
    <div className="relative min-h-[100dvh] bg-slate-50 flex flex-col items-center justify-start md:justify-center py-20 px-6 sm:p-12 overflow-x-hidden overflow-y-auto selection:bg-black/10">
      
      {/* Texture & Grid Overlays */}
      <div className="bg-noise" />
      <div className="absolute inset-0 bg-grid-white [mask-image:radial-gradient(ellipse_at_center,white_10%,transparent_70%)] opacity-40 pointer-events-none" />

      {/* Dramatic Ambient Lighting */}
      <div className="absolute top-[10%] left-[20%] w-[30rem] h-[30rem] bg-indigo-600/15 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[10%] right-[20%] w-[40rem] h-[40rem] bg-blue-600/10 rounded-full blur-[150px] pointer-events-none" />

      {/* Top Brand Marker */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="absolute top-8 left-8 sm:top-12 sm:left-12 flex items-center gap-3 z-20"
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-black/5 border border-black/5 backdrop-blur-md shadow-sm">
          <div className="w-2.5 h-2.5 bg-zinc-900 rounded-full" />
        </div>
        <span className="text-xl text-zinc-900 font-display font-bold tracking-tight">Nyxo</span>
      </motion.div>

      {/* Hero Section */}
      <main className="relative z-20 max-w-5xl w-full flex flex-col items-center text-center mt-12 pb-24">
        
        {/* Live Counter */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-black/5 bg-white/60 backdrop-blur-md mb-8 shadow-sm"
        >
          <div className="relative flex items-center justify-center w-2 h-2">
            <div className="absolute w-full h-full rounded-full bg-green-500 animate-ping opacity-75" />
            <div className="relative w-1.5 h-1.5 rounded-full bg-green-500" />
          </div>
          <span className="text-xs font-semibold text-zinc-600 tracking-wider uppercase">
            {onlineCount.toLocaleString()} online
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="text-5xl sm:text-7xl md:text-[6rem] font-display font-bold tracking-tighter text-zinc-900 mb-6 leading-[1.05]"
        >
          Simple text chat.<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-b from-zinc-900 via-zinc-600 to-zinc-400">
            Find your match.
          </span>
        </motion.h1>

        {/* Subhead */}
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="text-lg sm:text-2xl text-zinc-500 mb-12 max-w-2xl font-light tracking-tight leading-relaxed"
        >
          Anonymous 1-on-1 text chat based on age & gender.<br className="hidden sm:block" /> 
          Connect with who you want.
        </motion.p>

        {/* Primary CTA */}
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <motion.button
            onClick={handleStartInteraction}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="group relative inline-flex items-center justify-center gap-3 px-10 py-5 bg-zinc-900 text-white font-semibold rounded-full overflow-hidden shadow-xl transition-all ring-1 ring-black/5 ring-offset-4 ring-offset-slate-50"
          >
            <div className="absolute inset-0 w-full h-full bg-gradient-to-b from-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative text-lg tracking-tight font-display">Start Chatting</span>
            <ArrowRight className="relative w-5 h-5 text-white group-hover:translate-x-1 transition-transform" />
          </motion.button>

          {currentUser && (
            <motion.button
              onClick={handleSignOut}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4 }}
              className="group flex items-center justify-center gap-2 px-6 py-4 rounded-full text-zinc-500 font-medium hover:text-zinc-900 hover:bg-black/5 transition-all outline-none focus:ring-2 focus:ring-black/5"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </motion.button>
          )}
        </div>
        
        {/* Hotkey Hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.6 }}
          className="text-zinc-500 text-sm mt-5 tracking-tight"
        >
          Press <kbd className="px-2 py-0.5 rounded bg-black/5 border border-black/10 font-mono text-[10px] mx-1 text-zinc-600">Enter</kbd> to begin.
        </motion.p>
      </main>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setIsAuthModalOpen(false);
          onStart();
        }}
      />
    </div>
  );
}
