import React from "react";

interface GlassEffectProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  href?: string;
  target?: string;
  onClick?: () => void;
  download?: boolean | string;
  rel?: string;
  type?: "button" | "submit" | "reset";
}

export const GlassEffect: React.FC<GlassEffectProps & { as?: "div" | "button" | "a" }> = ({
  children,
  className = "",
  style = {},
  href,
  target,
  onClick,
  download,
  rel,
  type = "button",
  as,
}) => {
  const glassStyle: React.CSSProperties = {
    boxShadow: "0 6px 18px rgba(0, 0, 0, 0.24), 0 0 24px rgba(0, 0, 0, 0.12)",
    transitionTimingFunction: "cubic-bezier(0.175, 0.885, 0.32, 2.2)",
    ...style,
  };

  const isInteractive = Boolean(href || onClick || as === "button" || as === "a" || type === "submit");
  const baseClass = isInteractive ? "cursor-pointer" : "";
  const contentClass = `relative flex overflow-hidden text-white transition-all duration-700 ${baseClass} ${className}`;

  const layers = (
    <>
      <div
        className="absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
        style={{
          backdropFilter: "blur(18px) saturate(1.25)",
          filter: "url(#glass-distortion)",
          isolation: "isolate",
          opacity: 0.85,
        }}
      />
      <div
        className="absolute inset-0 z-10 rounded-[inherit]"
        style={{ background: "rgba(255, 255, 255, 0.015)" }}
      />
      <div
        className="absolute inset-0 z-20 rounded-[inherit] overflow-hidden"
        style={{
          boxShadow:
            "inset 0.5px 0.5px 1px 0 rgba(255, 255, 255, 0.32), inset -0.5px -0.5px 1px 0 rgba(255, 255, 255, 0.06)",
        }}
      />
      <div className="relative z-30 flex items-center justify-center gap-2 w-full h-full">{children}</div>
    </>
  );

  if (as === "div" || (!href && !onClick && !as && type !== "submit")) {
    return (
      <div className={contentClass} style={glassStyle}>
        {layers}
      </div>
    );
  }

  return href ? (
    <a href={href} target={target} rel={rel} download={download} onClick={onClick} className={contentClass} style={glassStyle}>
      {layers}
    </a>
  ) : (
    <button type={type} onClick={onClick} className={contentClass} style={glassStyle}>
      {layers}
    </button>
  );
};

export const GlassButton: React.FC<{
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  download?: boolean | string;
  target?: string;
  rel?: string;
  type?: "button" | "submit" | "reset";
}> = ({
  children,
  href,
  onClick,
  className = "",
  download,
  target,
  rel,
  type = "button",
}) => (
  <GlassEffect
    href={href}
    onClick={onClick}
    download={download}
    target={target}
    rel={rel}
    type={type}
    className={`rounded-3xl px-6 py-4 md:px-8 md:py-4 hover:px-9 hover:py-5 hover:rounded-4xl overflow-hidden ${className}`}
  >
    <div
      className="transition-all duration-700 hover:scale-95 text-white flex items-center justify-center gap-2"
      style={{
        transitionTimingFunction: "cubic-bezier(0.175, 0.885, 0.32, 2.2)",
      }}
    >
      {children}
    </div>
  </GlassEffect>
);

export const GlassFilter: React.FC = () => (
  <svg style={{ display: "none" }} aria-hidden="true">
    <filter
      id="glass-distortion"
      x="0%"
      y="0%"
      width="100%"
      height="100%"
      filterUnits="objectBoundingBox"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.001 0.005"
        numOctaves="1"
        seed="17"
        result="turbulence"
      />
      <feComponentTransfer in="turbulence" result="mapped">
        <feFuncR type="gamma" amplitude="1" exponent="10" offset="0.5" />
        <feFuncG type="gamma" amplitude="0" exponent="1" offset="0" />
        <feFuncB type="gamma" amplitude="0" exponent="1" offset="0.5" />
      </feComponentTransfer>
      <feGaussianBlur in="turbulence" stdDeviation="3" result="softMap" />
      <feSpecularLighting
        in="softMap"
        surfaceScale="5"
        specularConstant="1"
        specularExponent="100"
        lightingColor="white"
        result="specLight"
      >
        <fePointLight x="-200" y="-200" z="300" />
      </feSpecularLighting>
      <feComposite
        in="specLight"
        operator="arithmetic"
        k1="0"
        k2="1"
        k3="1"
        k4="0"
        result="litImage"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="softMap"
        scale="200"
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  </svg>
);
