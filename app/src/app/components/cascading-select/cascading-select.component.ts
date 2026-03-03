import { CommonModule } from '@angular/common';
import {
  Component, ElementRef, EventEmitter, HostListener,
  Input, Output, computed, signal
} from '@angular/core';

export interface CascadingItem {
  label: string;
  value?: string | number | Record<string, any> | null;
  children?: CascadingItem[];
  disabled?: boolean;
  icon?: string;
}

@Component({
  selector: 'app-cascading-select',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cascading-select.component.html',
})
export class CascadingSelectComponent {
  /*** Inputs ***/
  private _items = signal<CascadingItem[]>([]);
  @Input({ required: true }) set items(value: CascadingItem[]) {
    this._items.set(value ?? []);
  }
  readonly itemsSig = this._items.asReadonly();

  @Input() placeholder = 'Seleccionar…';
  @Input() panelOffset = 320;
  private _selected = signal<CascadingItem | null>(null);
  @Input() set selected(value: CascadingItem | null) {
    this._selected.set(value ?? null);
  }
  readonly selectedSig = this._selected.asReadonly();
  @Output() selectedChange = new EventEmitter<CascadingItem | null>();

  @Output() select = new EventEmitter<CascadingItem>();
  open = signal(false);
  path = signal<number[]>([]); 
  topOffsets = signal<number[]>([]);
  overlayPos = signal<{ left: number; top: number }>({ left: 0, top: 0 });
  panels = computed<CascadingItem[][]>(() => {
    const resultPanels: CascadingItem[][] = [];
    let levelItems: CascadingItem[] | undefined = this.itemsSig();

    const currentPath = this.path();
    for (let i = 0; i < currentPath.length; i++) {
      const indexAtLevel: number = currentPath[i];
      const nodeAtLevel: CascadingItem | undefined = levelItems?.[indexAtLevel];
      const childItems: CascadingItem[] = nodeAtLevel?.children ?? [];

      if (childItems.length === 0) break; 
      resultPanels.push(childItems);
      levelItems = childItems;
    }
    return resultPanels;
  });

  constructor(private el: ElementRef<HTMLElement>) { }

  toggle(evt?: Event) {
    if (evt) evt.stopPropagation();
    const willOpen = !this.open();
    this.open.set(willOpen);
    if (willOpen) {
      try {
        const trigger = this.el.nativeElement.querySelector('.trigger') as HTMLElement | null;
        if (trigger) {
          const rect = trigger.getBoundingClientRect();
          this.overlayPos.set({ left: Math.round(rect.left + window.scrollX), top: Math.round(rect.bottom + 8 + window.scrollY) });
        }
      } catch {}
    } else {
      this.resetPath();
    }
  }

  onHover(level: number, index: number, ev?: MouseEvent) {
    const nextPath = this.path().slice(0, level);
    nextPath[level] = index;
    this.path.set(nextPath);

    try {
      const container: HTMLElement | null = this.el.nativeElement.querySelector('.panels');
      const targetEl = (ev?.currentTarget as HTMLElement) || (ev?.target as HTMLElement)?.closest('li');
      if (container && targetEl) {
        const containerRect = container.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const offset = Math.max(0, targetRect.top - containerRect.top);
        const nextOffsets = this.topOffsets().slice(0, level + 1);
        nextOffsets[level] = offset;
        this.topOffsets.set(nextOffsets);
      }
    } catch { }
  }

  getLeft(level: number): number {
    try {
      const container: HTMLElement | null = this.el.nativeElement.querySelector('.panels');
      const rootPanel: HTMLElement | null = container?.querySelector('.panel.root') as HTMLElement | null;
      const rootWidth = rootPanel?.offsetWidth ?? 280; 
      const gap = 0;
      return (rootWidth - 1) + gap + (level * this.panelOffset); 
    } catch {
      return (level + 1) * this.panelOffset;
    }
  }

  onSelect(item: CascadingItem) {
    if (item.disabled) return;
    this._selected.set(item);
    this.selectedChange.emit(item);
    this.select.emit(item);
    this.close();
  }

  resetPath() { this.path.set([]); this.topOffsets.set([]); }
  close() { this.open.set(false); this.resetPath(); }
  @HostListener('document:click', ['$event'])
  onDocClick(ev: MouseEvent) {
    const root = this.el.nativeElement;
    if (!root.contains(ev.target as Node)) this.close();
  }
}
