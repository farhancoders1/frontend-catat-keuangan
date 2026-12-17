import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export function NotFoundPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <EmptyState icon={Compass} title="Halaman tidak ditemukan" description="Alamat yang Anda tuju tidak ada." action={<Link to="/"><Button>Kembali ke dashboard</Button></Link>} />
    </div>
  );
}
