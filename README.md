# VarahaCraft website for GitHub and Vercel

This package contains the 33-page website, server-rendered pages, interactive planet, exhibition planner, original portfolio assets, website editor and a storage adapter for a private Vercel Blob store. It is a separate deployment from the review website. The starting content is included. Later changes made in one deployment do not automatically appear in the other.

## Updating an existing VarahaCraft admin deployment

Keep the existing private Blob store, admin key and domain settings. Replace the application files with the extracted contents in a branch, keeping package.json at the repository root if the Vercel root is the repository root. Use a separate test store for previews. After testing, deploy the production branch. Do not add the ZIP, environment files, admin backups or node_modules to the repo. Skip first-time setup if the existing owner login works.

The standard The Expo Maker item is removed on first load of older content. Other projects and previous stored revisions are retained. Refresh an open editor before making more changes. An update in the ChatGPT review editor will not update the Vercel deployment.

## First installation only

1. Record the current production deployment for rollback. Export the original website and admin data first. Create a new branch in the GitHub repository that feeds www.varahacraft.in. Keep the current production branch intact until the preview passes.
2. Put the contents of this package at the Vercel project’s configured root in the new branch. Replace the old application there. Avoid mixing old routes, old public/index.html, old rewrites or old admin files with this app. Keep existing DNS records and domain settings in place.
3. Select Next.js as the framework, Node.js 22.13 or newer and npm as the package manager. Use npm run build. Remove any old output-directory override such as dist. The repository includes vercel.json and package-lock.json.
4. Connect a new private Vercel Blob store. Set BLOB_READ_WRITE_TOKEN on the server for the environment being tested. Use the token from that store. Do not expose it in browser code. Use separate stores for testing and production so preview edits stay isolated.
5. Generate an owner key locally using the command below. Save its output in your password manager. Add it as the server environment variable VARAHACRAFT_ADMIN_KEY. Use a separate key per environment. Keep it out of GitHub and chat.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

6. Set VARAHACRAFT_ADMIN_ORIGIN to the exact HTTPS origin with no trailing slash. Use a stable alias in preview and https://www.varahacraft.in in production. Deploy to preview. Open /admin/setup/, enter the private owner key and choose a login ID and password. Sign out, then sign in at /admin/ using the ID and password. Check the draft editor, media uploads and enquiries against the test store.
7. When the preview is approved, deploy the branch to the existing production Vercel project with its production variables. Keep the current domain association. Confirm the domain, contact links and admin sign-in after launch. Keep the previous deployment available for rollback.

## Supabase storage migration (preview only)

The migration branch can use Supabase instead of Vercel Blob. It stores structured private records (CMS revisions, owner credentials/sessions, enquiry metadata, rate limits and analytics) in `vc_records`, and binary media/attachments in the private `varahacraft-media` bucket. The database RPC provides create-only and revision-checked writes; do not replace it with unrestricted client writes.

1. In the Supabase SQL Editor, run the complete file `supabase/schema.sql`.
2. In Vercel **Preview** environment variables only, set:
   - `STORAGE_PROVIDER=supabase`
   - `SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co`
   - `SUPABASE_SECRET_KEY` = a newly generated Supabase Secret key (server-only; never use a publishable key).
   - `SUPABASE_STORAGE_BUCKET=varahacraft-media`
   - Keep `VARAHACRAFT_ADMIN_KEY` and `VARAHACRAFT_ADMIN_ORIGIN` configured for the preview hostname.
3. Redeploy the preview branch. Test owner login/setup, draft save and publish, media upload/replace/delete, enquiry form with attachments, inbox downloads, analytics and temporary media shares.
4. Import the existing private Blob records and media before treating Supabase as the primary store. Do not switch production or delete the Blob store until a verified export/import and a complete preview test have passed.

The bucket must remain private. The current app upload limit is 50 MB to match the bucket setting. The Supabase Secret key is a server-side credential and must never be pasted into chat, committed to Git, or prefixed with `NEXT_PUBLIC_` / `VITE_`. The application does not fall back to Blob when `STORAGE_PROVIDER=supabase` is selected. If the new database is empty, the public site uses the built-in initial content; it does not automatically copy the previous CMS state.

## Owner guide

