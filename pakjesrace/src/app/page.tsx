import Link from "next/link";

export const dynamic = "force-static";

export default function HomePage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_top,#2d1458,#0d0720_70%)] px-6 py-12 text-white">
      <section className="w-full max-w-3xl">
        <p className="text-center text-sm uppercase tracking-[0.2em] text-violet-300">Amsterdam · Sinterklaas · Chaos</p>
        <h1 className="mt-2 text-center text-[clamp(2.4rem,6vw,4.5rem)] font-black leading-none text-amber-300">Pakjesavond Pandemonium</h1>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Link href="/race/tv" className="group rounded-3xl bg-gradient-to-br from-fuchsia-600 to-red-600 p-6 shadow-2xl ring-4 ring-amber-300/60 transition hover:scale-[1.02]">
            <div className="text-5xl">📺📱📱</div>
            <h2 className="mt-3 text-3xl font-black">2–4 player Pakjesrace</h2>
            <p className="mt-2 text-white/90">Open this on the TV. Up to four friends scan the QR code and race through Amsterdam on a split screen, using their phones as controllers.</p>
            <p className="mt-3 font-bold text-amber-200">Start on the TV →</p>
          </Link>
          <a href="/game/index.html" className="rounded-3xl bg-white/10 p-6 shadow-2xl ring-2 ring-white/20 transition hover:scale-[1.02]">
            <div className="text-5xl">🚲</div>
            <h2 className="mt-3 text-3xl font-black">Solo campaign &amp; arena</h2>
            <p className="mt-2 text-white/80">The original brawler: story mode, keyboard controls, plus the polling-based Pakjesjacht arena for 2–6 players.</p>
            <p className="mt-3 font-bold text-amber-200">Play →</p>
          </a>
        </div>

        <form action="/race/join" method="get" className="mt-8 flex items-center justify-center gap-3">
          <label htmlFor="code" className="text-lg">On a phone? Room code</label>
          <input id="code" name="code" maxLength={8} autoComplete="off" autoCapitalize="characters" placeholder="ABCD" className="w-32 rounded-xl bg-white/10 px-4 py-3 text-center font-mono text-2xl uppercase tracking-widest outline-none ring-2 ring-white/20 focus:ring-amber-300" />
          <button className="rounded-xl bg-amber-400 px-5 py-3 text-xl font-black text-black">Join</button>
        </form>
        <p className="mt-6 text-center text-sm text-white/60">Setup, hosting and phone-connection notes: docs/RACE.md</p>
      </section>
    </main>
  );
}
