"use client";

import { useState } from "react";
import { WhatsAppIcon } from "@/components/shop/SocialIcons";

const SLOTS = ["Morning (10am – 1pm)", "Afternoon (1pm – 4pm)", "Evening (4pm – 7pm)"];

const niceDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });

/** No booking is stored: the details are written into a WhatsApp message to the store. */
export function VideoCallForm({ minDate, whatsappUrl }: { minDate: string; whatsappUrl: string }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sentUrl, setSentUrl] = useState<string | null>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const name = String(fd.get("name") ?? "").trim();
        const date = String(fd.get("date") ?? "");
        const slot = String(fd.get("slot") ?? "");
        const interest = String(fd.get("interest") ?? "").trim();
        const next: Record<string, string> = {};
        if (name.length < 2) next.name = "Please enter your name.";
        if (!date) next.date = "Please choose a date.";
        else if (date < minDate) next.date = "Please choose today or a future date.";
        setErrors(next);
        if (Object.keys(next).length) return;

        const lines = [
          "Hi, I'd like to book a video call to see sarees.",
          `Name: ${name}`,
          `Date: ${niceDate(date)}`,
          `Time: ${slot}`,
          interest ? `Looking for: ${interest}` : "",
        ].filter(Boolean);
        const url = `${whatsappUrl}?text=${encodeURIComponent(lines.join("\n"))}`;
        setSentUrl(url);
        window.open(url, "_blank", "noopener,noreferrer");
      }}
      className="grid gap-4 rounded-2xl bg-white p-5 sm:grid-cols-2 sm:p-8"
      noValidate
    >
      <div className="sm:col-span-2">
        <label htmlFor="name" className="label">Your name</label>
        <input id="name" name="name" required maxLength={80} className="field" autoComplete="name" />
        {errors.name && <p className="mt-1.5 text-sm text-danger">{errors.name}</p>}
      </div>
      <div>
        <label htmlFor="date" className="label">Preferred date</label>
        <input id="date" name="date" type="date" min={minDate} required className="field" />
        {errors.date && <p className="mt-1.5 text-sm text-danger">{errors.date}</p>}
      </div>
      <div>
        <label htmlFor="slot" className="label">Time</label>
        <select id="slot" name="slot" className="field">
          {SLOTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="interest" className="label">What are you looking for? (optional)</label>
        <textarea id="interest" name="interest" rows={3} maxLength={500} placeholder="e.g. Red bridal Kanjivaram around ₹40,000 for a wedding in February" className="field" />
      </div>
      <button className="btn-primary sm:col-span-2">
        <WhatsAppIcon className="size-[18px]" /> Book on WhatsApp
      </button>
      <p className="text-center text-sm text-muted sm:col-span-2">
        {sentUrl ? (
          <>
            WhatsApp didn&apos;t open?{" "}
            <a href={sentUrl} target="_blank" rel="noopener noreferrer" className="text-plum underline underline-offset-4">
              Tap here to send the message
            </a>
            .
          </>
        ) : (
          "This opens WhatsApp with your details filled in. Send it and we will reply with a time."
        )}
      </p>
    </form>
  );
}
