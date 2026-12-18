"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { SiteContent } from "@/content";
import { TURNSTILE_SITE_KEY } from "@/lib/site-env";
import { getTurnstileToken } from "@/lib/turnstile";
import { LIMITS, validateFields } from "@/lib/validation";
import { Split } from "./Split";

type Status = { kind: "idle" | "sending" | "sent" | "error"; text: string };

/**
 * The prototype's contactBlock() and formHTML(). mountContact() in lib/proto.ts sizes the panel and
 * switches views, so the view classes stay constant here; this component only sends the form.
 * booking is the prototype's BOOKING switch: off for v1, so there are no mode buttons, no call note and no Cal.com.
 */
export function ContactBlock({ id, copy, booking }: { id: string; copy: SiteContent["contact"]; booking: boolean }) {
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });
  const block = useRef<HTMLDivElement>(null);
  const calEl = useRef<HTMLDivElement>(null);
  const tsEl = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");
  const f = copy.form;

  // Cal.com loads only when booking is on, and then only once "Book a call" is chosen.
  useEffect(() => {
    const el = block.current;
    if (!booking || !el) return;
    let loaded = false;
    const onMode = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== "cal" || loaded || !calEl.current) return;
      loaded = true;
      const target = calEl.current;
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#d9f27f";
      import("@/lib/cal").then((m) => m.mountCalInline(target, copy.calLink, accent)).catch((err) => console.error(err));
    };
    el.addEventListener("contact-mode", onMode);
    return () => el.removeEventListener("contact-mode", onMode);
  }, [booking, copy.calLink]);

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

  return (
    <div className="contact glass rv" id={id} ref={block}>
      <div className="l">
        <Split as="h2" text={copy.heading} />
        <p>{copy.body}</p>
        {booking ? (
          <>
            <div className="ctas" role="group" aria-label={copy.modesLabel}>
              <button className="btn" type="button" data-mode="form" aria-pressed="true">{copy.messageMode}</button>
              <button className="btn" type="button" data-mode="cal" aria-pressed="false">{copy.callMode}</button>
            </div>
            <p className="note">{copy.note}</p>
          </>
        ) : null}
      </div>{" "}
      <div className="r" data-panel="">
        <form className="form swap" noValidate onSubmit={submit}>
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
          {/* Turnstile's invisible widget mounts here; out of the grid, so it takes no row */}
          <div className="ts" ref={tsEl}></div>
          <p className="status" role="status" data-state={status.kind} style={status.kind === "error" ? { color: "#f8c08a" } : undefined}>{status.text}</p>
        </form>
        {booking ? (
          <div className="cal-view swap">
            {/* Cal.com fills this element itself, so React renders nothing inside it. */}
            <div className="cal-embed" ref={calEl}></div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
