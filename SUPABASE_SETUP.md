# Supabase setup

1. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and
   anon/public key.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.
3. Create an admin user in Supabase Auth with email/password. Disable public
   sign-ups in the Supabase Auth settings.
4. Grant that user the `admin` role in `app_metadata`. For example, in the SQL
   Editor, replace the email and run:

   ```sql
   update auth.users
   set raw_app_meta_data =
     coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where email = 'admin@example.com';
   ```

5. Sign in at `/admin`, edit the sections, then choose **Save & publish**.
   The public portfolio reads the published JSON record from
   `public.portfolio_content`. Until the first record is saved, the existing
   sample portfolio remains visible.

`supabase/schema.sql` also creates:

- `public.contact_messages` — messages from the public contact form. Anyone can
  send one; only admins can read, mark read, or delete them (admin **Messages**
  tab).
- The public `portfolio` storage bucket — admins upload the avatar, project
  screenshots, and CV from the admin form with **Upload file**.

Re-run the full `supabase/schema.sql` after pulling these changes (it is safe
on an existing project).

If sign-in fails with a network error, check that
`NEXT_PUBLIC_SUPABASE_URL` points to a real project URL and restart the dev
server.

The admin UI checks the role for usability, and the table's row-level security
policies enforce it for writes. Only use Supabase's anon/publishable key in
`NEXT_PUBLIC_SUPABASE_ANON_KEY`; never put a service-role key in the browser.

## Configure socials and contact details

In the admin **Profile** section, add as many social links as needed. Each
public social link needs both a platform name and an absolute `http://` or
`https://` URL. Add extra entries under **Contact Methods** with a label, type
(`email`, `phone`, `address`, `website`, or `other`), and value. Blank or
incomplete entries are hidden from the public portfolio.

Skill and service icons are selected automatically from their names. Work and
education entries alternate sides in the timeline; use the start/end month
selectors to set their dates. Icon and timeline-position fields are not
configured manually.

## Import a résumé or LinkedIn export

In the admin dashboard, choose **Import résumé / LinkedIn**. Supported formats
are PDF, DOCX, TXT, Markdown, a LinkedIn ZIP export, individual LinkedIn CSV
files, and portfolio JSON. Parsing happens in the browser; the file is not
uploaded or saved. The importer fills an editable draft, which only reaches
Supabase after you review it and choose **Save & publish**. Résumé parsing uses
simple heuristics, so check the extracted fields before publishing.

## Import public GitHub repositories

The admin can load up to 100 recently updated public repositories by GitHub
username or profile URL. No GitHub token or extra environment variable is
required. Choose repositories and add them to Featured or Additional projects;
the imported entries remain drafts until saved. Private repositories are not
included.

## AI chat

The AI chat is off by default. In `/admin` → **AI chat**, turn it on and choose
one provider: OpenAI, Claude (Anthropic), or Gemini (Google). Then click
**Save & publish**.

Add the matching key to `.env.local` on the server and restart the app:

- OpenAI: `OPENAI_API_KEY`
- Claude: `ANTHROPIC_API_KEY`
- Gemini: `GEMINI_API_KEY`

Keys stay on the server and are never saved in the portfolio content. The chat
folder and chat window appear on the public page only when chat is on and the
selected provider key exists. Use **Test selected key** in admin to check that
the provider accepts the key. Without a key, the portfolio still loads and the
chat stays hidden.
