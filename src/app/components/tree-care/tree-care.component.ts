import { Component, computed, signal } from '@angular/core';
import {
  CARE_CALENDAR_PERIODS,
  FERTILIZER_AGE_DOSES,
  MANGO_PESTS_DISEASES,
} from '../../data/mango-data';
import {
  AffectedPart,
  CareCalendarPeriod,
  FertilizerAgeDose,
  MangoPestDisease,
  toBn,
} from '../../data/mango.models';
import { IconComponent } from '../shared/icon.component';
import { LottiePlayerComponent } from '../shared/lottie-player.component';

type CareView = 'fertilizer' | 'doctor' | 'calendar';
type SplitMode = 'annual' | 'split1' | 'split2';

@Component({
  selector: 'app-tree-care',
  standalone: true,
  imports: [IconComponent, LottiePlayerComponent],
  templateUrl: './tree-care.component.html',
  styleUrl: './tree-care.component.scss',
})
export class TreeCareComponent {
  readonly activeView = signal<CareView>('fertilizer');

  readonly views: { id: CareView; labelBn: string }[] = [
    { id: 'fertilizer', labelBn: 'সার ক্যালকুলেটর' },
    { id: 'doctor', labelBn: 'রোগ-পোকা নির্ণয়কারী' },
    { id: 'calendar', labelBn: '১২ মাসের পরিচর্যা' },
  ];

  // --- View 1: Fertilizer Calculator ---
  readonly ageDoses = FERTILIZER_AGE_DOSES;
  readonly locationMode = signal<'ground' | 'rooftop'>('ground');
  readonly selectedAgeId = signal<string>('5-7');
  readonly treeCount = signal<number>(1);
  readonly splitMode = signal<SplitMode>('annual');

  readonly selectedAgeDose = computed<FertilizerAgeDose>(() => {
    return (
      this.ageDoses.find((d) => d.id === this.selectedAgeId()) ?? this.ageDoses[3]
    );
  });

  readonly calculatedFertilizers = computed(() => {
    const base = this.selectedAgeDose();
    const count = this.treeCount();
    const isRooftop = this.locationMode() === 'rooftop';
    const scale = (isRooftop ? 0.25 : 1) * count;
    const split = this.splitMode();

    const fHalf = split === 'annual' ? 1 : 0.5;
    const fSecondOnly = split === 'split1' ? 0 : 1;

    const formatG = (grams: number): string => {
      const rounded = Math.round(grams);
      if (rounded === 0) return '০ গ্রাম';
      if (rounded >= 1000) {
        return `${toBn((rounded / 1000).toFixed(2))} কেজি`;
      }
      return `${toBn(rounded)} গ্রাম`;
    };

    const formatKg = (kg: number): string => {
      if (kg === 0) return '০ কেজি';
      const val = Number(kg.toFixed(1));
      return `${toBn(val)} কেজি`;
    };

    return [
      {
        nameBn: isRooftop ? 'ভার্মিকম্পোস্ট / পচা গোবর' : 'পচা গোবর / জৈব সার',
        amountBn: formatKg(base.cowdungKg * scale * fSecondOnly),
        active: fSecondOnly > 0,
        roleBn: 'মাটির উর্বরতা ও অণুজীব বৃদ্ধি করে',
      },
      {
        nameBn: 'ইউরিয়া (নাইট্রোজেন)',
        amountBn: formatG(base.ureaG * scale * fHalf),
        active: true,
        roleBn: 'নতুন ডালপালা ও পাতার বৃদ্ধি ঘটায়',
      },
      {
        nameBn: 'টিএসপি (ফসফরাস)',
        amountBn: formatG(base.tspG * scale * fSecondOnly),
        active: fSecondOnly > 0,
        roleBn: 'শিকড় মজবুত ও মুকুল গঠনে সহায়ক',
      },
      {
        nameBn: 'এমওপি (পটাশ)',
        amountBn: formatG(base.mopG * scale * fHalf),
        active: true,
        roleBn: 'আমের মিষ্টতা, রঙ ও রোগ প্রতিরোধ বাড়ায়',
      },
      {
        nameBn: 'জিপসাম (সালফার ও ক্যালসিয়াম)',
        amountBn: formatG(base.gypsumG * scale * fSecondOnly),
        active: fSecondOnly > 0,
        roleBn: 'ফলের খোসা মজবুত ও পুষ্টি শোষণ বাড়ায়',
      },
      {
        nameBn: 'জিংক সালফেট',
        amountBn: formatG(base.zincG * scale * fSecondOnly),
        active: fSecondOnly > 0,
        roleBn: 'পাতা ছোট হওয়া রোধ ও ফল সেট বাড়ায়',
      },
      {
        nameBn: 'বোরিক এসিড (বোরন)',
        amountBn: formatG(base.boronG * scale * fSecondOnly),
        active: fSecondOnly > 0,
        roleBn: 'আম ফেটে যাওয়া ও ভেতরে কালো দাগ রোধ করে',
      },
    ];
  });

  // --- View 2: Pest & Disease Doctor ---
  readonly partFilters: { key: AffectedPart; labelBn: string }[] = [
    { key: 'all', labelBn: 'সব সমস্যা (৬)' },
    { key: 'flower', labelBn: 'মুকুল ও ফুল' },
    { key: 'leaf', labelBn: 'পাতা ও ডাল' },
    { key: 'fruit', labelBn: 'ফল (আম)' },
    { key: 'trunk', labelBn: 'কাণ্ড' },
  ];
  readonly selectedPart = signal<AffectedPart>('all');
  readonly selectedPestId = signal<string>('hopper');

  readonly filteredPests = computed<MangoPestDisease[]>(() => {
    const part = this.selectedPart();
    if (part === 'all') return MANGO_PESTS_DISEASES;
    return MANGO_PESTS_DISEASES.filter((p) => p.affectedParts.includes(part));
  });

  readonly activePest = computed<MangoPestDisease>(() => {
    const list = this.filteredPests();
    return list.find((p) => p.id === this.selectedPestId()) ?? list[0];
  });

  // --- View 3: 12-Month Care Calendar ---
  readonly calendarPeriods = CARE_CALENDAR_PERIODS;
  readonly currentMonthIndex = new Date().getMonth();
  readonly currentPeriodId =
    CARE_CALENDAR_PERIODS.find((p) => p.monthIndices.includes(this.currentMonthIndex))
      ?.id ?? CARE_CALENDAR_PERIODS[0].id;

  readonly selectedPeriodId = signal<string>(this.currentPeriodId);
  readonly completedTasks = signal<Record<string, boolean>>({});

  readonly activePeriod = computed<CareCalendarPeriod>(() => {
    return (
      this.calendarPeriods.find((p) => p.id === this.selectedPeriodId()) ??
      this.calendarPeriods[0]
    );
  });

  adjustTreeCount(delta: number): void {
    const next = Math.max(1, Math.min(50, this.treeCount() + delta));
    this.treeCount.set(next);
  }

  selectPartFilter(part: AffectedPart): void {
    this.selectedPart.set(part);
    const list = this.filteredPests();
    if (list.length > 0 && !list.some((p) => p.id === this.selectedPestId())) {
      this.selectedPestId.set(list[0].id);
    }
  }

  toggleTask(periodId: string, idx: number): void {
    const key = `${periodId}-${idx}`;
    const current = this.completedTasks();
    this.completedTasks.set({ ...current, [key]: !current[key] });
  }

  isTaskDone(periodId: string, idx: number): boolean {
    return Boolean(this.completedTasks()[`${periodId}-${idx}`]);
  }

  bn(val: number | string): string {
    return toBn(val);
  }
}
