import { Component, computed, effect, input, signal } from '@angular/core';
import { MANGO_VARIETIES } from '../../data/mango-data';
import { MangoVariety, toBn } from '../../data/mango.models';
import { IconComponent } from '../shared/icon.component';

type FilterKey =
  | 'all'
  | 'gi'
  | 'early'
  | 'mid'
  | 'late'
  | 'baromashi'
  | 'rooftop'
  | 'fiberless';

interface RadarAxis {
  key: keyof MangoVariety['flavor'];
  labelBn: string;
  angleDeg: number;
}

@Component({
  selector: 'app-variety-comparator',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './variety-comparator.component.html',
  styleUrl: './variety-comparator.component.scss',
})
export class VarietyComparatorComponent {
  readonly allVarieties = MANGO_VARIETIES;
  readonly highlightVarietyId = input<string | null>(null);

  readonly activeView = signal<'explore' | 'compare'>('explore');
  readonly activeFilter = signal<FilterKey>('all');
  readonly searchQuery = signal<string>('');
  readonly selectedIds = signal<string[]>(['khirsapat', 'amrapali']);

  readonly compareColors = ['#EA580C', '#165B43', '#2563EB'];

  readonly filters: { key: FilterKey; labelBn: string }[] = [
    { key: 'all', labelBn: 'সব জাত' },
    { key: 'gi', labelBn: 'GI স্বীকৃত' },
    { key: 'early', labelBn: 'আগাম' },
    { key: 'mid', labelBn: 'মধ্য মৌসুম' },
    { key: 'late', labelBn: 'নাবি' },
    { key: 'baromashi', labelBn: 'বারোমাসি' },
    { key: 'rooftop', labelBn: 'ছাদবাগান' },
    { key: 'fiberless', labelBn: 'আঁশবিহীন' },
  ];

  readonly radarAxes: RadarAxis[] = [
    { key: 'sweetness', labelBn: 'মিষ্টতা', angleDeg: -90 },
    { key: 'aroma', labelBn: 'সুঘ্রাণ', angleDeg: -18 },
    { key: 'juiciness', labelBn: 'রসালো ভাব', angleDeg: 54 },
    { key: 'shelfLife', labelBn: 'সংরক্ষণ', angleDeg: 126 },
    { key: 'pulpRatio', labelBn: 'শাঁসের অনুপাত', angleDeg: 198 },
  ];

  readonly radarRings = [2, 4, 6, 8, 10];
  readonly radarCenter = 150;
  readonly radarMaxRadius = 100;

  constructor() {
    effect(() => {
      const id = this.highlightVarietyId();
      if (!id) return;
      const current = this.selectedIds();
      if (!current.includes(id)) {
        const next = current.length >= 3 ? [id, current[0], current[1]] : [id, ...current];
        this.selectedIds.set(next);
      }
      this.activeView.set('compare');
    });
  }

  readonly filteredVarieties = computed<MangoVariety[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const filter = this.activeFilter();

    return this.allVarieties.filter((v) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'gi' && v.isGi) ||
        (filter === 'rooftop' && v.rooftopSuitable) ||
        (filter === 'fiberless' && v.fiberLevel === 'none') ||
        v.season === filter;

      const matchesSearch =
        !q ||
        v.nameBn.toLowerCase().includes(q) ||
        v.nameEn.toLowerCase().includes(q) ||
        v.originLabelBn.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  });

  readonly comparedVarieties = computed<MangoVariety[]>(() => {
    return this.selectedIds()
      .map((id) => this.allVarieties.find((v) => v.id === id))
      .filter((v): v is MangoVariety => Boolean(v));
  });

  toggleCompare(id: string): void {
    const current = this.selectedIds();
    if (current.includes(id)) {
      if (current.length > 1) {
        this.selectedIds.set(current.filter((item) => item !== id));
      }
      return;
    }
    if (current.length >= 3) {
      this.selectedIds.set([...current.slice(1), id]);
    } else {
      this.selectedIds.set([...current, id]);
    }
  }

  isSelected(id: string): boolean {
    return this.selectedIds().includes(id);
  }

  getSelectedColor(id: string): string | null {
    const idx = this.selectedIds().indexOf(id);
    return idx >= 0 ? this.compareColors[idx] : null;
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  getRingPoints(level: number): string {
    const r = (level / 10) * this.radarMaxRadius;
    return this.radarAxes
      .map((axis) => {
        const rad = (axis.angleDeg * Math.PI) / 180;
        const x = this.radarCenter + r * Math.cos(rad);
        const y = this.radarCenter + r * Math.sin(rad);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  getAxisEnd(axis: RadarAxis, extra = 0): { x: number; y: number } {
    const rad = (axis.angleDeg * Math.PI) / 180;
    const r = this.radarMaxRadius + extra;
    return {
      x: this.radarCenter + r * Math.cos(rad),
      y: this.radarCenter + r * Math.sin(rad),
    };
  }

  getVarietyPolygon(variety: MangoVariety): string {
    return this.radarAxes
      .map((axis) => {
        const val = variety.flavor[axis.key];
        const r = (val / 10) * this.radarMaxRadius;
        const rad = (axis.angleDeg * Math.PI) / 180;
        const x = this.radarCenter + r * Math.cos(rad);
        const y = this.radarCenter + r * Math.sin(rad);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  bn(val: number | string): string {
    return toBn(val);
  }
}
