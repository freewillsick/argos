"use client";

import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { useEffect, useId, useRef, useState } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatPct, shortAddress } from "@/lib/format";
import type { Cluster } from "@/lib/types";

type SimNode = SimulationNodeDatum & {
  id: string;
  pct: number;
  role: "hub" | "wallet";
  label: string | null;
};

function radius(node: SimNode): number {
  if (node.role === "hub") return 15;
  return Math.min(26, 7 + Math.sqrt(Math.max(node.pct, 0)) * 5.5);
}

export function ClusterGraph({ cluster }: { cluster: Cluster }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, SVGCircleElement>());
  const linkRefs = useRef(new Map<string, SVGLineElement>());
  const glowRef = useRef<SVGCircleElement>(null);
  const [width, setWidth] = useState(0);
  const labelId = useId();
  const glowId = `glow${useId().replaceAll(":", "")}`;
  const height = 340;

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => setWidth(wrap.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (width < 40 || cluster.nodes.length === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes: SimNode[] = cluster.nodes.map((node) => ({
      ...node,
      x: width / 2,
      y: height / 2,
    }));
    const hub = nodes.find((node) => node.role === "hub");
    if (hub) {
      hub.fx = width / 2;
      hub.fy = height / 2;
    }
    const links: SimulationLinkDatum<SimNode>[] = cluster.links.map((link) => ({
      source: link.source,
      target: link.target,
    }));
    const simulation = forceSimulation(nodes)
      .force(
        "link",
        forceLink<SimNode, SimulationLinkDatum<SimNode>>(links)
          .id((node) => node.id)
          .distance(78)
          .strength(0.45),
      )
      .force("charge", forceManyBody<SimNode>().strength(-90))
      .force("center", forceCenter(width / 2, height / 2))
      .force("collide", forceCollide<SimNode>().radius((node) => radius(node) + 8))
      .stop();

    const paint = () => {
      for (const node of nodes) {
        const circle = nodeRefs.current.get(node.id);
        if (circle && node.x != null && node.y != null) {
          circle.setAttribute("cx", String(node.x));
          circle.setAttribute("cy", String(node.y));
        }
        if (node.role === "hub" && glowRef.current && node.x != null && node.y != null) {
          glowRef.current.setAttribute("cx", String(node.x));
          glowRef.current.setAttribute("cy", String(node.y));
        }
      }
      links.forEach((link, index) => {
        const line = linkRefs.current.get(String(index));
        const source = link.source as SimNode;
        const target = link.target as SimNode;
        if (!line || source.x == null || target.x == null || source.y == null || target.y == null) {
          return;
        }
        line.setAttribute("x1", String(source.x));
        line.setAttribute("y1", String(source.y));
        line.setAttribute("x2", String(target.x));
        line.setAttribute("y2", String(target.y));
      });
    };

    if (reduce) {
      for (let i = 0; i < 240; i += 1) simulation.tick();
      paint();
      return () => simulation.stop();
    }

    let frame = 0;
    let ticks = 0;
    const step = () => {
      simulation.tick();
      paint();
      ticks += 1;
      if (simulation.alpha() > 0.02 && ticks < 320) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      simulation.stop();
    };
  }, [cluster, width]);

  if (cluster.nodes.length === 0) return null;

  return (
    <div ref={wrapRef} className="w-full">
      <svg
        role="img"
        aria-labelledby={labelId}
        viewBox={`0 0 ${Math.max(width, 1)} ${height}`}
        className="h-[340px] w-full"
      >
        <title id={labelId}>
          Linked wallets. Circle size is the share of supply.
        </title>
        <defs>
          <filter id={glowId} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <circle
          ref={glowRef}
          r="26"
          cx={width / 2}
          cy={height / 2}
          fill="var(--hub-glow)"
          filter={`url(#${glowId})`}
        />
        {cluster.links.map((link, index) => (
          <line
            key={`${link.source}-${link.target}-${index}`}
            ref={(el) => {
              if (el) linkRefs.current.set(String(index), el);
            }}
            stroke="var(--graph-link)"
            strokeWidth="1"
          />
        ))}
        {cluster.nodes.map((node) => (
          <g key={node.id}>
            <circle
              ref={(el) => {
                if (el) nodeRefs.current.set(node.id, el);
              }}
              r={radius(node)}
              cx={width / 2}
              cy={height / 2}
              fill={node.role === "hub" ? "var(--brand)" : "var(--foreground)"}
            />
          </g>
        ))}
      </svg>
      <ul className="mt-3 flex flex-wrap gap-2">
        {cluster.nodes
          .slice()
          .sort((a, b) => b.pct - a.pct)
          .slice(0, 8)
          .map((node) => (
            <li key={node.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="h-11 rounded-full bg-muted px-3 font-mono text-[13px] text-foreground"
                  >
                    {node.label ?? shortAddress(node.id)}
                    <span className="ml-2 tabular-nums text-muted-foreground">
                      {formatPct(node.pct)}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent sideOffset={6}>
                  {node.label ? `${node.label}. ` : ""}
                  {node.id}
                </TooltipContent>
              </Tooltip>
            </li>
          ))}
      </ul>
    </div>
  );
}
