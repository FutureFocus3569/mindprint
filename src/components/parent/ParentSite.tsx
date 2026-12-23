import Link from "next/link";
import { SITE } from "@/lib/site";
import { Brand } from "@/components/community/Brand";
import { GUIDELINES, HEALTH_NOTE, MEMBERS_ONLY_STARTERS, STARTER_SPACES, spaceTint } from "@/lib/community/config";

const button = "inline-flex min-h-12 items-center justify-center rounded-md px-6 font-semibold no-underline";

/** The public site's frame while it's a parenting community. */
export function ParentShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overlap-app flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/" className="text-xl font-bold text-ink no-underline"><Brand size={30} /></Link>
        <nav aria-label="Main" className="flex items-center gap-3 text-[15px]">
          <Link href="/signin" className="px-2 text-ink no-underline hover:underline">Sign in</Link>
          <Link href="/signin" className={`${button} min-h-11 bg-accent-fill px-4 text-accent-ink`}>Join free</Link>
        </nav>
      </header>
      <div id="main" className="flex-1">{children}</div>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1120px] flex-wrap justify-between gap-4 px-5 py-8 text-sm text-ink-faint sm:px-8">
          <span>For parents and carers aged 18 and over. Peer support, not medical advice.</span>
          <span className="flex gap-5">
            <Link href="/privacy">Privacy</Link>
            <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">Find a helpline</a>
          </span>
        </div>
      </footer>
    </div>
  );
}

/** The home page: what it is, the communities, and why it's safe. */
export function ParentLanding() {
  return (
    <main className="mx-auto flex max-w-[1120px] flex-col gap-16 px-5 pb-20 pt-6 sm:px-8 sm:pt-12">
      <section className="flex max-w-[720px] flex-col gap-5">
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">Parenting is easier with people who get it.</h1>
        <p className="text-lg leading-relaxed text-ink-quiet sm:text-xl">{SITE.description}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/signin" className={`${button} bg-accent-fill text-accent-ink`}>Join free</Link>
          <a href="#communities" className={`${button} border border-line-strong text-ink`}>See the communities</a>
        </div>
        <p className="text-sm text-ink-faint">Sign up with your email or mobile. Other parents only ever see the username you choose.</p>
      </section>

      <section id="communities" aria-labelledby="communities-heading" className="flex scroll-mt-6 flex-col gap-5">
        <h2 id="communities-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">Communities</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STARTER_SPACES.map((s) => {
            const tint = spaceTint(s.slug);
            return (
              <li key={s.slug} className="relative flex flex-col gap-1.5 rounded-lg border border-line p-4 hover:border-line-strong" style={{ background: tint.bg }}>
                {MEMBERS_ONLY_STARTERS.includes(s.slug) ? (
                  <span className="font-bold" style={{ color: tint.ink }}>{s.name}</span>
                ) : (
                  <Link href={`/s/${s.slug}`} className="font-bold no-underline after:absolute after:inset-0 hover:underline" style={{ color: tint.ink }}>{s.name}</Link>
                )}
                <span className="text-sm text-ink-quiet">{s.about}</span>
                {MEMBERS_ONLY_STARTERS.includes(s.slug) && <span className="text-xs text-ink-faint">Members only</span>}
              </li>
            );
          })}
        </ul>
        <p className="text-ink-quiet">Can’t see yours? Members can start their own community and choose who helps run it. <Link href="/s">Read the open communities</Link></p>
      </section>

      <section aria-labelledby="how-heading" className="flex flex-col gap-5">
        <h2 id="how-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">How it works</h2>
        <ol className="grid gap-6 sm:grid-cols-3">
          <li className="flex flex-col gap-1.5 border-t-2 border-ink pt-3">
            <span className="font-bold">Stay anonymous</span>
            <span className="text-ink-quiet">Pick a username. Your name, email and number are never shown to anyone.</span>
          </li>
          <li className="flex flex-col gap-1.5 border-t-2 border-ink pt-3">
            <span className="font-bold">Ask, share, vote</span>
            <span className="text-ink-quiet">Post a question, reply, or tap Same when it’s happening to you too. The most helpful posts rise to the top.</span>
          </li>
          <li className="flex flex-col gap-1.5 border-t-2 border-ink pt-3">
            <span className="font-bold">Kept kind and safe</span>
            <span className="text-ink-quiet">Clear rules, a report button on everything, and moderators who act on it. Kids’ names and photos aren’t allowed.</span>
          </li>
        </ol>
      </section>

      <section aria-labelledby="rules-heading" className="flex flex-col gap-4 rounded-lg border border-line bg-white p-5 sm:p-7">
        <h2 id="rules-heading" className="text-xl font-bold">The rules, in short</h2>
        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {GUIDELINES.map((g) => (
            <li key={g.t}><span className="font-semibold">{g.t}</span> <span className="text-ink-quiet">{g.d}</span></li>
          ))}
        </ul>
        <p className="text-sm text-ink-quiet"><span className="font-semibold text-ink">{HEALTH_NOTE.short}</span> {HEALTH_NOTE.urgent}</p>
      </section>

      <section className="flex flex-col items-start gap-4">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Come and say hi.</h2>
        <Link href="/signin" className={`${button} bg-accent-fill text-accent-ink`}>Join free</Link>
      </section>
    </main>
  );
}

const PRIVACY = [
  ["Only your username is shown", "Other members see the username you pick. Never your real name, email address or phone number."],
  ["Who can read your posts", "Posts and replies in public spaces can be read by anyone, including search engines like Google, without an account. Members-only spaces, posts with a content note, profiles, chats and who reacted are only ever seen by signed-in members. Every space, and the box you write in, tells you which it is."],
  ["Kids stay private", "Our rules don’t allow children’s full names, photos, schools or locations, and moderators remove them."],
  ["No selling, no advertising", "We will never sell your information or use it for advertising."],
  ["Delete any time", "You can delete your account from Settings. Your posts and replies go with it."],
];

/** Plain-language privacy for the parenting community. */
export function ParentPrivacy() {
  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-6 px-5 pb-20 pt-6 sm:px-8">
      <h1 className="text-4xl font-bold tracking-tight">Your privacy</h1>
      <p className="text-ink-quiet">The plain-language version. A full privacy policy will be published before we open to everyone.</p>
      <dl className="flex flex-col gap-5">
        {PRIVACY.map(([t, d]) => (
          <div key={t} className="flex flex-col gap-1">
            <dt className="font-bold">{t}</dt>
            <dd className="text-ink-quiet">{d}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
