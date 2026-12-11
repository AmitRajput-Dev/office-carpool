import { ImageResponse } from "next/og";

const SIZES = [192, 512];

export const contentType = "image/png";

export function generateImageMetadata(): { id: string; size: { width: number; height: number }; contentType: string }[] {
  return SIZES.map((s) => ({ id: String(s), size: { width: s, height: s }, contentType }));
}

// Full-bleed background with the car inside the central 60%, so the same image works as a maskable icon.
export default async function Icon({ id }: { id: Promise<string | number> }): Promise<ImageResponse> {
  const size = Number(await id);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(150deg, #12123a, #2a2380 55%, #4b36c9)",
        }}
      >
        <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">
          <path
            fill="#ffffff"
            d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"
          />
          <circle cx="19.5" cy="3.5" r="2" fill="#f59e0b" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
