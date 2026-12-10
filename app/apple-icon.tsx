import { ImageResponse } from "next/og";

// iOS home-screen icon: the Drape mark on the site's light background.
// iOS needs an opaque square, so the plain page colour fills the tile.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f5f5f5",
        }}
      >
        <svg width="132" height="132" viewBox="12 6 110 110">
          <path
            fillRule="evenodd"
            fill="#0a0a0a"
            d="M30 20 C30 13 40 13 40 20 L37.5 100 L35 110 L32.5 100 Z M33.4 20 C33.4 17.5 36.6 17.5 36.6 20 L36.2 31 C36.2 33.4 33.8 33.4 33.8 31 Z"
          />
          <path
            fill="none"
            stroke="#008cba"
            strokeWidth={8}
            strokeLinecap="round"
            d="M37 25 C53 14 76 16 90 30 C104 46 102 76 86 92 C72 105 52 104 42 96"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
