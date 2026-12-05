import { Injectable } from '@nestjs/common';

// Keeps track of who is where. It lives in memory, so it starts empty after a restart.
@Injectable()
export class ChatService {
  // socket id -> the user on that connection
  private users = new Map<string, { name: string; room: string }>();
  // room name -> socket ids of the people in it
  private rooms = new Map<string, Set<string>>();
  // user name -> last known room, and online or offline
  private presence = new Map<string, { room: string; online: boolean }>();

  isNameTaken(name: string, socketId: string) {
    for (const [id, user] of this.users) {
      if (user.name === name && id !== socketId) {
        return true;
      }
    }
    return false;
  }

  addUser(socketId: string, name: string, room: string) {
    this.users.set(socketId, { name: name, room: room });

    let members = this.rooms.get(room);
    if (!members) {
      members = new Set<string>();
      this.rooms.set(room, members);
    }
    members.add(socketId);

    this.presence.set(name, { room: room, online: true });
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

    this.presence.set(user.name, { room: user.room, online: false });
    return user;
  }

  getUser(socketId: string) {
    return this.users.get(socketId);
  }

  // The list sent to the browsers: [{ name, room, online }]
  getPresence() {
    const list = [];
    for (const [name, info] of this.presence) {
      list.push({ name: name, room: info.room, online: info.online });
    }
    return list;
  }
}
