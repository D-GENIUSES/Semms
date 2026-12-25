import Link from "next/link";
import type { ReactNode } from "react";
import { formatDateTime, formatRelative } from "@semms/core";
import { Avatar } from "@/components/ui/avatar";

type Post = { body: string; at: string; name: string; level: string; author_id: string; avatar_path: string | null };

/** One post with its writer. Buttons for the reader go in `menu`, buttons for the person checking go below. */
export function FeedPost({ post, extra, menu, children }: { post: Post; extra?: ReactNode; menu?: ReactNode; children?: ReactNode }) {
  return <article className="feed-post">
    <header>
      <Link href={`/people/${post.author_id}`}>
        <Avatar name={post.name} path={post.avatar_path} size={40} publicProfile />
        <span><strong>{post.name}</strong><small>{post.level}{extra ? <>, {extra}</> : null}</small></span>
      </Link>
      <time dateTime={post.at} title={formatDateTime(post.at)}>{formatRelative(post.at)}</time>
      {menu}
    </header>
    <p>{post.body}</p>
    {children}
  </article>;
}
