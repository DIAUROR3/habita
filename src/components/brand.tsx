import Image from "next/image";
import Link from "next/link";
import { DashboardLink } from "@/features/auth/unsaved-navigation";

export function Brand({ guarded = false }: { guarded?: boolean }) {
  const BrandLink = guarded ? DashboardLink : Link;
  return (
    <BrandLink className="brand" href="/">
      <Image src="/brand/habita.svg" alt="" width={38} height={38} />
      HABITA
    </BrandLink>
  );
}
