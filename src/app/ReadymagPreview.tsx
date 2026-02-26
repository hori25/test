"use client";

import { useEffect } from "react";

type ReadymagPreviewProps = {
  html: string;
};

const scatterDurationMs = 1200;

const buildStarTargets = (count: number, width: number, height: number) => {
  const cx = width / 2;
  const cy = height / 2;
  const outer = Math.min(width, height) * 0.32;
  const inner = outer * 0.42;
  const points: Array<[number, number]> = [];

  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? outer : inner;
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }

  const targets: Array<{ x: number; y: number }> = [];
  const segments = points.length;
  const totalSteps = Math.max(count, segments);

  for (let i = 0; i < count; i += 1) {
    const t = (i / totalSteps) * segments;
    const segIndex = Math.floor(t) % segments;
    const nextIndex = (segIndex + 1) % segments;
    const localT = t - Math.floor(t);
    const [x1, y1] = points[segIndex];
    const [x2, y2] = points[nextIndex];
    targets.push({
      x: x1 + (x2 - x1) * localT,
      y: y1 + (y2 - y1) * localT,
    });
  }

  return targets;
};

const minDistance = 26;
const maxSampleAttempts = 6;

const buildSvgTargets = async (
  count: number,
  width: number,
  height: number
) => {
  const response = await fetch("/test.svg");
  if (!response.ok) {
    throw new Error("Failed to load SVG.");
  }

  const svgText = await response.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  if (!svgEl) {
    throw new Error("SVG root not found.");
  }

  const viewBox =
    svgEl.getAttribute("viewBox")?.split(/\s+/).map(Number) ?? [];
  const vbWidth = viewBox[2] || Number(svgEl.getAttribute("width")) || width;
  const vbHeight = viewBox[3] || Number(svgEl.getAttribute("height")) || height;

  const paths = Array.from(svgEl.querySelectorAll("path"))
    .map((path) => path.getAttribute("d"))
    .filter(Boolean) as string[];

  if (!paths.length) {
    throw new Error("SVG paths not found.");
  }

  const measurementSvg = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "svg"
  );
  measurementSvg.setAttribute("viewBox", `0 0 ${vbWidth} ${vbHeight}`);
  measurementSvg.style.position = "absolute";
  measurementSvg.style.left = "-9999px";
  measurementSvg.style.top = "-9999px";
  measurementSvg.style.width = `${vbWidth}px`;
  measurementSvg.style.height = `${vbHeight}px`;
  document.body.appendChild(measurementSvg);

  const pathElements = paths.map((d) => {
    const pathEl = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path"
    );
    pathEl.setAttribute("d", d);
    measurementSvg.appendChild(pathEl);
    return pathEl;
  });

  const lengths = pathElements.map((pathEl) => pathEl.getTotalLength());
  const totalLength = lengths.reduce((sum, len) => sum + len, 0);

  const targets: Array<{ x: number; y: number }> = [];
  const scale = Math.min(width / vbWidth, height / vbHeight) * 0.98;
  const offsetX = (width - vbWidth * scale) / 2;
  const offsetY = (height - vbHeight * scale) / 2;

  for (let i = 0; i < count; i += 1) {
    let placed = false;

    for (let attempt = 0; attempt < maxSampleAttempts; attempt += 1) {
      const jitter = (Math.random() - 0.5) * (totalLength / count);
      const distance = ((i / count) * totalLength + jitter + totalLength) % totalLength;
      let remaining = distance;
      let pathIndex = 0;

      while (remaining > lengths[pathIndex] && pathIndex < lengths.length - 1) {
        remaining -= lengths[pathIndex];
        pathIndex += 1;
      }

      const point = pathElements[pathIndex].getPointAtLength(remaining);
      const x = point.x * scale + offsetX;
      const y = point.y * scale + offsetY;

      const tooClose = targets.some((target) => {
        const dx = target.x - x;
        const dy = target.y - y;
        return Math.hypot(dx, dy) < minDistance;
      });

      if (!tooClose) {
        targets.push({ x, y });
        placed = true;
        break;
      }
    }

    if (!placed) {
      const distance = (i / count) * totalLength;
      let remaining = distance;
      let pathIndex = 0;

      while (remaining > lengths[pathIndex] && pathIndex < lengths.length - 1) {
        remaining -= lengths[pathIndex];
        pathIndex += 1;
      }

      const point = pathElements[pathIndex].getPointAtLength(remaining);
      targets.push({
        x: point.x * scale + offsetX,
        y: point.y * scale + offsetY,
      });
    }
  }

  measurementSvg.remove();

  return targets;
};

export default function ReadymagPreview({ html }: ReadymagPreviewProps) {
  useEffect(() => {
    const containers = Array.from(
      document.querySelectorAll<HTMLElement>(".animation-container")
    );
    const page = document.querySelector<HTMLElement>(".page");
    const contentBounds =
      document.querySelector<HTMLElement>(".page-content-container") ?? page;

    if (!contentBounds) {
      return;
    }

    containers.forEach((container) => {
      const style = container.style;
      style.animation = "none";
      style.offsetPath = "none";
    });

    const scatter = () => {
      const width = contentBounds.clientWidth;
      const height = contentBounds.clientHeight;
      containers.forEach((container) => {
        const x = Math.random() * width;
        const y = Math.random() * height;
        container.style.left = `${x}px`;
        container.style.top = `${y}px`;
        container.style.transform = "translate(-50%, -50%) scale(1)";
        container.style.opacity = "1";
      });
    };

    const finalize = (targets: Array<{ x: number; y: number }>) => {
      scatter();
      window.setTimeout(() => {
        page?.classList.add("final-arrange");
        containers.forEach((container, index) => {
          const target = targets[index % targets.length];
          container.style.left = `${target.x}px`;
          container.style.top = `${target.y}px`;
        });
      }, scatterDurationMs);
    };

    page?.classList.add("uniform-stars");

    buildSvgTargets(
      containers.length,
      contentBounds.clientWidth,
      contentBounds.clientHeight
    )
      .then(finalize)
      .catch(() => {
        const fallback = buildStarTargets(
          containers.length,
          contentBounds.clientWidth,
          contentBounds.clientHeight
        );
        finalize(fallback);
      });
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
