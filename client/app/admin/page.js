'use client';

import { useEffect, useState } from 'react';

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:4000';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // EventSource is built into the browser and reconnects by itself
    const source = new EventSource(SERVER_URL + '/stats');
    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);
    source.onmessage = (event) => setStats(JSON.parse(event.data));
    return () => source.close(); // stop listening when leaving the page
  }, []);

  return (
    <main>
      <h1>Live Statistics</h1>
      <p role="status">{connected ? 'Live' : 'Not connected to the server'}</p>

      {stats && (
        <dl className="stats">
          <div>
            <dt>Connected users</dt>
            <dd>{stats.connectedUsers}</dd>
          </div>
          <div>
            <dt>Messages in the last minute</dt>
            <dd>{stats.messagesPerMinute}</dd>
          </div>
          <div>
            <dt>Largest room</dt>
            <dd>{stats.largestRoom ? stats.largestRoom.name + ' (' + stats.largestRoom.count + ')' : '-'}</dd>
          </div>
          <div>
            <dt>Most active user (since server start)</dt>
            <dd>
              {stats.mostActiveUser ? stats.mostActiveUser.name + ' (' + stats.mostActiveUser.count + ')' : '-'}
            </dd>
          </div>
        </dl>
      )}
    </main>
  );
}
