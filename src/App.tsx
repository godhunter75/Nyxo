/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { ChatRoom } from './components/ChatRoom';
import { PremiumModal } from './components/PremiumModal';
import { socket } from './lib/socket';

type ViewMode = 'landing' | 'chat';

export default function App() {
  const [view, setView] = useState<ViewMode>('landing');
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [onlineCount, setOnlineCount] = useState(142854);

  useEffect(() => {
    // We can listen to some background stats even before fully connecting the chat
    const onOnlineCount = (count: number) => {
      setOnlineCount(count);
    };
    
    // Briefly connect just to get the counter or use a polling endpoint
    // For this prototype, we'll let the user connect silently or fetch
    fetch('/api/health')
      .then(res => res.json())
      .then(data => {
        if (data.activeUsers) setOnlineCount(data.activeUsers);
      })
      .catch(() => {});

    socket.on('online_count', onOnlineCount);

    return () => {
      socket.off('online_count', onOnlineCount);
    };
  }, []);

  return (
    <>
      {view === 'landing' ? (
        <LandingPage 
          onStart={() => setView('chat')} 
          onlineCount={onlineCount} 
        />
      ) : (
        <ChatRoom 
          onBack={() => setView('landing')} 
          onOpenPremium={() => setIsPremiumOpen(true)} 
          onlineCount={onlineCount}
        />
      )}

      <PremiumModal 
        isOpen={isPremiumOpen} 
        onClose={() => setIsPremiumOpen(false)} 
      />
    </>
  );
}
