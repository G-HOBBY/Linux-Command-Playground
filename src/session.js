import { VFS } from './vfs.js';
import { Shell } from './shell.js';
import { coreCommands } from './commands/index.js';
import { buildCommands } from './spec.js';

export function flattenCatalog(categories) {
  return categories.flatMap((c) =>
    c.commands.map(([name, usage, desc, options, examples]) => ({ name, usage, desc, options, examples, category: c.name })),
  );
}

export function createSession(profile, term, now = () => new Date()) {
  const vfs = new VFS(now);
  const home = profile.home ?? '/root';
  const user = profile.user ?? 'root';
  const state = {
    user,
    hostname: profile.hostname,
    tz: profile.tz,
    cwd: home,
    oldpwd: null,
    status: 0,
    history: [],
    users: structuredClone(profile.users),
    groups: Object.keys(profile.groups),
    gids: profile.groups,
    env: { HOME: home, SHELL: '/bin/bash', LANG: 'en_US.UTF-8', PATH: '/usr/bin:/bin', ...profile.env },
  };
  profile.build(vfs, state);
  profile.initState?.(state, vfs);
  const commands = buildCommands(profile, coreCommands);
  const known = [...new Set([...flattenCatalog(profile.catalog ?? []).map((c) => c.name), ...Object.keys(commands)])];
  const shell = new Shell({ vfs, state, profile, commands, term, known });
  return shell;
}
