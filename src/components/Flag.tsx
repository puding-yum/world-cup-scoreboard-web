import Image from "next/image";

interface FlagProps {
  src: string | null;
  alt: string;
  width: number;
  height: number;
  className?: string;
}

/** Flag chip: fixed size, 3px radius, faint border — same across every screen. */
export default function Flag({
  src,
  alt,
  width,
  height,
  className = "",
}: FlagProps) {
  const box = `shrink-0 rounded-[3px] border border-line-flag ${className}`;

  // TBD bracket cells have no team yet, so no flag URL either.
  if (!src) {
    return <div className={`${box} bg-white/5`} style={{ width, height }} />;
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={`${box} object-cover`}
      style={{ width, height }}
    />
  );
}
