import { Component, computed, output, signal } from '@angular/core';
import { MANGO_VARIETIES } from '../../data/mango-data';
import { MangoVariety, toBn } from '../../data/mango.models';
import { IconComponent } from '../shared/icon.component';
import { LottiePlayerComponent } from '../shared/lottie-player.component';

type RadarView = 'radar' | 'timeline';
type RegionOffset = 'rajshahi' | 'satkhira';

interface EvaluatedVariety {
  variety: MangoVariety;
  status: 'authentic' | 'baromashi' | 'early' | 'ended';
  statusLabelBn: string;
  startPct: number;
  widthPct: number;
}

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

function toDayOfYear(month: number, day: number): number {
  const daysBefore = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  return (daysBefore[month - 1] ?? 0) + day;
}

function dayOfYearToMonthDay(doy: number): { month: number; day: number } {
  const monthLengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let rem = Math.max(1, Math.min(365, doy));
  for (let m = 0; m < 12; m++) {
    if (rem <= monthLengths[m]) {
      return { month: m + 1, day: rem };
    }
    rem -= monthLengths[m];
  }
  return { month: 12, day: 31 };
}

@Component({
  selector: 'app-harvest-radar',
  standalone: true,
  imports: [IconComponent, LottiePlayerComponent],
  templateUrl: './harvest-radar.component.html',
  styleUrl: './harvest-radar.component.scss',
})
export class HarvestRadarComponent {
  readonly inspectVariety = output<string>();

  readonly activeView = signal<RadarView>('radar');
  readonly regionOffset = signal<RegionOffset>('rajshahi');

  // Timeline covers May 1 (DOY 121) to Oct 5 (DOY 278) -> 157 days span
  readonly timelineStartDoy = toDayOfYear(5, 1); // 121
  readonly timelineEndDoy = toDayOfYear(10, 5); // 278
  readonly timelineSpan = this.timelineEndDoy - this.timelineStartDoy;

  readonly todayDate = new Date();
  readonly todayDoy = toDayOfYear(
    this.todayDate.getMonth() + 1,
    this.todayDate.getDate()
  );

  // Default to peak mid-June (June 15) if currently off-season, OR allow one-click "আজকের তারিখ"
  // Actually let's default to today's real date so "আজ বাজারে কোন আমটা আসল?" is literally true on load!
  readonly selectedDoy = signal<number>(this.todayDoy);

  readonly datePresets = [
    { labelBn: 'আজকের তারিখ', doy: this.todayDoy, isToday: true },
    { labelBn: '২৫ মে', doy: toDayOfYear(5, 25), isToday: false },
    { labelBn: '১৫ জুন', doy: toDayOfYear(6, 15), isToday: false },
    { labelBn: '৫ জুলাই', doy: toDayOfYear(7, 5), isToday: false },
    { labelBn: '২০ আগস্ট', doy: toDayOfYear(8, 20), isToday: false },
    { labelBn: '১০ সেপ্টেম্বর', doy: toDayOfYear(9, 10), isToday: false },
  ];

  readonly timelineMonths = [
    { labelBn: 'মে', startPct: 0, widthPct: (31 / this.timelineSpan) * 100 },
    { labelBn: 'জুন', startPct: (31 / this.timelineSpan) * 100, widthPct: (30 / this.timelineSpan) * 100 },
    { labelBn: 'জুলাই', startPct: (61 / this.timelineSpan) * 100, widthPct: (31 / this.timelineSpan) * 100 },
    { labelBn: 'আগস্ট', startPct: (92 / this.timelineSpan) * 100, widthPct: (31 / this.timelineSpan) * 100 },
    { labelBn: 'সেপ্টেম্বর', startPct: (123 / this.timelineSpan) * 100, widthPct: (34 / this.timelineSpan) * 100 },
  ];

  readonly isTodaySelected = computed<boolean>(() => this.selectedDoy() === this.todayDoy);