Open /admin/ to edit. Use the first login or forgot password link to set or reset your ID (4 to 80 characters) and password (15 to 128 characters). This requires the private owner key from the hosting settings. The key is used only for setup and recovery. Store it separately in a password manager. The ID and password from the review domain are independent of this deployment. Protect your hosting account and disable old deployments.

Resetting credentials revokes previous sessions. Sessions expire after 30 minutes. Save your draft regularly. There are separate limits for login and recovery of 10 requests per 15-minute window per network address. If the owner key is lost, generate a replacement, update the private environment variable, redeploy and reset the login. Do not share the key or put it in source control.

Photo and video display limits apply to new media blocks. Responsive WebP variants for built-in photos are in public/assets and engine/photo-sizes.mjs. Uploaded photos keep their original file sizes.

- Pages & SEO lets you choose a page, edit headlines and links, change the search preview, and add new pages and media sections. Save a draft after creating a page so it appears in the selector. Use stable lowercase URL names with hyphens.
- Home & menu controls the order and visibility of the home page sections and the navigation. Shared text affects the header or footer across pages.
- Projects and Services contain the underlying records. Edit them here to update listings, detail pages and enquiry options at the same time. The first four projects appear on the home page.
- Exhibitions manages the three gallery views, city pages and common questions. The current stall images are 3D design concepts. Update the caption when replacing them with completed projects.
- Site settings manages contact details, social links, the logo, showreel, primary domain and Google verification.
- Motion & style controls the rotating planet, its texture, particles, brightness, motion speed, colours, hover effects and alternative background image or video.
- Media accepts JPG, PNG, WebP, GIF, AVIF, MP4 and WebM up to 100 MB per file through the authenticated direct-upload workflow. The media library supports selecting and uploading multiple files in one batch; each file is optimized before upload where the browser can safely do so. Images may be resized to a maximum 2560-pixel long edge and converted to WebP when the result is smaller. MP4 video may be re-encoded to WebM when browser capture support is available and the result is smaller; unsupported formats remain unchanged. Direct HTTPS links can also be used. Uploaded media can be viewed by anyone with its website URL. Only upload assets approved for publication. The legacy server-proxied upload route has a smaller request limit and is not the 100 MB upload path.
- Preview shows the selected page of your draft. Save draft stores edits separately. Publish applies the complete draft to this deployment. History can restore one of the last 80 saved versions or the starting content as a draft. Check the restored draft and publish when ready.
- History also exports or imports JSON settings and content. Keep copies of all uploaded media. The JSON contains paths, not video or image bytes. To move edits between deployments, import the JSON and re-upload and reselect any new media before publishing.

Test the preview using both environment variables and a private Blob store. Send an example enquiry, download the attachments as the owner and check that a signed-out browser is denied. Analytics and enquiries are saved in the private store.

## Google Search and Gemini

1. After the domain is live, check that the canonical domain in Site settings matches the public HTTPS address. The default is https://www.varahacraft.in.
2. In the corresponding Google Search Console property, verify ownership if necessary. For HTML meta verification, use only the content value in the editor. Preserve any existing DNS verification.
3. Submit https://www.varahacraft.in/sitemap.xml and inspect the home page, /exhibitions/, /exhibitions/delhi-ncr/, /exhibitions/mumbai/, /exhibitions/hyderabad/ and /exhibitions/bengaluru/. Check the public HTML and structured data before requesting indexing.
4. Review the image descriptions, contact details, city coverage and each service regularly. Mumbai and Bombay share one page. The schema lists service areas without claiming local offices.

The site provides crawlable HTML, internal links, titles, descriptions, canonical URLs, social cards, image sitemap entries and structured data. Google decides whether to index or feature a page. The site uses standard crawler access settings and does not need a Gemini API key. This package does not include an AI chatbot.

## Technical checks

```sh
npm ci
npm test
npm run build
npm run start
```

The tests cover the page model, internal references, admin access, draft isolation, version conflicts, media routing and search settings. Storage tests use a simulated store. Run the preview checks above with a real private Blob store before changing production. The app reads initial public content without credentials. Admin storage requires the configured environment variables. Rebuild after changing environment variables.

