import { useRef, useEffect } from "react";
import { Code2, Sparkles, FileSearch, CheckCircle, Bug } from "lucide-react";
import { gsap } from "gsap";

export function ShowcaseIDE() {
  const showcaseSectionRef = useRef<HTMLDivElement>(null);
  const showcaseCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (showcaseSectionRef.current && showcaseCardRef.current) {
        gsap.fromTo(showcaseCardRef.current,
          { scale: 0.85, opacity: 0, y: 80 },
          {
            scale: 1, opacity: 1, y: 0,
            ease: "power3.out",
            scrollTrigger: {
              trigger: showcaseSectionRef.current,
              start: "top 90%",
              end: "top 20%",
              scrub: 0.3,
            }
          }
        );
      }
    });
    return () => ctx.revert();
  }, []);

  return (
    <section id="showcase" ref={showcaseSectionRef} className="relative py-60 overflow-hidden bg-bg">
      <div className="max-w-7xl mx-auto px-8">
        <div ref={showcaseCardRef} className="relative bg-card border border-border rounded-[4rem] p-16 md:p-24 overflow-hidden shadow-2xl">
          <div className="absolute inset-0 bg-grid-pattern opacity-[0.03]" />

          <div className="relative z-10 grid lg:grid-cols-12 gap-20 items-center">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full border border-accent/20 bg-accent/5 text-accent text-[11px] font-bold uppercase tracking-wider mb-10">
                Developer First
              </div>
              <h2 className="text-5xl md:text-6xl font-head font-900 text-text leading-[1] mb-10 tracking-tighter">
                Analysis in a<br />
                <span className="text-accent italic">familiar IDE.</span>
              </h2>
              <p className="text-muted text-xl font-medium leading-relaxed mb-12">
                Upload GitHub repos and dive deep into your codebase with a VS Code-inspired IDE.
                View findings, resolve issues with AI, and map data flows instantly.
              </p>
              <div className="grid grid-cols-2 gap-8">
                {[
                  { icon: Code2, label: "Live Highlighting" },
                  { icon: Sparkles, label: "AI Auto-Remedy" },
                  { icon: FileSearch, label: "Data-Flow View" },
                  { icon: CheckCircle, label: "SARIF Support" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center border border-accent/20">
                      <item.icon className="w-5 h-5 text-accent" />
                    </div>
                    <span className="text-base font-bold text-dim tracking-tight">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 perspective-[2500px]">
              <div className="bg-[#0f172a] border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl transform rotate-y-[-12deg] rotate-x-[6deg] hover:rotate-0 transition-transform duration-1000">
                <div className="bg-slate-800/50 flex items-center gap-3 px-6 py-4 border-b border-white/5">
                  <div className="flex gap-2">
                    <div className="w-3.5 h-3.5 rounded-full bg-red-500/80" />
                    <div className="w-3.5 h-3.5 rounded-full bg-amber-500/80" />
                    <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="ml-6 text-[12px] font-mono text-slate-400 tracking-wider">api_gateway.py</span>
                </div>
                <div className="p-10 font-mono text-[13px] leading-8 text-slate-300">
                  <div className="opacity-40">112 | &nbsp;<span className="text-purple-400">async def</span> <span className="text-blue-400">handle_request</span>(req):</div>
                  <div className="bg-red-500/10 border-l-[6px] border-red-500 pl-6 py-2 my-2 rounded-r-xl">
                    <div className="text-slate-200">113 | &nbsp;&nbsp;&nbsp;token = req.headers.get(<span className="text-amber-300">"X-Auth-Token"</span>)</div>
                    <div className="text-slate-200">114 | &nbsp;&nbsp;&nbsp;user = db.users.find_one({"{'token': token}"})</div>
                  </div>
                  <div className="mt-10 flex items-start gap-6 p-6 bg-accent/5 border border-accent/30 rounded-2xl">
                    <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center shrink-0">
                      <Bug className="w-6 h-6 text-red-500" />
                    </div>
                    <div>
                      <p className="text-red-400 font-bold text-base mb-2 uppercase tracking-tight">Broken Authentication</p>
                      <p className="text-slate-400 text-sm mb-6 leading-relaxed">Token comparison is vulnerable to timing attacks.</p>
                      <button className="px-6 py-2 bg-accent rounded-xl text-xs font-bold text-white shadow-lg shadow-accent/20">Apply Patch</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
