import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { PostForm } from "@/components/admin/PostForm";
import { savePost } from "../actions";

export const metadata = { title: "Write a post" };

export default function NewPostPage() {
  return (
    <>
      <PageHeader title="Write a post">
        <Link href="/admin/blog" className="hover:underline">← All posts</Link>
      </PageHeader>
      <PostForm action={savePost.bind(null, null)} />
    </>
  );
}
