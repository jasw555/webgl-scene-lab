import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ExampleHeading } from "@/shared/components/ExampleHeading";
import { Icon } from "@/shared/components/Icon";
import { NumberControl, ToggleControl } from "@/shared/threejs/ExampleControls";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { createView, fields, type Field } from "./fieldView";
import { height, profiles, TunnelFlow, width, type Profile } from "./flow";
import { example } from "./meta";
import styles from "./index.module.scss";

export interface TunnelProps {
  field: Field;
  profile: Profile;
  speed: number;
  traces: boolean;
  paused: boolean;
}

function Tunnel({ field, profile, speed, traces, paused }: TunnelProps): React.JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const flow = useRef<TunnelFlow | null>(null);
  const view = useRef<ReturnType<typeof createView> | null>(null);
  const motion = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const dragged = useRef(false);
  useLayoutEffect((): (() => void) => {
    const fluid = new TunnelFlow();
    flow.current = fluid;
    const scene = createView(canvas.current!, fluid);
    view.current = scene;
    return (): void => {
      scene.dispose();
      view.current = null;
      flow.current = null;
    };
  }, []);

  function locate(fluid: TunnelFlow): void {
    handle.current!.style.left = 100 * fluid.x / width + "%";
    handle.current!.style.bottom = 100 * fluid.y / height + "%";
  }
  useLayoutEffect((): (() => void) | undefined => {
    const fluid = flow.current!, scene = view.current!;
    fluid.inlet = speed * 0.09;
    if (fluid.profile !== profile) fluid.move(fluid.x, fluid.y, profile);
    locate(fluid);
    scene.draw(field, traces, 0);
    if (paused) return;
    // 固定格子时间步，限制慢帧追赶量，恢复标签页时不补算整段后台时间。
    let last = performance.now(), accumulated = 0, frame = 0;
    function tick(now: number): void {
      accumulated += Math.min(8, Math.max(0, now - last) * 0.32);
      last = now;
      const steps = Math.floor(accumulated);
      if (steps > 0) {
        accumulated -= steps;
        fluid.advance(steps);
        scene.draw(field, traces, steps);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, [field, profile, speed, traces, paused]);

  function move(x: number, y: number): void {
    const fluid = flow.current!;
    fluid.move(x, y, profile);
    locate(fluid);
    if (paused) view.current!.draw(field, traces, 0);
  }
  function start(event: PointerEvent<HTMLButtonElement>): void {
    if (!event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragged.current = false;
    motion.current = { id: event.pointerId, dx: event.clientX - rect.left - rect.width / 2, dy: event.clientY - rect.top - rect.height / 2 };
  }
  function drag(event: PointerEvent<HTMLButtonElement>): void {
    const grab = motion.current;
    if (event.pointerId !== grab?.id) return;
    const bounds = canvas.current!.getBoundingClientRect();
    const x = (event.clientX - grab.dx - bounds.left) * width / bounds.width;
    const y = (bounds.bottom - event.clientY + grab.dy) * height / bounds.height;
    if (Math.hypot(x - flow.current!.x, y - flow.current!.y) < 0.75) return;
    dragged.current = true;
    move(x, y);
  }
  function nudge(event: KeyboardEvent<HTMLButtonElement>): void {
    const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
    const dy = Number(event.key === "ArrowUp") - Number(event.key === "ArrowDown");
    if (!dx && !dy) return;
    event.preventDefault();
    const { x, y } = flow.current!;
    move(x + dx * 3, y + dy * 3);
  }
  return <div className={styles.stage}>
    <div className={styles.tunnel}>
      <canvas ref={canvas} aria-label={`从左向右绕过${profiles[profile].name}的气流，显示${fields[field].name}`} />
      <button ref={handle} type="button" aria-label="移动障碍物，方向键微调，点击回到初始位置"
        onClick={(event): void => { if (!dragged.current || event.detail === 0) move(50, height / 2); }}
        onPointerDown={start} onPointerMove={drag} onLostPointerCapture={(): void => { motion.current = null; }}
        onKeyDown={nudge}><Icon name="move" /></button>
    </div>
  </div>;
}

function WindTunnel({ onReset }: ExamplePageProps): React.JSX.Element {
  const [profile, setProfile] = useState<Profile>("cylinder");
  const [field, setField] = useState<Field>("speed");
  const [speed, setSpeed] = useState(1);
  const [traces, setTraces] = useState(true);
  const [paused, setPaused] = useState((): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useLayoutEffect((): (() => void) => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = (): void => { if (preference.matches) setPaused(true); };
    preference.addEventListener("change", reduce);
    return (): void => preference.removeEventListener("change", reduce);
  }, []);
  const display = fields[field];
  return <section className={layout.container} data-example={example.id} aria-label={example.name}>
    <div className={styles.bench}>
      <div className={styles.top}>
        <ExampleHeading engine="Three.js" {...example} />
        <div className={styles.legend}>
          <div className={styles.options} role="group" aria-label="流场着色">
            {(["speed", "pressure", "curl"] as const).map((id: Field): React.JSX.Element =>
              <button key={id} type="button" aria-pressed={field === id} onClick={(): void => setField(id)}>{fields[id].name}</button>)}
          </div>
          <div className={styles.scale}>{display.low}<i style={{ background: `linear-gradient(90deg, ${display.colors.join(",")})` }} />{display.high}</div>
        </div>
      </div>
      <Tunnel profile={profile} field={field} speed={speed} traces={traces} paused={paused} />
      <div className={styles.dock} role="group" aria-label="风洞控制">
        <div className={styles.options} role="group" aria-label="障碍物截面">
          {(["cylinder", "pier", "ellipse"] as const).map((id: Profile): React.JSX.Element =>
            <button key={id} type="button" aria-pressed={profile === id} onClick={(): void => setProfile(id)}>
              <i className={styles[id]} />{profiles[id].name}
            </button>)}
        </div>
        <NumberControl label="来流速度" value={speed} min={0.5} max={1.2} step={0.1} unit="×" onChange={setSpeed} />
        <ToggleControl label="流线" checked={traces} onChange={setTraces} />
        <div className={styles.playback}>
          <button type="button" onClick={(): void => setPaused(!paused)}>
            <Icon name={paused ? "play" : "pause"} />{paused ? "继续" : "暂停"}
          </button>
          <button type="button" onClick={onReset} aria-label="重置示例"><Icon name="reset" />重置</button>
        </div>
      </div>
    </div>
  </section>;
}

export default function WindTunnelPage(): React.JSX.Element {
  return <ResettableScene scene={WindTunnel} />;
}
