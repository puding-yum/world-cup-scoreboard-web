import Image from "next/image";

interface AvatarProps {
  src: string;
  name: string;
  size: number;
  className?: string;
}

/** Circular player avatar (ui-avatars.com, generated from initials — no photos). */
export default function Avatar({
  src,
  name,
  size,
  className = "",
}: AvatarProps) {
  return (
    <Image
      src={src}
      alt={name}
      width={size}
      height={size}
      className={`shrink-0 rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
