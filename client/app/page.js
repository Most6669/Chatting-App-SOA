'use client'; // this page runs in the browser

import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { ROOMS } from './rooms';

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:4000';

// Put two message lists together: no duplicates, ordered by number
function addMessages(oldList, newList) {
  const all = [...oldList];
  for (const message of newList) {
    if (!all.some((m) => m.seq === message.seq)) {
      all.push(message);
    }
  }
  all.sort((a, b) => a.seq - b.seq);
  return all;
}

export default function ChatPage() {
  const [name, setName] = useState('');
  const [room, setRoom] = useState(ROOMS[0]);
  const [text, setText] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [notice, setNotice] = useState(''); // "bob was muted" and similar
  const [joined, setJoined] = useState(false);
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [typers, setTypers] = useState([]); // names of the others who are typing
  const socketRef = useRef(null); // keeps the same socket between screen updates
  const lastSeqRef = useRef(null); // number of the last message received
  const typingTimerRef = useRef(null);

  // Close the connection if the user leaves the page
  useEffect(() => {
    return () => {
      clearTimeout(typingTimerRef.current);
      socketRef.current?.disconnect();
    };
  }, []);

  function join(event) {
    event.preventDefault();
    setError('');
    setMessages([]);
    setTypers([]);
    setNotice('');
    socketRef.current?.disconnect();
    lastSeqRef.current = null;
    // A random id for this visit, so the server recognises us when we reconnect
    const sessionId = crypto.getRandomValues(new Uint32Array(4)).join('-');
    let caughtUp = false; // true once the history of this connection has arrived

    // Remember the highest message number we have
    function remember(list) {
      for (const message of list) {
        lastSeqRef.current = Math.max(lastSeqRef.current, message.seq);
      }
    }

    const socket = io(SERVER_URL);
    socketRef.current = socket;

    // Runs on the first connection and again after every automatic reconnect
    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join', { name: name, room: room, sessionId: sessionId, lastSeq: lastSeqRef.current, adminPassword: adminPassword });
    });
    socket.on('disconnect', () => {
      setConnected(false);
      setTypers([]);
      caughtUp = false;
    });
    socket.on('history', (history) => {
      setJoined(true);
      setError('');
      setMessages((old) => addMessages(old, history));
      lastSeqRef.current = lastSeqRef.current || 0; // an empty room counts as "I have nothing"
      remember(history);
      caughtUp = true;
    });
    socket.on('message', (message) => {
      setMessages((old) => addMessages(old, [message]));
      // Before the history arrives, older missed messages may still be on the way
      if (caughtUp) {
        remember([message]);
      }
    });
    socket.on('typing', ({ name, isTyping }) => {
      setTypers((old) => {
        const others = old.filter((n) => n !== name);
        return isTyping ? [...others, name] : others;
      });
    });
    socket.on('presence', (list) => setUsers(list));
    socket.on('errorMsg', (problem) => setError(problem));
    socket.on('notice', (info) => setNotice(info));
    socket.on('kicked', (reason) => {
      setError(reason);
      setJoined(false);
    });
    socket.on('joinError', (problem) => {
      setError(problem);
      setJoined(false);
      socket.disconnect();
    });
  }

  function sendTyping(isTyping) {
    clearTimeout(typingTimerRef.current);
    if (socketRef.current.connected) {
      socketRef.current.emit('typing', { isTyping: isTyping });
    }
  }

  function changeText(value) {
    setText(value);
    sendTyping(value !== '');
    // No key pressed for 2 seconds = stopped typing
    typingTimerRef.current = setTimeout(() => sendTyping(false), 2000);
  }

  function leave() {
    clearTimeout(typingTimerRef.current);
    socketRef.current.disconnect();
    setJoined(false);
    setError('');
  }

  function send(event) {
    event.preventDefault();
    if (text.trim() === '') {
      return;
    }
    sendTyping(false);
    socketRef.current.emit('sendMessage', { text: text });
    setText('');
    setError('');
  }

  // Only decides which buttons to show; the server checks again
  const iAmAdmin = users.some((u) => u.name === name.trim() && u.isAdmin);

  if (!joined) {
    return (
      <main>
        <h1>Live Chat</h1>
        <form onSubmit={join}>
          <label>
            Name <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} required />
          </label>
          <label>
            Room{' '}
            <select value={room} onChange={(e) => setRoom(e.target.value)}>
              {ROOMS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Admin password (optional){' '}
            <input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} />
          </label>
          <button type="submit">Join</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
      </main>
    );
  }

  return (
    <main>
      <h1>Room: {room}</h1>
      <p>
        You are {name.trim()} ({connected ? 'connected' : 'disconnected'}){' '}
        <button onClick={leave}>Leave</button>
        {/* These two buttons are for showing state recovery in the demo */}
        {connected ? (
          <button onClick={() => socketRef.current.disconnect()}>Disconnect</button>
        ) : (
          <button onClick={() => socketRef.current.connect()}>Reconnect</button>
        )}
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}

      <div className="chat">
        <section className="messages">
          <ul aria-live="polite">
            {messages.map((m) => (
              <li key={m.seq}>
                <strong>{m.user}:</strong> {m.text}
              </li>
            ))}
          </ul>
          <p aria-live="polite">{typers.length > 0 && typers.join(', ') + ' typing...'}</p>
          <form onSubmit={send}>
            <input value={text} onChange={(e) => changeText(e.target.value)} maxLength={500} aria-label="Message" />
            <button type="submit" disabled={!connected}>Send</button>
          </form>
        </section>

        <aside className="users">
          <h2>Users</h2>
          <ul>
            {users.map((u) => (
              <li key={u.name}>
                {u.name} - {u.online ? 'online in ' + u.room : 'offline'}
                {u.isAdmin && ' (admin)'}
                {u.muted && ' (muted)'}
                {iAmAdmin && u.online && !u.isAdmin && (
                  <div>
                    <button onClick={() => socketRef.current.emit('mute', { name: u.name })} disabled={u.muted}>
                      Mute {u.name}
                    </button>
                    <button onClick={() => socketRef.current.emit('kick', { name: u.name })}>Kick {u.name}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}
