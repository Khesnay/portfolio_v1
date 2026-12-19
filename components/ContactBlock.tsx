"use client";

import { useId, useRef, useState } from "react";
import type { SiteContent } from "@/content";
import { TURNSTILE_SITE_KEY } from "@/lib/site-env";
import { getTurnstileToken } from "@/lib/turnstile";
import { LIMITS, validateFields } from "@/lib/validation";
import { Split } from "./Split";

type Status = { kind: "idle" | "sending" | "sent" | "error"; text: string };

/**
 * The prototype's contactBlock() and formHTML(). mountContact() in lib/proto.ts sizes the panel,
 * so the view classes stay constant here; this component only sends the form.
 */
export function ContactBlock({ id, copy }: { id: string; copy: SiteContent["contact"] }) {
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });
  const tsEl = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const f = copy.form;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status.kind === "sending") return;
    const form = e.currentTarget, data = new FormData(form);
    const checked = validateFields({
      firstName: String(data.get("first") ?? ""),
      lastName: String(data.get("last") ?? ""),
      email: String(data.get("email") ?? ""),
      company: String(data.get("company") ?? ""),
      message: String(data.get("msg") ?? ""),
    });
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
    <div className="contact glass rv" id={id}>
      <div className="l">
        <Split as="h2" text={copy.heading} />
        <p>{copy.body}</p>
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
            <input id={`${uid}em`} name="email" type="email" autoComplete="email" placeholder={f.email.placeholder} maxLength={LIMITS.email} required />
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
            {/* the sentence holds the link to the privacy notice, as the prototype and the translation file write it */}
            <p className="consent" dangerouslySetInnerHTML={{ __html: f.privacy }} />
            <button className="btn primary" type="submit" disabled={status.kind === "sending"}>{f.submit}</button>
          </div>
          {/* Turnstile's invisible widget mounts here; out of the grid, so it takes no row */}
          <div className="ts" ref={tsEl}></div>
          <p className="status" role="status" data-state={status.kind} style={status.kind === "error" ? { color: "#f8c08a" } : undefined}>{status.text}</p>
        </form>
      </div>
    </div>
  );
}
