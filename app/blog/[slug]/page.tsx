import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { getBlogPostBySlug } from "@/data/blog";
import { formatDate } from "@/lib/format";

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const paragraphs = post.content.split("\n\n");

  return (
    <>
      <PageHeader
        title={post.title}
        breadcrumb={[
          { label: "Inicio", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: post.title },
        ]}
      />
      <article className="mx-auto max-w-3xl px-4 py-10">
        <div className="relative aspect-video rounded-2xl overflow-hidden mb-8">
          <Image src={post.image} alt={post.title} fill className="object-cover" />
        </div>
        <p className="text-sm text-gray-500">
          {formatDate(post.date)} · {post.readTime} · Por {post.author}
        </p>
        <p className="mt-4 text-lg text-gray-600">{post.excerpt}</p>
        <div className="mt-8 prose prose-gray max-w-none text-gray-700 leading-relaxed space-y-4">
          {paragraphs.map((p, i) => (
            <p key={i} dangerouslySetInnerHTML={{
              __html: p
                .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                .replace(/\n/g, "<br />"),
            }} />
          ))}
        </div>
        <Link
          href="/blog"
          className="mt-10 inline-block text-brand-magenta font-semibold hover:underline"
        >
          ← Volver al blog
        </Link>
      </article>
    </>
  );
}
