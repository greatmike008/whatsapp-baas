import {
  default as makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import fs from 'fs';
import Business from '../models/Business.js';
import { handleMessage } from './messageHandler.js';

const activeSessions = new Map();

export async function startSession(business) {
  const sessionId = business.sessionId;
  const sessionPath = `./sessions/${sessionId}`;

  const { state, saveCreds } = await useMultiFileAuthState(sessionPath);

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true
  });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'close') {
      const reason = new Boom(lastDisconnect?.error)?.output?.statusCode;

      if (reason === DisconnectReason.loggedOut) {
        activeSessions.delete(sessionId);
        if (fs.existsSync(sessionPath)) {
          fs.rmSync(sessionPath, { recursive: true, force: true });
        }
        console.log(`Session ${sessionId} logged out. Session files deleted.`);
      } else {
        console.log(`Session ${sessionId} disconnected. Reconnecting... Reason: ${reason}`);
        startSession(business);
      }
    } else if (connection === 'open') {
      console.log(`Session ${sessionId} connected.`);
    }
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async (m) => {
    if (m.type !== 'notify') return;

    for (const message of m.messages) {
      const fromMe = message.key.fromMe;
      if (!fromMe) {
        handleMessage(business, message, sock);
      }
    }
  });

  activeSessions.set(sessionId, sock);

  return sock;
}

export async function startAllSessions() {
  try {
    const businesses = await Business.find({ active: true });

    if (businesses.length === 0) {
      console.log('No active sessions to start');
      return;
    }

    console.log(`Starting ${businesses.length} session(s)...`);

    for (const business of businesses) {
      try {
        await startSession(business);
        console.log(`Session started for business: ${business.name}`);
      } catch (err) {
        console.error(`Failed to start session for ${business.name}:`, err.message);
      }
    }
  } catch (err) {
    console.error('Error starting all sessions:', err);
  }
}

export function getSession(sessionId) {
  return activeSessions.get(sessionId);
}
