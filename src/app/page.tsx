import fs from "node:fs";
import path from "node:path";
import ReadymagPreview from "./ReadymagPreview";

const iconSrc = "/image-0cc99fd1-f1e0-46bd-9319-17c09bd7fa6b.webp";

const baseStyles = `
<style>
@font-face {
  font-family: gzjd;
  src: local("Space Grotesk"), local("Arial");
}

.page {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #ffffff;
  max-width: none;
}

.content-scroll-wrapper,
.content-bounds,
.page-content-container {
  position: relative;
  width: 100vw !important;
  height: 100vh !important;
  left: 0 !important;
  top: 0 !important;
  zoom: 1 !important;
  margin: 0 !important;
  transform: none !important;
}

.animation-container {
  position: absolute;
}

.uniform-stars .animation-container {
  width: 28px !important;
  height: 28px !important;
}

.rmwidget {
  position: absolute;
}

.uniform-stars .rmwidget {
  width: 100% !important;
  height: 100% !important;
  left: 0 !important;
  top: 0 !important;
}

.rmwidget.widget-picture img,
.rmwidget.widget-picture svg,
.rmwidget.widget-picture div {
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  position: absolute;
}

.rmwidget.widget-picture.fixMobileImageStretch img {
  object-fit: cover;
}

.rmwidget.widget-text-v3 .text-viewer p {
  margin: 0;
}

.final-arrange .animation-container {
  transition: left 1.8s ease, top 1.8s ease;
}
</style>
`;

export default function Home() {
  const fragmentPath = path.join(
    process.cwd(),
    "public",
    "readymag-fragment.html"
  );
  const fragment = fs.readFileSync(fragmentPath, "utf8");
  const html = (baseStyles + fragment).replace(
    /https:\/\/i-p\.rmcdn\.net[^"\s]+/g,
    iconSrc
  );

  return <ReadymagPreview html={html} />;
}
