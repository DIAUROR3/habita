import Image from "next/image";
import Link from "next/link";

export function Brand() {
  return (
    <Link className="brand" href="/">
      <Image src="/brand/habita.svg" alt="" width={38} height={38} />
      HABITA
    </Link>
  );
}
