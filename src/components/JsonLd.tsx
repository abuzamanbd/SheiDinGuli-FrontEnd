/** Structured data for search engines. `data` is built on the server from our own fields, never from raw user HTML. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // "<" is escaped so no text inside the data can close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
