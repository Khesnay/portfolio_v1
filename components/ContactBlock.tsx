"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { SiteContent } from "@/content";
import { mountCalInline } from "@/lib/cal";
import { TURNSTILE_SITE_KEY } from "@/lib/site-env";
import { getTurnstileToken } from "@/lib/turnstile";
import { LIMITS, validateFields } from "@/lib/validation";
import { Split } from "./Split";

type Mode = "form" | "cal";
type Status = { kind: "idle" | "sending" | "sent" | "error"; text: string };

export function ContactBlock({ id, copy }: { id: string; copy: SiteContent["contact"] }) {
  const [mode, setMode] = useState<Mode>("form");
  const [calWanted, setCalWanted] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });
  const panel = useRef<HTMLDivElement>(null);
  const formView = useRef<HTMLFormElement>(null);
  const calView = useRef<HTMLDivElement>(null);
  const calEl = useRef<HTMLDivElement>(null);
  const tsEl = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");
  const f = copy.form;

  // The panel takes the height of its taller view plus its own padding (the prototype's fit()).
  // When that changes (the calendar loads, a status line appears) the height eases instead of jumping.
  useEffect(() => {
    const p = panel.current, views = [formView.current, calView.current].filter((v): v is HTMLFormElement | HTMLDivElement => v !== null);
    if (!p || views.length === 0) return;
    const fit = () => {
      const cs = getComputedStyle(p);
      const pad = cs.boxSizing === "border-box" ? parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) : 0;
      p.style.height = `${Math.ceil(Math.max(...views.map((v) => v.getBoundingClientRect().height)) + pad)}px`;
    };
    p.style.transition = "none";
    fit();
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => { p.style.transition = ""; }));
    const ro = new ResizeObserver(fit);
    views.forEach((v) => ro.observe(v));
    addEventListener("resize", fit);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("resize", fit); };
  }, []);

  // Cal.com loads only once "Book a call" is chosen.
  useEffect(() => {
    if (!calWanted || !calEl.current) return;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#d9f27f";
    mountCalInline(calEl.current, copy.calLink, accent);
  }, [calWanted, copy.calLink]);

  const choose = (m: Mode) => {
    setMode(m);
    if (m === "cal") setCalWanted(true);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status.kind === "sending") return;
    const form = e.currentTarget, data = new FormData(form);
    const fields = {
      firstName: String(data.get("first") ?? ""),
      lastName: String(data.get("last") ?? ""),
      email: String(data.get("email") ?? ""),
      company: String(data.get("company") ?? ""),
      message: String(data.get("msg") ?? ""),
      consent: data.get("consent") === "on",
    };
    const checked = validateFields(fields);
    if (!checked.ok) { setStatus({ kind: "error", text: f.invalid }); return; }
    setStatus({ kind: "sending", text: f.sending });
    try {
      if (!tsEl.current) throw new Error("turnstile container missing");
      const turnstileToken = await getTurnstileToken(tsEl.current, TURNSTILE_SITE_KEY);
      const res = await fetch("/api/message", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...checked.value, turnstileToken }),
      });
      if (res.status === 422) { setStatus({ kind: "error", text: f.invalid }); return; }
      if (!res.ok) throw new Error(`message endpoint returned ${res.status}`);
      form.reset();
      setStatus({ kind: "sent", text: f.sent });
    } catch (err) {
      console.error(err);
      setStatus({ kind: "error", text: f.failed });
    }
  };

  const off = (m: Mode) => mode !== m;

  return (
    <div className="contact glass rv" id={id}>
      <div className="l">
        <Split as="h2" text={copy.heading} />
        <p>{copy.body}</p>
        <div className="ctas" role="group" aria-label={copy.modesLabel}>
          <button className="btn" type="button" aria-pressed={mode === "form"} onClick={() => choose("form")}>{copy.messageMode}</button>
          <button className="btn" type="button" aria-pressed={mode === "cal"} onClick={() => choose("cal")}>{copy.callMode}</button>
        </div>
        <p className="note">{copy.note}</p>
      </div>
      <div className="r panel" ref={panel} data-panel="">
        <form ref={formView} className={`form${off("form") ? " off" : " swap"}`} noValidate inert={off("form")} aria-hidden={off("form")} onSubmit={submit}>
          <div className="f">
            <label htmlFor={`${uid}fn`}>{f.firstName.label}</label>
            <input id={`${uid}fn`} name="first" autoComplete="given-name" placeholder={f.firstName.placeholder} maxLength={LIMITS.firstName} required />
          </div>
          <div className="f">
            <label htmlFor={`${uid}ln`}>{f.lastName.label}</label>
            <input id={`${uid}ln`} name="last" autoComplete="family-name" placeholder={f.lastName.placeholder} maxLength={LIMITS.lastName} required />
          </div>
          <div className="f">
            <label htmlFor={`${uid}em`}>{f.email.label}</label>
            <input id={`${uid}em`} name="email" type="email" autoComplete="email" placeholder={f.email.placeholder} maxLength={LIMITS.email} aria-describedby={`${uid}emh`} required />
            <small id={`${uid}emh`}>{f.email.hint}</small>
          </div>
          <div className="f">
            <label htmlFor={`${uid}co`}>{f.company.label}</label>
            <input id={`${uid}co`} name="company" autoComplete="organization" placeholder={f.company.placeholder} maxLength={LIMITS.company} />
          </div>
          <div className="f full">
            <label htmlFor={`${uid}ms`}>{f.message.label}</label>
            <textarea id={`${uid}ms`} name="msg" placeholder={f.message.placeholder} maxLength={LIMITS.message} required></textarea>
          </div>
          <div className="end">
            <label className="consent">
              <input type="checkbox" name="consent" required />
              <span>{f.consent}</span>
            </label>
            <button className="btn primary" type="submit" disabled={status.kind === "sending"}>{f.submit}</button>
          </div>
          <div className="ts" ref={tsEl}></div>
          <p className={`status${status.kind === "error" ? " err" : ""}`} role="status" data-state={status.kind}>{status.text}</p>
        </form>
        <div ref={calView} className={`cal-view${off("cal") ? " off" : " swap"}`} inert={off("cal")} aria-hidden={off("cal")}>
          {/* Cal.com fills this element itself, so React renders nothing inside it. */}
          <div className="cal-embed" ref={calEl}></div>
        </div>
      </div>
    </div>
  );
}
