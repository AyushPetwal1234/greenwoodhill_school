import Image from "next/image";
import { brand } from "@/content/media";
import PreloaderGuard from "./PreloaderGuard";

/**
 * Zlín-style preloader: vertical stripes in B's colours with a "Week 01 → 49" counter (this week's episode) and the crest,
 * wiping away with a stagger. ≤ 1.4 s, first visit per session only.
 *
 * The whole animation is CSS (an @property counter + keyframes), so it runs before hydration and ends
 * by itself even if JS is slow. A tiny parse-time script (inside an innerHTML container, so React never
 * renders a <script>) skips it on repeat visits by adopting a constructable stylesheet: it never mutates
 * the React-managed DOM, so hydration is untouched. It also tells the hero when to start its intro.
 */
const STRIPES = ["#0E5C3E", "#018349", "#DFE9E2", "#F3E9D8", "#E1EBF0", "#F7F7F2"];

const script = `<script>(function(){var w=window;w.__bPreRan=1;
function ready(){w.__bReady=true;w.dispatchEvent(new Event('b:ready'));}
function skip(){try{var s=new CSSStyleSheet();s.replaceSync('.b-pre{display:none!important}');document.adoptedStyleSheets=document.adoptedStyleSheets.concat(s);}catch(e){}ready();}
try{if(sessionStorage.getItem('ua-b-pre')||matchMedia('(prefers-reduced-motion: reduce)').matches){skip();return;}sessionStorage.setItem('ua-b-pre','1');}catch(e){skip();return;}
setTimeout(ready,950);})();</script>`;

export default function Preloader() {
  return (
    <>
      <div hidden dangerouslySetInnerHTML={{ __html: script }} />
      <PreloaderGuard />
      <div className="b-pre" aria-hidden>
        {STRIPES.map((c, i) => (
          <i key={c} style={{ background: c, animationDelay: `${0.75 + i * 0.03}s` }} />
        ))}
        <div className="b-pre-badge">
          <Image src={brand.crest.src} width={46} height={48} alt="" sizes="46px" />
          <span className="b-pre-k">Week</span>
          <b className="b-pre-n" />
        </div>
      </div>
    </>
  );
}