  readonly selectedDateLabelBn = computed<string>(() => {
    const { month, day } = dayOfYearToMonthDay(this.selectedDoy());
    return `${toBn(day)} ${BN_MONTHS[month - 1]}`;
  });

  readonly sliderDoyValue = computed<number>(() => {
    return Math.max(this.timelineStartDoy, Math.min(this.timelineEndDoy, this.selectedDoy()));
  });

  readonly selectedMarkerPct = computed<number | null>(() => {
    const doy = this.selectedDoy();
    if (doy < this.timelineStartDoy || doy > this.timelineEndDoy) return null;
    return ((doy - this.timelineStartDoy) / this.timelineSpan) * 100;
  });

  readonly evaluatedVarieties = computed<EvaluatedVariety[]>(() => {
    const doy = this.selectedDoy();
    const shift = this.regionOffset() === 'satkhira' ? -14 : 0;

    return MANGO_VARIETIES.map((v) => {
      if (v.season === 'baromashi' || v.harvestStartMonth === 0) {
        return {
          variety: v,
          status: 'baromashi',
          statusLabelBn: 'বারোমাসি (সারা বছর)',
          startPct: 0,
          widthPct: 100,
        };
      }

      const startDoy = toDayOfYear(v.harvestStartMonth, v.harvestStartDay) + shift;
      const endDoy = toDayOfYear(v.harvestEndMonth, v.harvestEndDay) + shift;

      const clampedStart = Math.max(this.timelineStartDoy, startDoy);
      const clampedEnd = Math.min(this.timelineEndDoy, endDoy);
      const startPct = ((clampedStart - this.timelineStartDoy) / this.timelineSpan) * 100;
      const widthPct = Math.max(4, ((clampedEnd - clampedStart) / this.timelineSpan) * 100);

      if (doy >= startDoy && doy <= endDoy) {
        return {
          variety: v,
          status: 'authentic',
          statusLabelBn: 'এখন আসল ও পরিপক্ব',
          startPct,
          widthPct,
        };
      }

      if (doy < startDoy) {
        return {
          variety: v,
          status: 'early',
          statusLabelBn: 'এখনো সময় হয়নি (কার্বাইড ঝুঁকি)',
          startPct,
          widthPct,
        };
      }

      return {
        variety: v,
        status: 'ended',
        statusLabelBn: 'মৌসুম শেষ',
        startPct,
        widthPct,
      };
    });
  });

  readonly authenticNow = computed<EvaluatedVariety[]>(() =>
    this.evaluatedVarieties().filter((e) => e.status === 'authentic')
  );

  readonly baromashiList = computed<EvaluatedVariety[]>(() =>
    this.evaluatedVarieties().filter((e) => e.status === 'baromashi')
  );

  readonly offSeasonCaution = computed<EvaluatedVariety[]>(() =>
    this.evaluatedVarieties().filter((e) => e.status === 'early' || e.status === 'ended')
  );

  readonly seasonalTimelineRows = computed<EvaluatedVariety[]>(() =>
    this.evaluatedVarieties()
      .filter((e) => e.status !== 'baromashi')
      .sort((a, b) => a.startPct - b.startPct)
  );

  readonly marketVerdictBn = computed<string>(() => {
    const authCount = this.authenticNow().length;
    const dateLabel = this.selectedDateLabelBn();
    if (authCount > 0) {
      return `${dateLabel} তারিখে বাজারে ${toBn(authCount)}টি মৌসুমি জাত প্রাকৃতিকভাবে পরিপক্ব এবং ${toBn(this.baromashiList().length)}টি বারোমাসি জাত পাওয়া যাবে।`;
    }
    return `${dateLabel} তারিখে মূল গ্রীষ্মকালীন মৌসুম নয় — এখন বাজারে শুধু বারোমাসি আম (কাটিমন ও বারি আম-১১) প্রাকৃতিকভাবে আসল; মৌসুমি আম দেখলে সতর্ক থাকুন।`;
  });

  onSliderInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.selectedDoy.set(Number(target.value));
  }

  bn(val: number | string): string {
    return toBn(val);
  }
}
