"use client";
import { useActionState } from "react";

export default function ResetLink({ issue }: { issue: () => Promise<string> }) {
  const [link, action, busy] = useActionState<string>(issue, "");
  return <form action={action} className="mt-3 space-y-2">
    <button className="btn btn-ghost" disabled={busy}>Нууц үг сэргээх холбоос үүсгэх</button>
    {link && <p className="text-sm">Эзэмшигч мөн эсэхийг нь шалгасны дараа өгнө. 1 цаг хүчинтэй, нэг удаа ажиллана.
      <input readOnly aria-label="Сэргээх холбоос" className="field mt-2" value={link} onFocus={e => e.target.select()} /></p>}
  </form>;
}
