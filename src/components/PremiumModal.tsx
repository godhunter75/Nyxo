import { motion, AnimatePresence } from "motion/react";
import { X, Sparkles, Filter, ShieldCheck, Zap } from "lucide-react";

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PremiumModal({ isOpen, onClose }: PremiumModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-md z-40 transition-all"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.5 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-50 p-4 max-h-[100dvh]"
          >
            {/* The Animated Border Container */}
            <div className="relative group rounded-[2.5rem] p-[1px] overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)] h-full max-h-[calc(100dvh-2rem)] flex flex-col">
              {/* Rotating Gradient Background */}
              <div className="absolute inset-[-100%] bg-[conic-gradient(from_0deg,transparent_0_340deg,black_360deg)] animate-[spin_4s_linear_infinite] opacity-10" />
              
              {/* Inner Modal Content */}
              <div className="relative p-6 sm:p-8 bg-white/95 backdrop-blur-2xl rounded-[2.5rem] h-full overflow-y-auto overflow-x-hidden flex flex-col items-center text-center border border-black/5 shadow-inner">
                
                {/* Close button */}
                <button
                  onClick={onClose}
                  className="absolute top-5 right-5 p-2 text-zinc-400 hover:text-zinc-900 hover:bg-black/5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Premium Icon Badge */}
                <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-zinc-900 mb-6 shadow-xl ring-1 ring-black/5 ring-offset-4 ring-offset-white mt-2">
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-transparent to-white/10" />
                  <Sparkles className="w-8 h-8 text-white" strokeWidth={1.5} />
                </div>

                <h2 className="text-4xl font-display font-bold tracking-tight text-zinc-900 mb-3">
                  Nyxo Pro
                </h2>
                <p className="text-zinc-500 text-[15px] mb-8 max-w-sm leading-relaxed tracking-tight">
                  Upgrade your experience. Connect instantly and chat comfortably.
                </p>

                <div className="space-y-5 w-full mb-10 text-left">
                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-black/5">
                    <div className="p-2.5 bg-white rounded-xl shrink-0 shadow-sm ring-1 ring-black/5">
                      <Filter className="w-5 h-5 text-zinc-900" />
                    </div>
                    <div>
                      <h4 className="text-zinc-900 font-medium tracking-tight">Filters</h4>
                      <p className="text-[13px] text-zinc-500 mt-0.5 leading-relaxed">Choose who you match with based on interests or location.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-black/5">
                    <div className="p-2.5 bg-white rounded-xl shrink-0 shadow-sm ring-1 ring-black/5">
                      <ShieldCheck className="w-5 h-5 text-zinc-900" />
                    </div>
                    <div>
                      <h4 className="text-zinc-900 font-medium tracking-tight">Premium Badge</h4>
                      <p className="text-[13px] text-zinc-500 mt-0.5 leading-relaxed">Stand out with a special badge on your profile.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-black/5">
                    <div className="p-2.5 bg-white rounded-xl shrink-0 shadow-sm ring-1 ring-black/5">
                      <Zap className="w-5 h-5 text-zinc-900" />
                    </div>
                    <div>
                      <h4 className="text-zinc-900 font-medium tracking-tight">Priority Matching</h4>
                      <p className="text-[13px] text-zinc-500 mt-0.5 leading-relaxed">Connect faster, even when the app is busy.</p>
                    </div>
                  </div>
                </div>

                <button className="relative overflow-hidden w-full p-[1px] rounded-full group cursor-pointer active:scale-95 transition-transform">
                  <div className="absolute inset-0 bg-gradient-to-r from-zinc-200 via-zinc-900 to-zinc-200 opacity-50 group-hover:opacity-100 transition-opacity" />
                  <div className="relative flex flex-col items-center justify-center w-full py-4 rounded-full bg-white group-hover:bg-slate-50 transition-colors">
                    <span className="text-zinc-900 font-display font-semibold text-lg tracking-tight">Get Pro</span>
                    <span className="text-[11px] font-medium text-zinc-500 mt-1 uppercase tracking-wider">Cancel Anytime</span>
                  </div>
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
