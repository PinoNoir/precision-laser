import Image from 'next/image';
import Link from 'next/link';

export default function BrandLogoLink() {
  return (
    <Link href="/" className="flex items-center transition-opacity hover:opacity-90">
      <Image
        src="/aerocut_logo.svg"
        alt="AeroCut Precision Laser Works"
        width={172}
        height={28}
        preload
        className="h-7 w-auto"
      />
    </Link>
  );
}
