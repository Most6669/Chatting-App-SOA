import { Injectable } from '@nestjs/common';

// Keeps track of who is where. It lives in memory, so it starts empty after a restart.
@Injectable()
export class ChatService {
  // socket id -> the user on that connection
  private users = new Map<string, { name: string; room: string; sessionId: string; isAdmin: boolean }>();
  // room name -> socket ids of the people in it
  private rooms = new Map<string, Set<string>>();
  // user name -> last known room, online or offline, admin or not
  private presence = new Map<string, { room: string; online: boolean; isAdmin: boolean }>();
  // names that are not allowed to send messages
  private muted = new Set<string>();
  // when each message of the last minute was sent
  private messageTimes: number[] = [];
  // user name -> how many messages since the server started
  private messageCounts = new Map<string, number>();
  // room name -> names that were kicked and may not come back
  private kicked = new Map<string, Set<string>>();

  // user name -> the times of their messages in the last second
  private sendTimes = new Map<string, number[]>();

  // Rate limit: at most 2 messages per second for each user name
  allowMessage(name: string, now = Date.now()) {
    const recent = (this.sendTimes.get(name) || []).filter((time) => now - time < 1000);
    const allowed = recent.length < 2;
    if (allowed) {
      recent.push(now);
    }
    this.sendTimes.set(name, recent);
    return allowed;
  }

  mute(name: string) {
    this.muted.add(name);
  }

  isMuted(name: string) {
    return this.muted.has(name);
  }

  ban(room: string, name: string) {
    let names = this.kicked.get(room);
    if (!names) {
      names = new Set<string>();
      this.kicked.set(room, names);
    }
    names.add(name);
  }

  isBanned(room: string, name: string) {
    return this.kicked.get(room)?.has(name) === true;
  }

  // Called after a message is saved, to feed the statistics
  recordMessage(name: string, now = Date.now()) {
    this.messageTimes = this.messageTimes.filter((time) => now - time < 60000);
    this.messageTimes.push(now);
    this.messageCounts.set(name, (this.messageCounts.get(name) || 0) + 1);
  }

  // [{ name, count }] for every room that has someone in it
  getRooms() {
    const list = [];
    for (const [name, members] of this.rooms) {
      list.push({ name: name, count: members.size });
    }
    return list;
  }

  getStats(now = Date.now()) {
    let largestRoom = null;
    for (const room of this.getRooms()) {
      if (!largestRoom || room.count > largestRoom.count) {
        largestRoom = room;
      }
    }

    let mostActiveUser = null;
    for (const [name, count] of this.messageCounts) {
      if (!mostActiveUser || count > mostActiveUser.count) {
        mostActiveUser = { name: name, count: count };
      }
    }

    return {
      messagesPerMinute: this.messageTimes.filter((time) => now - time < 60000).length,
      largestRoom: largestRoom,
      mostActiveUser: mostActiveUser,
      connectedUsers: this.users.size,
    };
  }

  // The connection currently using this name, if there is one
  findSocketId(name: string) {
    for (const [id, user] of this.users) {
      if (user.name === name) {
        return id;
      }
    }
  }

  addUser(socketId: string, name: string, room: string, sessionId: string, isAdmin = false) {
    this.users.set(socketId, { name: name, room: room, sessionId: sessionId, isAdmin: isAdmin });

    let members = this.rooms.get(room);
    if (!members) {
      members = new Set<string>();
      this.rooms.set(room, members);
    }
    members.add(socketId);

    this.presence.set(name, { room: room, online: true, isAdmin: isAdmin });
  }

  removeUser(socketId: string) {
    const user = this.users.get(socketId);
    if (!user) {
      return;
    }
    this.users.delete(socketId);

    const members = this.rooms.get(user.room)!;
    members.delete(socketId);
    if (members.size === 0) {
      this.rooms.delete(user.room);
    }

    this.presence.set(user.name, { room: user.room, online: false, isAdmin: user.isAdmin });
    return user;
  }

  getUser(socketId: string) {
    return this.users.get(socketId);
  }

  // The list sent to the browsers: [{ name, room, online, isAdmin, muted }]
  getPresence() {
    const list = [];
    for (const [name, info] of this.presence) {
      list.push({ name: name, ...info, muted: this.muted.has(name) });
    }
    return list;
  }
}
