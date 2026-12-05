"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyLink({ url, inline = false }: { url: string; inline?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  if (inline)
    return <button onClick={copy} className="font-medium text-accent-primary underline-offset-2 hover:underline">{copied ? "¡Copiado!" : url.replace(/^https?:\/\//, "")}</button>;
  return (
    <button onClick={copy} className="btn-primary">
      {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {copied ? "Link copiado" : "Copiar mi link"}
    </button>
  );
}
