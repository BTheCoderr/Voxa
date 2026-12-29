/** Lessons on the phone count for this account unless they belong to someone else who used it. */
export function mergeLessons(args: {
  local: string[];
  remote: string[];
  owner: string | null;
  userId: string;
}): { all: string[]; toUpload: string[] } {
  const mine = args.owner === null || args.owner === args.userId ? args.local : [];
  return {
    all: [...new Set([...args.remote, ...mine])],
    toUpload: mine.filter((id) => !args.remote.includes(id)),
  };
}
