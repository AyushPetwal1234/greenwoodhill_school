"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { nav, school, staffLogin, studentLogin } from "@/content/school";
import { withConcept } from "@/lib/concept";
import SignInMenu from "@/components/shared/signin/SignInMenu";
import { brand } from "@/content/media";
import { useLenis } from "@/components/shared/SmoothScroll";
import { Btn } from "./Magnetic";
import { IClose, IMenu, IUser } from "./icons";

/** Section links; the Alumni item carries the concept so the alumni area links back here. */
const links = withConcept(nav, "b");

export default function Nav() {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const last = useRef(0);
  const lenis = useLenis();

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const down = y > last.current;
      last.current = y;
      setHidden(down && y > 240);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, lenis]);

  return (
    <>
      <header className="b-nav" data-hidden={hidden && !open}>
        <div className="b-wrap">
          <div className="b-nav-bar">
            <a href="#top" aria-label={`${school.fullName}, home`} className="flex shrink-0 items-center">
              <Image
                src={brand.lockup.src}
                width={brand.lockup.width}
                height={brand.lockup.height}
                alt={school.fullName}
                className="h-[40px] w-auto sm:h-[46px]"
                sizes="200px"
                preload
              />
            </a>
            <nav aria-label="Main" className="b-nav-links hidden items-center gap-1 lg:flex">
              {links.map((n) => (
                  <a key={n.href} href={n.href}>
                    {n.label}
                  </a>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <SignInMenu dir="b" className="b-login">
                <IUser size={17} />
                <span className="hidden 2xl:inline">Sign in</span>
              </SignInMenu>
              <span className="hidden xl:inline-block">
                <Btn form="visit" size="sm" magnetic={false}>
                  Book a visit
                </Btn>
              </span>
              <span className="hidden sm:inline-block">
                <Btn form="admission" size="sm" variant="orange" magnetic={false}>
                  Apply {school.admissionsOpen}
                </Btn>
              </span>
              <button
                type="button"
                className="b-round lg:hidden"
                style={{ width: 52, height: 52 }}
                aria-expanded={open}
                aria-controls="b-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                onClick={() => setOpen((o) => !o)}
              >
                {open ? <IClose size={22} /> : <IMenu size={22} />}
              </button>
            </div>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div
            id="b-menu"
            className="b-menu lg:hidden"
            initial={{ clipPath: "circle(0% at calc(100% - 48px) 48px)" }}
            animate={{ clipPath: "circle(150% at calc(100% - 48px) 48px)" }}
            exit={{ clipPath: "circle(0% at calc(100% - 48px) 48px)" }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          >
            <nav aria-label="Mobile" className="flex flex-col">
              {links.map((n, i) => (
                <motion.a
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="b-display border-b-2 border-white/25 py-3 text-[clamp(40px,11vw,72px)]"
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 + i * 0.05, type: "spring", stiffness: 260, damping: 22 }}
                >
                  {n.label}
                </motion.a>
              ))}
            </nav>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Btn href="/b/student" magnetic={false}>
                <IUser size={18} />
                {studentLogin.label}
              </Btn>
              <Btn href="/b/teacher" magnetic={false}>
                {staffLogin.label}
              </Btn>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Btn form="admission" variant="orange" magnetic={false}>
                Apply {school.admissionsOpen}
              </Btn>
              <Btn form="visit" variant="sun" magnetic={false}>
                Book a visit
              </Btn>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
