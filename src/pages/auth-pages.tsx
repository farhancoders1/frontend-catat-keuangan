import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { post } from "@/lib/api";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextField } from "@/components/ui/field";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError } from "@/lib/api";

function AuthLayout({ title, children, footer }: { title: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex flex-col items-center gap-2">
          <img src="/favicon.svg" alt="" className="size-12" />
          <span className="text-lg font-bold">Catat Keuangan</span>
        </div>
        <Card className="p-6">
          <h1 className="mb-4 text-[22px] leading-[30px] font-semibold">{title}</h1>
          {children}
        </Card>
        <p className="mt-4 text-center text-sm text-slate-600">{footer}</p>
      </div>
    </div>
  );
}

const linkCls = "font-medium text-primary-600 hover:underline";

const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  return (
    <AuthLayout title="Masuk" footer={<>Belum punya akun? <Link to="/register" className={linkCls}>Daftar</Link></>}>
      <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit(async (v) => {
        try { await login(v.email, v.password); nav(from, { replace: true }); }
        catch (e) { setError("root", { message: e instanceof ApiError ? e.message : "Gagal masuk. Coba lagi." }); }
      })}>
        {errors.root && <p role="alert" className="rounded-lg bg-expense-50 p-3 text-sm text-expense-700">{errors.root.message}</p>}
        <TextField label="Email" type="email" autoComplete="email" required error={errors.email?.message} {...register("email")} />
        <TextField label="Password" type="password" autoComplete="current-password" required error={errors.password?.message} {...register("password")} />
        <Link to="/forgot-password" className={`${linkCls} -mt-2 self-end text-sm`}>Lupa password?</Link>
        <Button type="submit" size="lg" loading={isSubmitting}>Masuk</Button>
      </form>
    </AuthLayout>
  );
}

const registerSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

export function RegisterPage() {
  const { register: signUp } = useAuth();
  const nav = useNavigate();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });

  return (
    <AuthLayout title="Buat akun" footer={<>Sudah punya akun? <Link to="/login" className={linkCls}>Masuk</Link></>}>
      <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit(async (v) => {
        try { await signUp(v.name, v.email, v.password); nav("/", { replace: true }); }
        catch (e) { setError("root", { message: e instanceof ApiError ? e.message : "Gagal mendaftar. Coba lagi." }); }
      })}>
        {errors.root && <p role="alert" className="rounded-lg bg-expense-50 p-3 text-sm text-expense-700">{errors.root.message}</p>}
        <TextField label="Nama" autoComplete="name" required error={errors.name?.message} {...register("name")} />
        <TextField label="Email" type="email" autoComplete="email" required error={errors.email?.message} {...register("email")} />
        <TextField label="Password" type="password" autoComplete="new-password" required hint="Minimal 8 karakter" error={errors.password?.message} {...register("password")} />
        <Button type="submit" size="lg" loading={isSubmitting}>Daftar</Button>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email: z.string().email("Email tidak valid") })) });
  return (
    <AuthLayout title="Lupa password" footer={<Link to="/login" className={linkCls}>Kembali ke halaman masuk</Link>}>
      {sent ? (
        <p role="status" className="text-sm text-slate-600">Jika email terdaftar, tautan untuk mengatur ulang password sudah dikirim. Periksa kotak masuk Anda.</p>
      ) : (
        <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit(async (v) => { await post("/auth/forgot-password", v).catch(() => undefined); setSent(true); })}>
          <p className="text-sm text-slate-600">Masukkan email akun Anda. Kami kirim tautan untuk membuat password baru.</p>
          <TextField label="Email" type="email" autoComplete="email" required error={errors.email?.message} {...register("email")} />
          <Button type="submit" size="lg" loading={isSubmitting}>Kirim tautan</Button>
        </form>
      )}
    </AuthLayout>
  );
}

const resetSchema = z.object({ password: z.string().min(8, "Password minimal 8 karakter"), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Konfirmasi password tidak sama" });

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const nav = useNavigate();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });
  return (
    <AuthLayout title="Password baru" footer={<Link to="/login" className={linkCls}>Kembali ke halaman masuk</Link>}>
      {!token ? <p role="alert" className="text-sm text-danger-600">Tautan tidak valid. Minta tautan baru dari halaman Lupa password.</p> : (
        <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit(async (v) => {
          try { await post("/auth/reset-password", { token, password: v.password }); nav("/login", { replace: true }); }
          catch (e) { setError("root", { message: e instanceof ApiError ? e.message : "Gagal mengatur ulang password." }); }
        })}>
          {errors.root && <p role="alert" className="rounded-lg bg-expense-50 p-3 text-sm text-expense-700">{errors.root.message}</p>}
          <TextField label="Password baru" type="password" autoComplete="new-password" required hint="Minimal 8 karakter" error={errors.password?.message} {...register("password")} />
          <TextField label="Ulangi password baru" type="password" autoComplete="new-password" required error={errors.confirm?.message} {...register("confirm")} />
          <Button type="submit" size="lg" loading={isSubmitting}>Simpan password</Button>
        </form>
      )}
    </AuthLayout>
  );
}