References are available in [Google Search guidance](https://developers.google.com/search/docs/appearance/ai-features), [Vercel private storage](https://vercel.com/docs/vercel-blob/private-storage) and [Vercel client uploads](https://vercel.com/docs/vercel-blob/client-upload).


## Dashboard and new enquiries

The Dashboard shows estimated visits, total page views, WhatsApp clicks, new enquiries, traffic sources and popular pages for today, the last week or 30 days in India time. Estimated visits count entrances without a referrer or from another website. A daily consenting browser count is shown separately. Repeat visits and browser settings can affect totals. The dashboard starts collecting data on this deployment when the new version is installed.

The floating WhatsApp link uses the number and greeting under Site settings. Its click counter cannot tell whether a message was sent or who clicked.

Visitors can attach up to eight files, 10 MB per file and 25 MB combined. The contact form accepts images, PDFs, modern Office files, text, CSV, MP4 and MOV. Files upload when the visitor selects Send enquiry. WhatsApp and email follow-ups include the reference. They do not transmit the files. A client may consent to remembering pages for a brief in Visit privacy. A second optional checkbox allows sharing that page list with the enquiry.

Open Enquiries to search by name, reference or contact. Expand Read enquiry to download the client’s files. Contact export includes the loaded submissions. Load older enquiries first to include them. Contacts come from the form and are not independently verified. Handle downloads as external files. File-type checks do not provide malware scanning.

Enquiries and attachments use private storage, separate from the website media gallery and JSON site backup. Preserve them separately if moving between deployments. Submitted enquiries are retained until removed from storage. No external notifications are sent. Check this dashboard for incoming work.

## Search checks and content protection

The dashboard checks saved titles and descriptions for duplicates and gaps. It also identifies missing project, service and gallery image descriptions. A Gemini arrival is counted only when the referring site is gemini.google.com. This does not measure mentions inside AI answers.

Use Site settings to toggle the portfolio watermark and the Google-Extended rule. By default the latter allows the services and exhibitions sections, including city pages and the quotation guide. The rule excludes individual portfolio and media URLs. Google-Extended covers both grounding and potential model training outside Google Search. Turn it off to exclude the entire site from those uses. Google Search has separate controls. See [Google-Extended](https://developers.google.com/crawling/docs/google-extended) and [Search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

Known automated clients are restricted and client uploads are type and size checked. Request limits depend on the host providing a trusted client address. Publicly visible work can still be copied. Watermarks are display overlays. Publish reduced previews and keep editable originals offline. Keep the owner account protected with two-step verification. Keep application dependencies updated.

## Launch on the existing domain

Vercel Preview deployments explicitly request no indexing. Production uses https://www.varahacraft.in unless you override the primary domain in Site settings. Check the production HTML for the expected canonical and index directives. Only the admin and API endpoints and pages you have chosen to exclude should be hidden. Leave the separate review domain out of Search Console.

Before switching, export the current site's reachable URLs from Search Console and its existing sitemap. Keep matching paths. Add permanent redirects in next.config.mjs for moved URLs to the closest equivalent page, then check each old URL on preview. Do not redirect all old pages to the homepage.

Check the Google Search Console indexing and generative AI settings on the verified production property. Submit the production sitemap. Use URL inspection for the homepage, the four city pages and the main exhibition service. Monitor search queries, clicks and impressions by page. Compare those with enquiries in the dashboard. Update city pages with permission-cleared photographs, project dimensions and confirmed venue details as projects are completed. Keep the business name, phone and service areas consistent with the business profile.

## Homepage sections and navigation

Home & menu lets you reorder or hide Highlights, Ribbon, About Us, Exhibitions, Services, Portfolio, Showreel, Process, Promise and Enquiry. Services controls the ribbon labels, order and specialties. Motion & style sets scrolling and speed. The ribbon pauses for keyboard use and starts paused for reduced motion. The showreel uses the poster and movie under Site settings. Select /about-us/ in Pages & SEO for the full About Us page. Select / for the shorter homepage introduction. Both enquiry forms use the same inbox and attachment checks. Email and phone can both be provided, with at least one required. The original portfolio remains at /work/ with 15 projects. The original /#/work bookmark still opens that page.

## Orbit and motion

Open Assistant in the website editor to rename the robot, change its welcome message, switch it off or change its animation. Add questions, comma-separated alternative phrases and answers. The first three custom questions appear as buttons. The guide checks custom answers before the published exhibition FAQs and service details. Publish changes to update public pages. Keep answers and matching phrases suitable for public viewing.

Orbit runs in the visitor’s browser using topic rules and published content. It needs no AI key. It understands common English and Hinglish questions, plus some Hindi terms. It has no access to private enquiries or the calendar. It directs visitors to the team for prices, availability and questions it cannot answer. Start over clears the conversation. Chat text is held in page memory. Choosing Start a brief passes the service and any recognised stall dimensions, city and open sides to the contact form in the URL. A WhatsApp link can prefill a message with these details. The visitor chooses whether to send it.

Under Motion & style, control scroll effects, portfolio tilt, the service ribbon and the 3D scene. The site uses smaller built-in images on small screens and defers the planet renderer until the poster loads. It pauses the 3D scene while chat is open or the planet is off screen. Reduced motion and data saver settings limit automatic motion. Use Pause motion to stop the planet manually.

### Welcoming visitors and finding pages

The Assistant panel controls the first-visit welcome, its heading, chat greeting, robot motion and automatic flights. The welcome appears once per browser tab on a normal page visit, then closes when dismissed, after a short delay or on scroll. Visitors can drag Orbit to a spot, which pauses roaming and remembers the position for that tab. They can use Resume flying in the chat. Automatic flights respect reduced motion settings.

Use Find a page to browse links, or type a direction like “Open our work”, “Take me to website design” or “Mumbai ke stalls dikhao”. Recognised directions open public pages in the same tab. General questions get answers and suggested links. If an enquiry has been edited, Orbit offers a link instead of automatically leaving the form.

## Animation and exhibition model

Each of the 33 built-in public pages has an individual animation. In Pages & SEO choose a page and use Page animation to change its effect. Default restores the original motion for that route. Off disables that page’s additional effect. Scroll reveals, the robot, ribbon, planet and stall have their own controls in Motion & style or Assistant. The phone button in Preview switches the preview width. Follow links on the website itself, since draft navigation is disabled.

Open /#exhibition-stalls for the interactive model. Drag horizontally or use Left and Right. The arrows in the control bar turn the model 45 degrees. Front view resets it to zero. Use Play to start automatic rotation again. Motion & style controls the homepage model, automatic rotation and seconds per full turn. Switching the model off restores the first gallery image.

The pavilion is a 3D concept based on the existing VarahaCraft exhibition visuals. The side and rear artwork illustrates a possible finish. The transparent poster is public/assets/pavilion.png. The geometry and the interactive viewer are in public/pavilion.js. Artwork is packed in public/assets/pavilion-art.webp. The 3D design itself is set in code. Editing a gallery photo does not rebuild the geometry. The viewer loads near the viewport, pauses out of view and uses a software renderer when WebGL is unavailable. Reduced motion or data saving switches off automatic startup. Visitors can still rotate the stall manually.


## Answer engine visibility

In Site settings, the AI search control permits OAI-SearchBot, PerplexityBot and Claude-SearchBot on public production business pages and the sitemap. The portfolio, admin, media and attachment routes stay excluded for these crawlers. Review deployments are excluded from indexing. GPTBot, ClaudeBot and CCBot remain restricted. The Google-Extended control is separate and may also permit model training on the allowed pages.

Edit published contact details under Business information. Check About us, Contact, Services and each exhibition city after a change. Keep the answers current and avoid claiming a physical office at a service location. After launch, check the production robots rules and sitemap, verify the production property in Search Console, inspect these URLs and check Search generative AI eligibility. Review the Arrival sources dashboard for referred visits from ChatGPT, Gemini, Claude, Perplexity and Copilot. Visits without a referrer may show up as Direct. These counts do not track citations or answer rankings.

## Local search and Google Business Profile

The existing VarahaCraft listing is under Advertising agency. Use the Google Maps link in Site settings. Confirm the +91 99111 39009 number and varahacraft.in before managing the profile. Business hours are Monday through Saturday, 10 am to 7 pm IST. Sunday is closed. The website lists Delhi NCR as the base. Avoid publishing a home address or creating separate city offices for exhibition venues. Keep the real business name VarahaCraft.

The Keyword plan tab is for editorial notes. Website visitors and crawlers do not receive these notes. The suggested starter phrases are in the server source and downloaded backups may include private notes, so keep your repository and backups private. Edit the target page under Pages & SEO to change visible content.

After the new website is on the primary domain, set the profile website link to https://www.varahacraft.in/?utm_source=google&utm_medium=organic&utm_campaign=gbp. The website dashboard counts visits that arrive with this campaign under Google Business Profile. Referrals without the tag may appear under Google or Direct. This estimates entries, not Google profile views, calls, rankings or unique people.

### Suggested profile description

VarahaCraft is a creative studio and advertising agency based in Delhi NCR. We design and fabricate exhibition stalls in Delhi NCR, Mumbai, Hyderabad and Bengaluru. Our team plans the layout in 3D, prepares the graphics and signage, and installs the stall at the venue. If your stand is already built, we can handle the branding and installation separately. We also create business websites, UGC video ads, CGI product films, motion graphics, logos, packaging and large-format print.

### Service descriptions for the existing listing

- Exhibition stall design and fabrication. Send your floor plan and open sides for a 3D layout, a fabrication scope and on-site installation planning.
- Exhibition stall branding. We prepare the panel artwork, print wall graphics and install signage for existing or custom stands.
- Website design and development. Business websites, product catalogues, landing pages and enquiry forms with editing controls.
- UGC video ads. Creator-style product demonstrations, scripts and vertical edits for Instagram Reels and Meta campaigns.
- 3D product animation and CGI. Product renders, cutaways, finish variations and advertising films.
- Motion graphics. Animated brand films, explainer videos and silent loops for exhibition screens.
- Branding and graphic design. Logos, identity guidelines, packaging, posters and campaign artwork.
- Printing and installation. Large-format printing, wall graphics, vinyl and shop signage.

### Post draft for a real project photo

How many open sides does your stall have? A 6 × 4 m stand with two open sides has 10 running metres of wall. Close one more side and that becomes 14 metres. The extra wall changes the graphics, lighting and fabrication estimate. Share the organiser’s floor plan, event dates and equipment list for an itemised quote.

Use the Learn more button after launch with https://www.varahacraft.in/exhibitions/stall-cost-guide/?utm_source=google&utm_medium=organic&utm_campaign=gbp&utm_content=cost_guide

### Feedback and measurement

Use actual completed project photos with client permission. Clearly label concept renders. The Google review link is set in Site settings. Clear the field to hide the invitation on the website and in Orbit. Ask customers with genuine experience for honest feedback, without offering incentives or filtering by sentiment.

Suggested message for a completed project

Thank you for working with VarahaCraft. Would you share an honest review of your experience on Google? It helps other teams understand what working with us is like. https://g.page/r/CehwWzURx07-EBM/review

After launch, verify the canonical domain and submit https://www.varahacraft.in/sitemap.xml in Google Search Console. Check the homepage, exhibition page, Delhi NCR, website and UGC pages in URL Inspection. Compare query impressions, clicks and CTR by page over successive 28-day periods. Review profile calls and website clicks separately in Google Business Profile. No ranking data is generated by the site.

Official guidance
https://support.google.com/business/answer/7091
https://support.google.com/business/answer/9157481
https://support.google.com/business/answer/3474122
https://developers.google.com/search/docs/essentials/spam-policies

## Managing Work

Open Projects or Pages & SEO → /work/. Choose Remove next to a project. Remove from website creates a published revision immediately. Remove from draft saves a draft and leaves the public site alone. With an existing draft, review changes and press Publish to make the removal public. Save any unsaved changes before removal. History lets you restore an earlier saved revision as a draft. Media files are retained for other uses.

On Vercel, ensure Production uses its existing private Blob store and the admin origin matches the exact HTTPS domain. Do not create a replacement store when updating a live deployment. Deploy the source from the root of this archive. The hosted review site uses separate storage.

Existing Vercel sites should retain their current private store and owner settings. The first save reads existing site/manifest-v1.json and starts a create-only record under site/commits-v2/ for each new version. Keep both folders and the legacy history. Older builds cannot read new saves. Use the updated admin History to restore content.
