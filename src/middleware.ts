import { defineMiddleware } from "astro:middleware";

// Addresses on the site are lower case, so a link typed or shared with a capital in it goes to the
// lower-case address (a 301, so search engines and bookmarks update to it). EmDash's own redirects
// run before this and match the exact address first, so a redirect written with a capital still works.
// Left alone: files (anything with an extension, such as an image or a PDF, whose names can have
// capitals), EmDash's own routes and everything else that starts with an underscore.
const FILE_EXTENSION = /\.\w{1,10}$/;
// An %XX escape keeps its capitals, as they are part of the encoding and not of a word
const LETTERS_OR_ESCAPES = /%[0-9a-fA-F]{2}|[A-Z]/g;
const lower = (path: string) => path.replace(LETTERS_OR_ESCAPES, (part) => (part.startsWith("%") ? part : part.toLowerCase()));

export const onRequest = defineMiddleware((context, next) => {
  const { pathname, search } = context.url;
  const isPage = context.request.method === "GET" || context.request.method === "HEAD";
  if (isPage && !pathname.startsWith("/_") && !FILE_EXTENSION.test(pathname)) {
    const wanted = lower(pathname);
    // The query string is kept exactly as it came: it can hold a case-sensitive value, such as an email
    if (wanted !== pathname) return context.redirect(wanted + search, 301);
  }
  return next();
});
