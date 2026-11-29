import type { Kind } from "./kinds";

export type Author = { id: string; username: string | null; displayName: string | null; avatarUrl: string | null };

export type Comment = {
  id: string;
  itemId: string;
  parentId: string | null;
  authorId: string;
  author: Author | null;
  kind: Kind;
  body: string;
  depth: number;
  score: number;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
};

export type Node = Comment & { children: Node[]; replies: number };

export const SORTS = ["top", "new", "old"] as const;
export type Sort = (typeof SORTS)[number];

export const SORT_LABELS: Record<Sort, string> = { top: "Top", new: "New", old: "Old" };

export function compare(sort: Sort) {
  return (a: Comment, b: Comment): number => {
    if (sort === "new") return b.createdAt.localeCompare(a.createdAt);
    if (sort === "old") return a.createdAt.localeCompare(b.createdAt);
    return b.score - a.score || a.createdAt.localeCompare(b.createdAt);
  };
}

export function buildTree(comments: Comment[], sort: Sort): Node[] {
  const nodes = new Map<string, Node>();
  for (const comment of comments) nodes.set(comment.id, { ...comment, children: [], replies: 0 });
  const roots: Node[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  const order = compare(sort);
  const finish = (list: Node[]): number => {
    list.sort(order);
    let total = 0;
    for (const node of list) {
      node.replies = finish(node.children);
      total += 1 + node.replies;
    }
    return total;
  };
  finish(roots);
  return roots;
}

export function findNode(roots: Node[], id: string): Node | null {
  for (const node of roots) {
    if (node.id === id) return node;
    const inner = findNode(node.children, id);
    if (inner) return inner;
  }
  return null;
}

export function countByKind(comments: Comment[]): Record<Kind, number> {
  const counts = { comment: 0, question: 0, critique: 0, insight: 0, replication: 0, resource: 0 };
  for (const comment of comments) if (!comment.deletedAt) counts[comment.kind] += 1;
  return counts;
}

export function nextVote(current: number, pressed: 1 | -1): -1 | 0 | 1 {
  return current === pressed ? 0 : pressed;
}
