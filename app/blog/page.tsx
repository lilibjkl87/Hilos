import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { blogPosts } from "@/data/blog";
import { formatDate } from "@/lib/format";

export default function BlogPage() {
  return (
    <>
      <PageHeader
        title="Blog"
        subtitle="Guías, tendencias y consejos para tu taller textil"
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Blog" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogPosts.map((post) => (
            <article
              key={post.id}
              className="rounded-xl border overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow group"
            >
              <div className="relative aspect-video">
                <Image
                  src={post.image}
                  alt={post.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="p-5">
                <span className="text-xs font-semibold text-brand-magenta">
                  {post.category}
                </span>
                <h2 className="mt-2 font-bold text-gray-900 line-clamp-2 group-hover:text-brand-magenta">
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>
                <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                  {post.excerpt}
                </p>
                <p className="mt-4 text-xs text-gray-400">
                  {formatDate(post.date)} · {post.readTime} · {post.author}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
