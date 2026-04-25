import { Link } from "react-router-dom";
import { Shield } from "lucide-react";

export function LandingFooter() {

  return (
    <footer className="relative border-t border-border bg-surface">
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-16 mb-20">
          <div>
            <Link to="/" className="flex items-center gap-3 mb-6" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              <div className="w-9 h-9 bg-accent/20 rounded-xl flex items-center justify-center border border-accent/30">
                <Shield className="w-5 h-5 text-accent" />
              </div>
              <span className="font-head font-bold text-xl tracking-tighter">
                <span className="text-text">Shield</span>
                <span className="text-accent italic">Sentinel</span>
              </span>
            </Link>
            <p className="text-sm text-dim leading-relaxed max-w-xs font-medium">
              Autonomous security intelligence for elite development teams. 
              Find, fix, and fortify your infrastructure at scale.
            </p>
          </div>

          <div>
            <h4 className="text-[10px] text-muted uppercase tracking-[0.2em] font-black mb-6">Experience</h4>
            <ul className="space-y-4">
              {[
                { to: "/#features", label: "Features" },
                { to: "/#attacks", label: "Attack Vectors" },
                { to: "/pricing", label: "Pricing" },
                { to: "/faq", label: "Common Questions" },
              ].map(({ to, label }) => (
                <li key={to}>
                  {to.startsWith("/#") ? (
                    <button 
                      onClick={() => {
                        const id = to.split("#")[1];
                        const el = document.getElementById(id);
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                        else window.location.href = to;
                      }}
                      className="text-sm font-bold text-dim hover:text-accent transition-colors duration-200"
                    >
                      {label}
                    </button>
                  ) : (
                    <Link 
                      to={to}
                      className="text-sm font-bold text-dim hover:text-accent transition-colors duration-200"
                    >
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[10px] text-muted uppercase tracking-[0.2em] font-black mb-6">Platform</h4>
            <ul className="space-y-4">
              {[
                { to: "/login", label: "Sign In" },
                { to: "/signup", label: "Create Account" },
                { to: "/dashboard", label: "Go to App" },
              ].map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-sm font-bold text-dim hover:text-accent transition-colors duration-200">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[10px] text-muted uppercase tracking-[0.2em] font-black mb-6">Security</h4>
            <ul className="space-y-4">
              {["Privacy Policy", "Terms of Service", "Compliance", "Responsible Disclosure"].map((label) => (
                <li key={label}>
                  <span className="text-sm font-bold text-dim hover:text-accent transition-colors duration-200 cursor-pointer">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-10 border-t border-border flex flex-col md:flex-row items-center justify-between gap-8">
          <p className="text-sm font-bold text-dim">
            © {new Date().getFullYear()} ShieldSentinel. <span className="text-muted/40 font-medium ml-2">Built for the future of offensive security.</span>
          </p>
          <div className="flex items-center gap-10">
            {["Twitter", "GitHub", "Discord", "LinkedIn"].map((social) => (
              <span key={social} className="text-sm font-bold text-dim hover:text-accent transition-all duration-300 cursor-pointer">
                {social}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
