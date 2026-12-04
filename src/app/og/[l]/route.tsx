import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { site } from "@/config/site";

// Default social sharing image (1200×630): /og/fr and /og/en, generated at build time.
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ l: "fr" }, { l: "en" }];
}

const LOGO = `data:image/png;base64,${readFileSync(join(process.cwd(), "public", "logo-dark.png")).toString("base64")}`;

export async function GET(_request: Request, { params }: { params: Promise<{ l: string }> }) {
  const fr = (await params).l === "fr";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
        background: site.colors.forest, padding: 72, fontFamily: "sans-serif" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser */}
        <img src={LOGO} width={496} height={100} alt="PickleNB.ca" />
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
