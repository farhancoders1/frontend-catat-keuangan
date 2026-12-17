import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError, patch } from "@/lib/api";

const profileSchema = z.object({ name: z.string().trim().min(1, "Nama wajib diisi").max(80) });
const pwSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
  newPassword: z.string().min(8, "Password minimal 8 karakter"),
  confirm: z.string(),
}).refine((v) => v.newPassword === v.confirm, { path: ["confirm"], message: "Konfirmasi password tidak sama" });

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const toast = useToast();
  const profile = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), values: { name: user?.name ?? "" } });
  const pw = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema) });

  return (
    <>
      <PageHeader title="Pengaturan" />
      <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Profil</CardTitle>
          <form noValidate className="mt-4 flex flex-col gap-4" onSubmit={profile.handleSubmit(async (v) => {
            try { await patch("/me", v); await refreshUser(); toast("Profil diperbarui."); }
            catch (e) { profile.setError("name", { message: e instanceof ApiError ? e.message : "Gagal menyimpan" }); }
          })}>
            <TextField label="Email" value={user?.email ?? ""} disabled readOnly hint="Email tidak dapat diubah." />
            <TextField label="Nama" required error={profile.formState.errors.name?.message} {...profile.register("name")} />
            <div><Button type="submit" loading={profile.formState.isSubmitting}>Simpan profil</Button></div>
          </form>
        </Card>
        <Card>
          <CardTitle>Ubah password</CardTitle>
          <form noValidate className="mt-4 flex flex-col gap-4" onSubmit={pw.handleSubmit(async (v) => {
            try {
              await patch("/me/password", { currentPassword: v.currentPassword, newPassword: v.newPassword });
              toast("Password diubah. Silakan masuk lagi.");
              await logout();
            } catch (e) { pw.setError("currentPassword", { message: e instanceof ApiError ? e.message : "Gagal mengubah password" }); }
          })}>
            <TextField label="Password saat ini" type="password" autoComplete="current-password" required error={pw.formState.errors.currentPassword?.message} {...pw.register("currentPassword")} />
            <TextField label="Password baru" type="password" autoComplete="new-password" required hint="Minimal 8 karakter" error={pw.formState.errors.newPassword?.message} {...pw.register("newPassword")} />
            <TextField label="Ulangi password baru" type="password" autoComplete="new-password" required error={pw.formState.errors.confirm?.message} {...pw.register("confirm")} />
            <div><Button type="submit" loading={pw.formState.isSubmitting}>Ubah password</Button></div>
          </form>
        </Card>
      </div>
    </>
  );
}
