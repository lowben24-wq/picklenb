import { ImageResponse } from "next/og";
import { site } from "@/config/site";

// Default social sharing image (1200×630), generated once and cached.
export const dynamic = "force-static";

export function GET(request: Request) {
  const fr = new URL(request.url).searchParams.get("l") === "fr";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
        background: site.colors.forest, padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 64, fontWeight: 800 }}>
          <span style={{ color: "#fff" }}>Pickle</span>
          <span style={{ color: site.colors.forest, background: site.colors.lime, borderRadius: 14, padding: "0 16px", marginLeft: 6 }}>NB</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ color: "#fff", fontSize: 58, fontWeight: 800, lineHeight: 1.1, maxWidth: 950 }}>
            {fr ? "Tournois, groupes et clubs de pickleball au Nouveau-Brunswick" : "Pickleball tournaments, groups & clubs in New Brunswick"}
          </div>
          <div style={{ color: site.colors.lime, fontSize: 34, marginTop: 28, fontWeight: 700 }}>{site.tagline[fr ? "fr" : "en"]}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
