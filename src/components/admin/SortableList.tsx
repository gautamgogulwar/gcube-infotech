"use client";

import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReactNode } from "react";
import type { Product } from "@/lib/types";
import { IconArrowDown, IconArrowUp, IconGrip, IconToBottom, IconToTop } from "@/components/Icons";

type Props = {
  items: Product[];
  onReorder: (next: Product[]) => void;
  label: string;
  describe: (p: Product) => string;
  extra?: (p: Product) => ReactNode;
};

/** Drag-and-drop list (mouse, touch and keyboard: focus the handle, Space, arrows, Space). Up/down buttons as a fallback. */
export function SortableList({ items, onReorder, label, describe, extra }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    onReorder(arrayMove(items, from, to));
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(items.findIndex((p) => p.id === active.id), items.findIndex((p) => p.id === over.id));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Picked up ${name(items, active.id)}.`,
          onDragOver: ({ active, over }) => (over ? `${name(items, active.id)} is over position ${items.findIndex((p) => p.id === over.id) + 1}.` : ""),
          onDragEnd: ({ active, over }) => (over ? `${name(items, active.id)} dropped at position ${items.findIndex((p) => p.id === over.id) + 1}.` : ""),
          onDragCancel: ({ active }) => `Moving ${name(items, active.id)} cancelled.`,
        },
      }}
    >
      <SortableContext items={items.map((p) => p.id)} strategy={verticalListSortingStrategy}>
        <ol className="sort-list" aria-label={label}>
          {items.map((p, i) => (
            <Row key={p.id} p={p} i={i} n={items.length} move={move} describe={describe} extra={extra} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

const name = (items: Product[], id: string | number) => {
  const p = items.find((x) => x.id === id);
  return p ? `${p.brand} ${p.model}` : "item";
};

function Row({
  p, i, n, move, describe, extra,
}: { p: Product; i: number; n: number; move: (a: number, b: number) => void; describe: (p: Product) => string; extra?: (p: Product) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: p.id });
  const title = `${p.brand} ${p.model}`;
  return (
    <li
      ref={setNodeRef}
      className={`sort-item${isDragging ? " dragging" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button ref={setActivatorNodeRef} className="sort-handle" {...attributes} {...listeners} aria-label={`Drag to reorder ${title}`}>
        <IconGrip />
      </button>
      <span className="sort-pos">{i + 1}</span>
      {p.images[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="thumb" src={p.images[0].thumbUrl || p.images[0].url} alt="" loading="lazy" draggable={false} />
      ) : (
        <span className="thumb" />
      )}
      <div className="meta">
        <b>{title}</b>
        <span>{describe(p)}</span>
      </div>
      <div className="sort-extra">{extra?.(p)}</div>
      <div className="move">
        <button type="button" onClick={() => move(i, 0)} disabled={i === 0} aria-label={`Move ${title} to the top`} title="Move to top"><IconToTop /></button>
        <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${title} up`} title="Move up"><IconArrowUp /></button>
        <button type="button" onClick={() => move(i, i + 1)} disabled={i === n - 1} aria-label={`Move ${title} down`} title="Move down"><IconArrowDown /></button>
        <button type="button" onClick={() => move(i, n - 1)} disabled={i === n - 1} aria-label={`Move ${title} to the bottom`} title="Move to bottom"><IconToBottom /></button>
      </div>
    </li>
  );
}
