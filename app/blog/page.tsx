import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { blogPosts } from "@/data/blog";
import { formatDate } from "@/lib/format";
import { fetchSiteContent } from "@/lib/site-content-server";

export default async function BlogPage() {
  const content = await fetchSiteContent("blog");

  return (
    <>
      <PageHeader
        title={content.title}
        subtitle={content.subtitle}
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Blog" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-8 max-w-3xl">
          <h2 className="text-2xl font-bold text-brand-navy">{content.heading}</h2>
          <p className="mt-2 text-gray-600">{content.body}</p>
        </div>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {blogPosts.map((post) => (
            <article
              key={post.id}
              className="group overflow-hidden rounded-xl border bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-video">
                <Image
                  src={post.image}
                  alt={post.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <span className="text-xs font-semibold text-brand-magenta">
                  {post.category}
                </span>
                <h2 className="mt-2 line-clamp-2 font-bold text-gray-900 group-hover:text-brand-magenta">
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>
                <p className="mt-2 line-clamp-2 text-sm text-gray-600">
                  {post.excerpt}
                </p>
                <p className="mt-4 text-xs text-gray-400">
                  {formatDate(post.date)} - {post.readTime} - {post.author}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
