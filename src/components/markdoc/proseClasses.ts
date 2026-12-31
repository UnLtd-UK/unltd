// Shared by the Markdown (Content.astro) and EmDash Portable Text
// (PortableContent.astro) renderers. Kept as one literal string so Tailwind's
// content scanner still picks up every utility.
export const proseClasses = `prose
  prose-quoteless
    lg:prose-lg
    prose-img:rounded-md
    prose-img:shadow-xs
    prose-img:w-full
    prose-figcaption:text-body
    prose-figcaption:text-sm
    prose-ul:list-disc
    prose-ul:marker:text-foreground
    prose-ol:marker:text-foreground
    prose-a:font-bold
    prose-a:underline-offset-4
    prose-a:decoration-highlight
    prose-a:decoration-2
    prose-a:hover:decoration-4
    [&_a[href^='#']]:scroll-mt-20
    prose-p:text-body
    prose-li:text-body
    prose-h1:text-foreground
    prose-h2:text-foreground
    prose-h3:text-foreground
    prose-h4:text-foreground
    prose-blockquote:border-l-highlight
    prose-blockquote:px-6
    prose-blockquote:not-italic
    prose-blockquote:font-semibold
    prose-blockquote:text-xl
    prose-blockquote:relative
    prose-blockquote:leading-8
    [&>figure>blockquote]:border-l-highlight
    [&>figure>blockquote]:px-6
    [&>figure>blockquote]:not-italic
    [&>figure>blockquote]:font-semibold
    [&>figure>blockquote]:text-xl
    [&>figure>blockquote]:relative
    [&>figure>blockquote]:leading-8
    [&_details]:border
    [&_details]:border-border
    [&_details]:rounded-lg
    [&_details]:p-4
    [&_details]:mb-4
    [&_details_summary]:cursor-pointer
    [&_details_summary]:font-semibold
    [&_details_summary]:text-foreground
    [&_details_summary]:select-none
    [&_details_summary]:flex
    [&_details_summary]:items-center
    [&_details_summary]:gap-2
    [&_details_summary]:transition-colors
    [&_details_summary:hover]:text-muted-foreground
    [&_details_summary::after]:content-['+']
    [&_details_summary::after]:ml-auto
    [&_details_summary::after]:text-xl
    [&_details_summary::after]:font-normal
    [&_details_summary::after]:text-muted-foreground
    [&_details[open]_summary::after]:content-['-']
    [&_details>*:not(summary)]:mt-4`;

// The same classes in the colour of a programme: they read the --a-<shade> variables
// that its page sets from the "Colour" field. Written out in full so Tailwind finds them.
export const accentProseClasses = `prose
  prose-quoteless
    lg:prose-lg
    prose-img:rounded-md
    prose-img:shadow-xs
    prose-img:w-full
    prose-figcaption:text-(--a-800) dark:prose-figcaption:text-(--a-200)
    prose-figcaption:text-sm
    prose-ul:list-disc
    prose-ul:marker:text-(--a-950) dark:prose-ul:marker:text-(--a-100)
    prose-ol:marker:text-(--a-950) dark:prose-ol:marker:text-(--a-100)
    prose-a:font-bold
    prose-a:underline-offset-4
    prose-a:decoration-(--a-600) dark:prose-a:decoration-(--a-400)
    prose-a:decoration-2
    prose-a:hover:decoration-4
    [&_a[href^='#']]:scroll-mt-20
    prose-p:text-(--a-800) dark:prose-p:text-(--a-200)
    prose-li:text-(--a-800) dark:prose-li:text-(--a-200)
    prose-a:text-(--a-950) dark:prose-a:text-(--a-100)
    prose-strong:text-(--a-950) dark:prose-strong:text-(--a-100)
    prose-h1:text-(--a-950) dark:prose-h1:text-(--a-100)
    prose-h2:text-(--a-950) dark:prose-h2:text-(--a-100)
    prose-h3:text-(--a-950) dark:prose-h3:text-(--a-100)
    prose-h4:text-(--a-950) dark:prose-h4:text-(--a-100)
    prose-blockquote:border-l-(--a-600) dark:prose-blockquote:border-l-(--a-400)
    prose-blockquote:px-6
    prose-blockquote:not-italic
    prose-blockquote:font-semibold
    prose-blockquote:text-xl
    prose-blockquote:relative
    prose-blockquote:leading-8
    [&>figure>blockquote]:border-l-(--a-600) dark:[&>figure>blockquote]:border-l-(--a-400)
    [&>figure>blockquote]:px-6
    [&>figure>blockquote]:not-italic
    [&>figure>blockquote]:font-semibold
    [&>figure>blockquote]:text-xl
    [&>figure>blockquote]:relative
    [&>figure>blockquote]:leading-8
    [&_details]:border
    [&_details]:border-(--a-700)/30
    [&_details]:rounded-lg
    [&_details]:p-4
    [&_details]:mb-4
    [&_details_summary]:cursor-pointer
    [&_details_summary]:font-semibold
    [&_details_summary]:text-(--a-950) dark:[&_details_summary]:text-(--a-100)
    [&_details_summary]:select-none
    [&_details_summary]:flex
    [&_details_summary]:items-center
    [&_details_summary]:gap-2
    [&_details_summary]:transition-colors
    [&_details_summary:hover]:text-(--a-700) dark:[&_details_summary:hover]:text-(--a-300)
    [&_details_summary::after]:content-['+']
    [&_details_summary::after]:ml-auto
    [&_details_summary::after]:text-xl
    [&_details_summary::after]:font-normal
    [&_details_summary::after]:text-(--a-700) dark:[&_details_summary::after]:text-(--a-400)
    [&_details[open]_summary::after]:content-['-']
    [&_details>*:not(summary)]:mt-4`;
