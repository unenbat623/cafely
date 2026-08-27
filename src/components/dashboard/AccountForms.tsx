"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { KeyRound, Save } from "lucide-react";
import { changePasswordAction, updateProfileAction, type ActionState } from "@/actions/auth";

function Submit({ label, icon }: { label: string; icon: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-gradient disabled:opacity-60">
      {pending ? "Түр хүлээнэ үү..." : label} {icon}
    </button>
  );
}

export function ProfileForm({ name, phone, email }: { name: string; phone: string; email: string }) {
  const [state, action] = useActionState<ActionState, FormData>(updateProfileAction, {});

  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
    else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="font-display text-lg font-bold">Хувийн мэдээлэл</h2>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Нэр</span>
        <input name="name" defaultValue={name} required className="field" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Утас</span>
        <input name="phone" defaultValue={phone} className="field" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">И-мэйл</span>
        <input value={email} disabled className="field opacity-60" />
        <span className="mt-1.5 block text-xs muted-text">И-мэйл хаягийг өөрчлөх боломжгүй</span>
      </label>
      <Submit label="Хадгалах" icon={<Save size={16} />} />
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState<ActionState, FormData>(changePasswordAction, {});

  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
    else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="font-display text-lg font-bold">Нууц үг солих</h2>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Одоогийн нууц үг</span>
        <input name="current" type="password" required autoComplete="current-password" className="field" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Шинэ нууц үг</span>
        <input name="next" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Давтах</span>
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </label>
      <Submit label="Нууц үг солих" icon={<KeyRound size={16} />} />
      <p className="text-xs muted-text">Солигдмогц бүх төхөөрөмжөөс гарна.</p>
    </form>
  );
}
