
import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router";
import {
  User,
  Phone,
  ArrowRight,
  Radio,
  Activity,
  ShieldCheck,
  Crosshair,
} from "lucide-react";
import appIcon from "../../imports/app_icon.png";

export function Login() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (name.trim() && phone.trim()) {
      login(name.trim(), phone.trim());
      navigate("/");
    }
  };

  return (
    <main className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#060B18] px-4 py-4 font-sans text-white">

      {/* Background Glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(20,60,140,0.20),transparent_65%)]" />

      {/* Grid Background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(96,165,250,0.16) 1px,transparent 1px),linear-gradient(90deg,rgba(96,165,250,0.16) 1px,transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Radar Rings */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[850px] w-[850px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-500/[0.08]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-500/[0.09]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[510px] w-[510px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-orange-500/[0.10]" />

      {/* Radar Points */}
      <div className="pointer-events-none absolute left-[32%] top-[16%] h-2.5 w-2.5 rounded-full bg-orange-400/50 shadow-[0_0_15px_#fb923c]" />

      <div className="pointer-events-none absolute left-[70%] top-[72%] h-2.5 w-2.5 rounded-full bg-blue-400/60 shadow-[0_0_15px_#3b82f6]" />

      {/* Main Card */}
      <section className="relative z-10 my-auto w-full max-w-[420px]">

        <div className="overflow-hidden rounded-[25px] border border-slate-700/60 bg-[#0A1121]/95 shadow-[0_25px_100px_rgba(0,0,0,0.65)]">

          {/* Header */}
          <header className="border-b border-slate-700/40 px-7 pb-5 pt-5 text-center">

            {/* Centered Logo */}
            <div className="mx-auto mb-3 flex h-[80px] w-[80px] items-center justify-center rounded-[21px] border border-orange-400/20 bg-[#101A2E] shadow-[0_0_35px_rgba(37,99,235,0.24)]">
              <img
                src={appIcon}
                alt="ARS Rescue Logo"
                className="h-[68px] w-[68px] rounded-2xl object-contain"
              />
            </div>

            {/* Authentication Badge */}
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-3.5 py-1.5">

              <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_#fb923c]" />

              <span className="text-[10px] font-bold tracking-[0.13em] text-orange-400">
                FIELD PERSONNEL AUTHENTICATION
              </span>

            </div>

            {/* Branding */}
            <h1 className="text-[27px] font-black tracking-tight text-white">
              ARS <span className="text-blue-400">FIELD OPS</span>
            </h1>

            <p className="mt-1 text-[10px] font-bold tracking-[0.20em] text-slate-400">
              RESCUE PERSONNEL ACCESS
            </p>

            {/* Network Status */}
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-700/60 bg-[#111A2B] px-4 py-2">

              <span className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_12px_#3b82f6]" />

              <span className="text-[10px] font-bold tracking-wider text-slate-300">
                ARS NETWORK READY
              </span>

            </div>

          </header>

          {/* Login Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-5 px-7 py-6"
          >

            {/* Rescuer Name */}
            <div>

              <label
                htmlFor="rescuer-name"
                className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-400"
              >
                <User size={13} className="text-blue-400" />
                RESCUER NAME
              </label>

              <div className="relative">

                <User
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="rescuer-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="h-[47px] w-full rounded-[13px] border border-slate-700/80 bg-[#050B19] pl-11 pr-4 text-[13px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />

              </div>

            </div>

            {/* Phone Number */}
            <div>

              <label
                htmlFor="rescuer-phone"
                className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-400"
              >
                <Phone size={13} className="text-blue-400" />
                REGISTERED PHONE NUMBER
              </label>

              <div className="relative">

                <Phone
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="rescuer-phone"
                  type="tel"
                  required
                  pattern="[0-9]*"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit phone number"
                  className="h-[47px] w-full rounded-[13px] border border-slate-700/80 bg-[#050B19] pl-11 pr-4 text-[13px] text-white outline-none transition-all placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />

              </div>

            </div>

            {/* Start Duty */}
            <button
              type="submit"
              className="group flex h-[49px] w-full items-center justify-center gap-3 rounded-[13px] bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-[13px] font-extrabold tracking-wide text-white shadow-[0_8px_28px_rgba(37,99,235,0.30)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(37,99,235,0.42)] focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-[#0A1121]"
            >
              START RESCUE DUTY

              <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
              />

            </button>

          </form>

          {/* Footer */}
          <footer className="flex items-center justify-between border-t border-slate-700/40 bg-[#070D1B] px-6 py-4">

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

        {/* Platform Label */}
        <div className="mx-auto mt-5 flex w-fit items-center gap-3 rounded-full border border-slate-700/50 bg-[#10192A]/80 px-5 py-2.5">

          <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_#fb923c]" />

          <span className="text-[10px] font-bold tracking-[0.15em] text-slate-500">
            EMERGENCY RESPONSE PLATFORM
          </span>

          <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_#fb923c]" />

        </div>

      </section>
    </main>
  );
}
