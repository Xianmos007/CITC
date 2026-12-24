import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { blogPosts, featuredPost } from '../data/blog.js';

const allPosts = [featuredPost, ...blogPosts];
const DEFAULT_OG_IMAGE = 'https://thechurchinthecity.org/og-default.jpg?v=2';
const SITE_URL = 'https://thechurchinthecity.org';
const markdownBodies = import.meta.glob('../content/blog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function getBody(post) {
  return getMarkdownBody(post) || post.body || post.dek;
}

function getMarkdownBody(post) {
  return markdownBodies[`../content/blog/${post.id}.md`]
    || markdownBodies[`../content/blog/${post.slug}.md`]
    || '';
}

function MarkdownBody({ body }) {
  return (
    <div className="blog-post-body">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
    </div>
  );
}

function getDescription(post) {
  return post.excerpt
    || post.dek
    || (post.body || '').replace(/[#*_`>[\]()]/g, '').slice(0, 160).trim()
    || post.title;
}

function getCoverImage(post) {
  const cover = post.cover || post.cover_image_url || post.cover_url;
  if (!cover) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(cover)) return cover;
  if (cover.startsWith('/')) return `${SITE_URL}${cover}`;
  return DEFAULT_OG_IMAGE;
}

function getCoverSrc(post) {
  const cover = post.cover || post.cover_image_url || post.cover_url;
  return cover && !/^https?:\/\//i.test(cover) ? cover : cover || '';
}

// 'MAY 28, 2026' -> 'May 28, 2026'
const dateInWords = (d = '') => d.replace(/^\S+/, (m) => m[0] + m.slice(1).toLowerCase());

function getSlug(post) {
  return post.slug || post.id;
}

export function BlogPost() {
  const { slug } = useParams();
  const post = allPosts.find((p) => p.id === slug || p.slug === slug);

  if (!post) {
    return (
      <div className="page">
        <Helmet>
          <title>Post not found · Church in the City</title>
          <meta name="description" content="That post may have moved, or it may not be published yet." />
          <meta property="og:title" content="Post not found · Church in the City" />
          <meta property="og:description" content="That post may have moved, or it may not be published yet." />
          <meta property="og:url" content={`https://thechurchinthecity.org/blog/${slug || ''}`} />
          <meta property="og:image" content={DEFAULT_OG_IMAGE} />
          <meta property="og:type" content="website" />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content="Post not found · Church in the City" />
          <meta name="twitter:description" content="That post may have moved, or it may not be published yet." />
          <meta name="twitter:image" content={DEFAULT_OG_IMAGE} />
        </Helmet>
        <section className="page-hero">
          <div className="wrap">
            <h1>Post not found</h1>
            <p className="sub">That post may have moved, or it may not be published yet.</p>
            <p><Link to="/blog">All posts</Link></p>
          </div>
        </section>
      </div>
    );
  }

  const description = getDescription(post);
  const coverImage = getCoverImage(post);
  const coverSrc = getCoverSrc(post);
  const postSlug = getSlug(post);

  return (
    <div className="page">
      <Helmet>
        <title>{`${post.title} · Church in the City`}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={post.title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={`https://thechurchinthecity.org/blog/${postSlug}`} />
        <meta property="og:image" content={coverImage} />
        <meta property="og:type" content="article" />
        {post.published_at && <meta property="article:published_time" content={post.published_at} />}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={post.title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={coverImage} />
      </Helmet>
      <article className="blog-post">
        <div className="wrap post-wrap">
          <p><Link to="/blog">All posts</Link></p>
          {coverSrc && (
            <div className="blog-post-cover" style={{ aspectRatio: '16/9', overflow: 'hidden', marginBottom: 32 }}>
              <img src={coverSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          )}
          <h1>{post.title}</h1>
          <p className="blog-post-dek">{post.dek}</p>
          <p className="way-when">{post.author}, {post.church}. {dateInWords(post.date)}.</p>
          <MarkdownBody body={getBody(post)} />
        </div>
      </article>
    </div>
  );
}
