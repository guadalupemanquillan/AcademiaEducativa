import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-paginator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="d-flex justify-content-between align-items-center">
      <div class="d-flex align-items-center gap-3">
        <div class="small text-muted">
          Página {{ page }} de {{ totalPages }} — Total: {{ total | number }}
        </div>
        <div *ngIf="pageSizeOptions?.length" class="d-inline-flex align-items-center gap-2">
          <label class="form-label mb-0 small d-flex align-items-center">Por página</label>
          <select class="form-select form-select-sm no-caret-select" [ngModel]="limit" (ngModelChange)="onLimitChange($event)">
            <option *ngFor="let size of pageSizeOptions" [value]="size">{{ size }}</option>
          </select>
        </div>
      </div>
      <div class="btn-group">
        <button type="button" class="btn btn-outline-secondary btn-sm" (click)="prev()" [disabled]="page <= 1">Anterior</button>
        <button type="button" class="btn btn-outline-secondary btn-sm" (click)="next()" [disabled]="page >= totalPages">Siguiente</button>
      </div>
    </div>
  `
  ,
  styles: [
    `
      /* Remove native dropdown icon and avoid overlap */
      .no-caret-select {
        -webkit-appearance: none;
        -moz-appearance: none;
        appearance: none;
        background-image: none !important;
        padding-right: .5rem; /* ensure text doesn't clash with hidden caret area */
        min-width: 4.5rem; /* keeps number readable on Windows */
        width: auto;
      }
    `
  ]
})
export class PaginatorComponent {
  @Input() page = 1;
  @Input() limit = 10;
  @Input() total = 0;
  @Input() pageSizeOptions: number[] = [10, 20, 50];

  @Output() pageChange = new EventEmitter<number>();
  @Output() limitChange = new EventEmitter<number>();

  get totalPages(): number {
    const pages = Math.ceil((this.total || 0) / (this.limit || 1));
    return pages > 0 ? pages : 1;
  }

  prev(): void {
    if (this.page > 1) {
      this.pageChange.emit(this.page - 1);
    }
  }

  next(): void {
    if (this.page < this.totalPages) {
      this.pageChange.emit(this.page + 1);
    }
  }

  onLimitChange(size: any): void {
    const parsed = Number(size) || this.limit;
    this.limitChange.emit(parsed);
  }
}


