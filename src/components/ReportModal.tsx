import { motion, AnimatePresence } from "motion/react";
import { X, AlertTriangle, Shield, CheckCircle2 } from "lucide-react";
import { useState } from "react";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReport: () => void;
}

export function ReportModal({ isOpen, onClose, onReport }: ReportModalProps) {
  const [step, setStep] = useState<"form" | "success">("form");
  const [reason, setReason] = useState("");

  const handleSubmit = () => {
    if (!reason) return;
    onReport();
    setStep("success");
    setTimeout(() => {
      onClose();
      setTimeout(() => setStep("form"), 300);
    }, 2000);
  };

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
            transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.4 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm z-50 p-4"
          >
            <div className="relative p-6 sm:p-8 bg-white/95 backdrop-blur-2xl rounded-[2rem] shadow-2xl border border-black/5 overflow-hidden">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-zinc-900 hover:bg-black/5 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <AnimatePresence mode="wait">
                {step === "form" ? (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex flex-col items-center text-center"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mb-5 ring-1 ring-red-100">
                      <AlertTriangle className="w-7 h-7 text-red-500" />
                    </div>
                    <h3 className="text-2xl font-display font-semibold text-zinc-900 mb-2 tracking-tight">Report User</h3>
                    <p className="text-zinc-500 text-sm mb-6 leading-relaxed">
                      If this person is making you uncomfortable or breaking the rules, let us know.
                    </p>

                    <div className="w-full space-y-2 mb-6">
                      {["Spam or bots", "Inappropriate behavior", "Harassment or hate speech"].map((opt) => (
                        <button
                          key={opt}
                          onClick={() => setReason(opt)}
                          className={`w-full p-3 rounded-xl border text-sm transition-all text-left font-medium ${
                            reason === opt 
                            ? "bg-red-50 border-red-200 text-red-700" 
                            : "bg-white border-black/5 text-zinc-700 hover:bg-slate-50"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={handleSubmit}
                      disabled={!reason}
                      className="w-full py-3.5 rounded-xl bg-zinc-900 text-white font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-transform"
                    >
                      Submit Report
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col items-center text-center py-6"
                  >
                    <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mb-5">
                      <CheckCircle2 className="w-8 h-8 text-green-500" />
                    </div>
                    <h3 className="text-2xl font-display font-semibold text-zinc-900 mb-2 tracking-tight">Report Sent</h3>
                    <p className="text-zinc-500 text-sm">
                      Thank you for keeping the community safe.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
