
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import {
  ShieldCheck,
  Activity,
  ArrowRight,
  User,
  Phone,
  Radio,
  Crosshair,
} from "lucide-react";
import { ArsLogo } from "./ArsLogo";

export const Login = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();

    const adminName = name.trim();
    const adminPhone = phone.trim();

    if (!adminName || !adminPhone) {
      return;
    }

    // Save Admin Name for Dashboard Header
    localStorage.setItem("adminName", adminName);

    // Save Admin Phone
    localStorage.setItem("adminPhone", adminPhone);

    // Navigate to Dashboard
    navigate("/dashboard");
  };

  return (
    <main className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#060B18] px-4 py-4 font-sans text-white">

      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(20,60,140,0.20),transparent_65%)]" />

      {/* Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(96,165,250,0.2) 1px,transparent 1px),linear-gradient(90deg,rgba(96,165,250,0.2) 1px,transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Radar circles */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[850px] w-[850px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-500/[0.08]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[690px] w-[690px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-500/[0.09]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-500/[0.07] border-dashed" />

      {/* Decorative radar points */}
      <div className="pointer-events-none absolute left-[70%] top-[25%] h-3 w-3 rounded-full bg-cyan-400/50 shadow-[0_0_20px_#22d3ee]" />

      <div className="pointer-events-none absolute left-[25%] top-[65%] h-2 w-2 rounded-full bg-blue-400/40 shadow-[0_0_15px_#3b82f6]" />

      {/* Main centered layout */}
      <section className="relative z-10 my-auto w-full max-w-[440px]">

        {/* Main card */}
        <div className="overflow-hidden rounded-[27px] border border-slate-700/70 bg-[#0B1222]/95 shadow-[0_25px_100px_rgba(0,0,0,0.65)]">

          {/* Header */}
          <header className="border-b border-slate-700/50 px-7 pb-5 pt-6 text-center">

            {/* Centered Logo */}
            <div className="relative mx-auto mb-4 flex h-[82px] w-[82px] items-center justify-center rounded-[23px] border border-blue-400/25 bg-gradient-to-br from-blue-500/20 to-[#101B32] shadow-[0_0_45px_rgba(37,99,235,0.24)]">
              <ArsLogo className="h-[68px] w-[68px] rounded-2xl object-contain" />
            </div>

            {/* Authentication label */}
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400 shadow-[0_0_10px_#3b82f6]" />

              <span className="text-[10px] font-bold tracking-[0.16em] text-blue-400">
                COMMAND AUTHENTICATION
              </span>
            </div>

            {/* Title */}
            <h1 className="text-[30px] font-black tracking-tight text-white">
              ARS <span className="text-blue-400">COMMAND</span>
            </h1>

            <p className="mt-1 text-[10px] font-bold tracking-[0.20em] text-slate-500">
              EMERGENCY OPERATIONS CENTER
            </p>

            {/* Network status */}
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-[#10192A] px-4 py-2">
              <span className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_12px_#3b82f6]" />

              <span className="text-[10px] font-bold tracking-wider text-slate-300">
                ARS NETWORK READY
              </span>
            </div>

          </header>

          {/* Form section */}
          <form
            onSubmit={handleLogin}
            className="space-y-5 px-7 py-6"
          >

            {/* Admin Name */}
            <div>
              <label
                htmlFor="admin-name"
                className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-wider text-slate-400"
              >
                <User size={14} className="text-blue-400" />
                ADMIN NAME
              </label>

              <div className="relative">
                <User
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="admin-name"
                  type="text"
                  required
                  autoComplete="username"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter admin name"
                  className="h-[49px] w-full rounded-2xl border border-slate-700/80 bg-[#050B19] pl-12 pr-4 text-[14px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>
            </div>

            {/* Phone Number */}
            <div>
              <label
                htmlFor="admin-phone"
                className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-wider text-slate-400"
              >
                <Phone size={14} className="text-blue-400" />
                REGISTERED PHONE NUMBER
              </label>

              <div className="relative">
                <Phone
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="admin-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                  className="h-[49px] w-full rounded-2xl border border-slate-700/80 bg-[#050B19] pl-12 pr-4 text-[14px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>
            </div>

            {/* Access Button */}
            <button
              type="submit"
              className="group flex h-[52px] w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-[14px] font-extrabold tracking-wide text-white shadow-[0_8px_30px_rgba(37,99,235,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(37,99,235,0.42)] focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-[#0B1222]"
            >
              ACCESS COMMAND CENTER

              <ArrowRight
                size={19}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>

          </form>

          {/* Footer */}
          <footer className="flex items-center justify-between border-t border-slate-700/50 bg-[#080E1C] px-6 py-4">

            <div className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-slate-500" />

              <span className="text-[10px] text-slate-400">
                ARS Response Network
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Activity size={14} className="text-slate-500" />

              <span className="text-[10px] text-slate-400">
                v2.4.1
              </span>
            </div>

          </footer>

        </div>

        {/* Bottom platform label */}
        <div className="mx-auto mt-5 flex w-fit items-center gap-3 rounded-full border border-slate-700/50 bg-[#10192A]/80 px-5 py-2.5">

          <Radio size={12} className="text-blue-400" />

          <span className="text-[10px] font-bold tracking-[0.16em] text-slate-500">
            EMERGENCY RESPONSE PLATFORM
          </span>

          <Crosshair size={12} className="text-blue-400" />

        </div>

      </section>
    </main>
  );
};
