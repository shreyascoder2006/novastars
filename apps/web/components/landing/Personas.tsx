"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ArrowRight, X } from "@phosphor-icons/react";
import { DEMO_PIN, PERSONAS } from "@/lib/personas";
import { ROLE_LABEL, useSession, type Role } from "@/lib/session";

/** Everyone starts at the digital twin of the whole factory; the role decides what they may do there. */
export const START = "/floor";

const LOOK: Record<Role, { img: string; line: string }> = {
  owner: { img: "/landing/night.jpg", line: "I decide where the money goes." },
  supervisor: { img: "/landing/inside.jpg", line: "I run the floor every day." },
  mistri: { img: "/landing/machine.jpg", line: "I fix the machines." },
};

function Cards() {
  const router = useRouter();
  const signIn = useSession((s) => s.signIn);
  const [busy, setBusy] = useState<Role | null>(null);
  useEffect(() => router.prefetch(START), [router]);
  const enter = async (role: Role) => {
    setBusy(role);
    if (!useSession.getState().loaded) await useSession.getState().refresh();
    const { demo } = useSession.getState();
    const err = demo ? await signIn(role, DEMO_PIN[role], `${ROLE_LABEL[role].en} (demo)`).catch(() => "offline") : "pin";
    // a real plant has private PINs, so it asks for one first
    router.push(err ? `/signin?role=${role}&next=${encodeURIComponent(START)}` : START);
  };
  return (
    <div className="grid gap-4 md:grid-cols-3 md:gap-5">
      {PERSONAS.map((p) => (
        <button key={p.role} type="button" disabled={!!busy} onClick={() => void enter(p.role)} aria-label={`Enter as ${p.title}`} className="group relative flex h-[210px] flex-col justify-end overflow-hidden rounded-[26px] p-6 text-left outline-offset-4 md:h-[420px] md:p-7">
          <Image src={LOOK[p.role].img} alt="" fill sizes="(min-width: 768px) 33vw, 92vw" className="object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.07]" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
          <span className="relative flex items-end justify-between gap-4">
            <span>
              <span className="block text-[15px] text-white">{p.hi}</span>
              <span className="block font-headline text-[34px] font-semibold leading-tight tracking-[-0.03em] text-white md:text-[42px]">{p.title}</span>
              <span className="mt-1 block text-[16px] text-white">{busy === p.role ? "Opening your digital twin" : LOOK[p.role].line}</span>
            </span>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-ink transition-transform duration-500 group-hover:translate-x-1"><ArrowRight size={20} weight="bold" /></span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function PersonaSection() {
  return (
    <section id="enter" className="relative scroll-mt-20 px-5 py-24 md:px-12 md:py-32" aria-labelledby="enter-h">
      <div className="mx-auto max-w-[1400px]">
        <h2 id="enter-h" className="reveal font-headline text-[clamp(2.4rem,5vw,4.8rem)] font-semibold leading-none tracking-[-0.04em] text-fg">Who are you today?</h2>
        <p className="reveal mb-10 mt-4 text-[18px] text-fg-dim">Pick a role and step inside the factory.</p>
        <Cards />
      </div>
    </section>
  );
}

/** The same choice as a dialog, for the Enter buttons. */
export function EnterButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (open) ref.current?.showModal();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>{children}</button>
      {open ? (
        <dialog ref={ref} data-lenis-prevent aria-label="Choose who you are" onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && ref.current?.close()} className={clsx("persona-dialog m-auto max-h-[94dvh] w-[min(1180px,94vw)] overflow-y-auto rounded-[34px] bg-[#0d1211] p-5 text-fg md:p-10")}>
          <div className="mb-6 flex items-center justify-between gap-4 md:mb-8">
            <h2 className="font-headline text-[clamp(1.8rem,3.4vw,3rem)] font-semibold tracking-[-0.035em]">Who are you today?</h2>
            <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X size={20} /></button>
          </div>
          <Cards />
        </dialog>
      ) : null}
    </>
  );
}
