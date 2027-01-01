import styled from "styled-components";
import {colors} from "../../ui/theme";
import {PcbParts} from "./usePcbParts";
import {Shape, area} from "../../utils/pcbGeometry";
import {useT} from "../../i18n";

// On the board: the modules' boxes, the footprints' outlines, the turn knob and the keys to pick, over KiCanvas.

const Layer = styled.svg<{ active: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;

  .target {
    pointer-events: ${p => p.active ? 'all' : 'none'};
  }

  polygon.module {
    fill: rgba(77, 171, 247, 0.06);
    stroke: #4dabf7;
    stroke-width: 1;
    stroke-dasharray: 4 3;
    cursor: move;
  }

  /* pointed at in the card's list */
  polygon.module.lit, polygon.footprint.lit {
    fill: rgba(255, 159, 28, 0.25);
    stroke: ${colors.accent};
    stroke-width: 2;
  }

  polygon.module.chosen {
    fill: rgba(77, 171, 247, 0.2);
    stroke: ${colors.strong};
    stroke-width: 2;
    stroke-dasharray: none;
  }

  polygon.module:hover {
    fill: rgba(77, 171, 247, 0.18);
  }

  polygon.footprint {
    fill: transparent;
    stroke: rgba(255, 159, 28, 0.35);
    stroke-width: 0.8;
    cursor: pointer;
  }

  polygon.footprint:hover {
    fill: rgba(255, 159, 28, 0.12);
  }

  polygon.footprint.chosen {
    fill: rgba(255, 159, 28, 0.15);
    stroke: ${colors.accent};
    stroke-width: 1.5;
    cursor: move;
  }

  polygon.ghost {
    fill: rgba(77, 171, 247, 0.25);
    stroke: ${colors.strong};
    stroke-width: 1.5;
    pointer-events: none;
  }

  circle.knob {
    fill: ${colors.accent};
    stroke: ${colors.strong};
    stroke-width: 1;
    cursor: grab;
  }

  circle.key {
    fill: rgba(30, 30, 30, 0.6);
    stroke: ${colors.accent};
    stroke-width: 1.5;
    cursor: pointer;
  }

  circle.key.member {
    fill: ${colors.accent};
  }

  rect.catcher {
    fill: transparent;
    pointer-events: all;
    cursor: crosshair;
  }

  g.remove {
    cursor: pointer;
  }

  g.remove circle {
    fill: ${colors.danger};
  }

  g.remove:hover circle {
    fill: #d64545;
  }

  g.remove text {
    fill: ${colors.strong};
    stroke: none;
    font-size: 11px;
  }

  text {
    fill: #9ccfff;
    font-size: 12px;
    font-family: sans-serif;
    paint-order: stroke;
    stroke: ${colors.field};
    stroke-width: 3px;
    pointer-events: none;
  }
`;

// smaller boxes over bigger ones, so that a part inside another's box can be clicked, and the picked part over them all
const stacked = <T extends { box: Shape }>(list: T[], picked: (part: T) => boolean): T[] =>
    [...list].sort((a, b) => Number(picked(a)) - Number(picked(b)) || area(b.box) - area(a.box));

const PartsOverlay = ({parts}: { parts: PcbParts }): JSX.Element => {
    const t = useT();
    const {active, tab, moving, setMoving, setNote, adding, chosen, setChosen, choosingKeys, chosenModule, setChosenInstance, setFields, hoverOutline, lit, layer, half, points, modules, instances, toScreen, toWorld, onScreen, screenDelta, start, move, drop, place, keyList, toggleKey, ghostFor, outlinePath, knobFor} = parts;
    return (
        <>
            <Layer ref={layer} active={active && !adding?.placing} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => setMoving(null)}>
                {active && tab === 'modules' && stacked(modules, m => m.module === chosenModule).map(({module, box}) => {
                    const shape = onScreen(box);
                    const rect = shape.bounds;
                    const shift = moving?.kind === 'module' && moving.module === module ? screenDelta(moving.delta) : null;
                    const label = shift ? {x: rect.x + shift.x, y: rect.y + shift.y} : rect;
                    return (
                        <g key={module}>
                            <polygon className={`module target${module === chosenModule ? ' chosen' : ''}${module === lit ? ' lit' : ''}`} points={shape.points} data-key={module}
                                     onPointerDown={e => start(e, {kind: 'module', module, start: toWorld(e), delta: {x: 0, y: 0}})}>
                                <title>{t.pcb.moduleBox(module)}</title>
                            </polygon>
                            {shift && <polygon className="ghost" points={shape.points} transform={`translate(${shift.x} ${shift.y})`}/>}
                            <text x={label.x + 3} y={label.y - 4}>{module}</text>
                        </g>
                    );
                })}
                {active && tab === 'footprints' && !choosingKeys && stacked(instances, i => i.name === chosen).map(instance => {
                    const shape = onScreen(instance.box);
                    const ghost = ghostFor(instance);
                    const isChosen = instance.name === chosen;
                    return (
                        <g key={instance.key}>
                            <polygon className={`footprint target${isChosen ? ' chosen' : ''}${instance.name === lit ? ' lit' : ''}`} points={shape.points} data-key={instance.key}
                                  onPointerDown={e => {
                                      setChosenInstance(instance.key);
                                      if (!isChosen) {
                                          e.stopPropagation();
                                          setChosen(instance.name);
                                          setFields({});
                                          setNote(null);
                                          return;
                                      }
                                      start(e, {kind: 'footprint', name: instance.name, instance, start: toWorld(e), delta: {x: 0, y: 0}});
                                  }}>
                                <title>{t.pcb.footprintBox(instance.name, isChosen)}</title>
                            </polygon>
                            {ghost && (() => {
                                const d = screenDelta({x: ghost.dx, y: ghost.dy});
                                return <polygon className="ghost" points={shape.points}
                                                transform={`translate(${d.x} ${d.y}) rotate(${ghost.angle} ${shape.center.x} ${shape.center.y})`}/>;
                            })()}
                        </g>
                    );
                })}
                {active && tab === 'footprints' && knobFor && (() => {
                    const rect = onScreen(knobFor.box).bounds;
                    // the turn is measured around the footprint's middle, in board coordinates
                    const center = knobFor.box.center;
                    const knob = {x: rect.x + rect.w / 2, y: rect.y - 14};
                    return (
                        <circle className="knob target" cx={knob.x} cy={knob.y} r={6}
                                onPointerDown={e => {
                                    const now = toWorld(e);
                                    start(e, {kind: 'turn', name: knobFor.name, instance: knobFor, center,
                                        startAngle: Math.atan2(now.y - center.y, now.x - center.x) * 180 / Math.PI, angle: 0});
                                }}>
                            <title>{t.pcb.knob(knobFor.name)}</title>
                        </circle>
                    );
                })()}
                {active && tab === 'footprints' && choosingKeys && keyList && typeof keyList !== 'string' && Object.entries(points)
                    .filter(([, p]) => !!p.meta?.mirrored === (half === 'mirror'))
                    .map(([keyName, p]) => {
                        const at = toScreen({x: p.x, y: -p.y});
                        const member = keyList.names.includes(keyName.replace(/^mirror_/, ''));
                        return (
                            <circle key={keyName} className={`key target${member ? ' member' : ''}`} cx={at.x} cy={at.y} r={7}
                                    onPointerDown={e => { e.stopPropagation(); toggleKey(keyName); }}>
                                <title>{t.pcb.keyToggle(keyName.replace(/^mirror_/, ''), member)}</title>
                            </circle>
                        );
                    })}
                {moving?.kind === 'turn' && (
                    <text x={onScreen(moving.instance.box).bounds.x} y={onScreen(moving.instance.box).bounds.y - 24}>{`${moving.angle}°`}</text>
                )}
                {active && tab === 'outline' && hoverOutline && half === 'source' && (() => {
                    const path = outlinePath(hoverOutline);
                    return path && <path d={path.d} transform={path.transform} fill="rgba(255, 159, 28, 0.12)" stroke={colors.accent}
                                         strokeWidth={2} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" fillRule="evenodd"/>;
                })()}
                {adding?.placing && <rect className="catcher" x={0} y={0} width="100%" height="100%" onPointerDown={place}/>}
            </Layer>
        </>
    );
};

export default PartsOverlay;
