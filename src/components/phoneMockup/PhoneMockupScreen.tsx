import type { CSSProperties } from "react";
import { splitTitleTwoLines } from "@/lib/splitTitleTwoLines";
import type { CampaignLayoutStyle, CampaignVisualWorld } from "@/lib/campaignVisualWorld";

const GRID_FILL = [
  "https://d3p3fw3rutb1if.cloudfront.net/photos/0c15b49f-3eff-4b26-9897-a409c982df19",
  "https://d3p3fw3rutb1if.cloudfront.net/photos/432e80ac-f608-42cb-9f7f-37781ad79d85",
  "https://d3p3fw3rutb1if.cloudfront.net/photos/8577659d-88cf-4cbe-95fa-0102bf14ecd2",
] as const;

export type PhoneMockupClassPrefix = "ch" | "lp";

function p(prefix: PhoneMockupClassPrefix, suffix: string): string {
  return `${prefix}-p-${suffix}`;
}

export interface PhoneMockupScreenProps {
  world: CampaignVisualWorld;
  headline: string;
  thumb?: string | null;
  layoutStyle?: CampaignLayoutStyle;
  handle?: string;
  /** CSS class prefix: ch (campaigns home) or lp (landing). */
  classPrefix?: PhoneMockupClassPrefix;
}

export function PhoneMockupScreen({
  world,
  headline,
  thumb,
  layoutStyle = "hero",
  handle = "yourbrand",
  classPrefix = "ch",
}: PhoneMockupScreenProps) {
  const [l1, l2] = splitTitleTwoLines(headline);
  const handleLabel = `@${handle.replace(/^@/, "")}`;

  const header = (
    <div className={p(classPrefix, "head")} style={{ background: world.pHeadBg }}>
      <div className={p(classPrefix, "av")} style={{ background: world.pAvBg }} />
      <span className={p(classPrefix, "handle")} style={{ color: world.handleColor }}>
        {handleLabel}
      </span>
    </div>
  );

  if (layoutStyle === "split") {
    const imgStyle: CSSProperties = thumb
      ? { backgroundImage: `url(${JSON.stringify(thumb)})`, backgroundSize: "cover", backgroundPosition: "center" }
      : { background: world.pImgBg };
    return (
      <>
        {header}
        <div className={p(classPrefix, "split")}>
          <div className={p(classPrefix, "split-img")} style={imgStyle} />
          <div className={p(classPrefix, "split-panel")} style={{ background: world.pHeadBg }}>
            <div className={p(classPrefix, "dot")} style={{ background: world.dotColor }} />
            <span className={p(classPrefix, "split-text")} style={{ color: world.pTextColor }}>
              {l1}
              {l2 ? (
                <>
                  <br />
                  {l2}.
                </>
              ) : (
                "."
              )}
            </span>
          </div>
        </div>
      </>
    );
  }

  if (layoutStyle === "grid") {
    const tileStyle = (url: string | null | undefined): CSSProperties =>
      url
        ? { backgroundImage: `url(${JSON.stringify(url)})`, backgroundSize: "cover", backgroundPosition: "center" }
        : { background: world.pImgBg };
    return (
      <>
        {header}
        <div className={p(classPrefix, "grid")}>
          <div className={p(classPrefix, "grid-tile")} style={tileStyle(thumb)} />
          <div className={p(classPrefix, "grid-tile")} style={tileStyle(GRID_FILL[0])} />
          <div className={p(classPrefix, "grid-tile")} style={tileStyle(GRID_FILL[1])} />
          <div className={p(classPrefix, "grid-tile")} style={tileStyle(GRID_FILL[2])} />
        </div>
        <div className={p(classPrefix, "grid-label")} style={{ background: world.pHeadBg }}>
          <div className={p(classPrefix, "dot")} style={{ background: world.dotColor }} />
          <span className={p(classPrefix, "grid-text")} style={{ color: world.pTextColor }}>
            {l1}
            {l2 ? (
              <>
                <br />
                {l2}.
              </>
            ) : (
              "."
            )}
          </span>
        </div>
      </>
    );
  }

  if (layoutStyle === "promo") {
    const imgStyle: CSSProperties = thumb
      ? {
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.4)), url(${JSON.stringify(thumb)})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : { background: world.pImgBg };
    return (
      <>
        {header}
        <div className={`${p(classPrefix, "img")} ${p(classPrefix, "promo")}`} style={imgStyle}>
          <div className={p(classPrefix, "dot")} style={{ background: world.dotColor }} />
          <span className={p(classPrefix, "text")} style={{ color: "#fff" }}>
            {l1}
            {l2 ? (
              <>
                <br />
                {l2}.
              </>
            ) : (
              "."
            )}
          </span>
        </div>
      </>
    );
  }

  if (layoutStyle === "quote") {
    const quoteStyle: CSSProperties = thumb
      ? {
          backgroundImage: `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.55)), url(${JSON.stringify(thumb)})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : { background: world.pImgBg };
    const textColor = thumb ? "#fff" : world.pTextColor;
    return (
      <>
        {header}
        <div className={p(classPrefix, "quote")} style={quoteStyle}>
          <div className={p(classPrefix, "dot")} style={{ background: world.dotColor }} />
          <span className={p(classPrefix, "quote-text")} style={{ color: textColor }}>
            &ldquo;{l1}
            {l2 ? ` ${l2}` : ""}&rdquo;
          </span>
        </div>
      </>
    );
  }

  if (layoutStyle === "type") {
    const imgStyle: CSSProperties = thumb
      ? {
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.04), rgba(0,0,0,0.08)), url(${JSON.stringify(thumb)})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : { background: world.pImgBg };
    return (
      <>
        {header}
        <div className={`${p(classPrefix, "img")} ${p(classPrefix, "type")}`} style={imgStyle}>
          <div className={p(classPrefix, "dot")} style={{ background: world.dotColor }} />
          <span className={p(classPrefix, "type-text")} style={{ color: world.pTextColor }}>
            {l1}
            {l2 ? (
              <>
                <br />
                {l2}.
              </>
            ) : (
              "."
            )}
          </span>
        </div>
      </>
    );
  }

  const imgStyle: CSSProperties = thumb
    ? {
        backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.08), rgba(0,0,0,0.15)), url(${JSON.stringify(thumb)})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : { background: world.pImgBg };

  return (
    <>
      {header}
      <div className={p(classPrefix, "img")} style={imgStyle}>
        <div className={p(classPrefix, "dot")} style={{ background: world.dotColor }} />
        <span className={p(classPrefix, "text")} style={{ color: world.pTextColor }}>
          {l1}
          {l2 ? (
            <>
              <br />
              {l2}.
            </>
          ) : (
            "."
          )}
        </span>
      </div>
    </>
  );
}
