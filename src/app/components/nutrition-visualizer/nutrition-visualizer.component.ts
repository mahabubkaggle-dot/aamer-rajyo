import { Component, computed, signal } from '@angular/core';
import {
  CARBIDE_SAFETY_SIGNS,
  HEALTH_PERSONAS,
  MANGO_FORM_COMPARISONS,
  NUTRITION_PROFILES,
} from '../../data/mango-data';
import { HealthPersonaAdvice, MangoNutritionState, toBn } from '../../data/mango.models';
import { IconComponent } from '../shared/icon.component';
import { LottiePlayerComponent } from '../shared/lottie-player.component';

@Component({
  selector: 'app-nutrition-visualizer',
  standalone: true,
  imports: [IconComponent, LottiePlayerComponent],
  templateUrl: './nutrition-visualizer.component.html',
  styleUrl: './nutrition-visualizer.component.scss',
})
export class NutritionVisualizerComponent {
  readonly activeView = signal<'overview' | 'advisor' | 'compare' | 'safety'>('overview');
  readonly stage = signal<'ripe' | 'raw'>('ripe');
  readonly grams = signal<number>(165);
  readonly nutrientFilter = signal<'all' | 'vitamin' | 'mineral'>('all');
  readonly selectedPersonaId = signal<string>('general');
  readonly comparisonTab = signal<'rawVsRipe' | 'forms'>('rawVsRipe');

  readonly views: { id: 'overview' | 'advisor' | 'compare' | 'safety'; labelBn: string }[] = [
    { id: 'overview', labelBn: 'পুষ্টি ও ক্যালরি' },
    { id: 'advisor', labelBn: 'স্বাস্থ্য উপদেষ্টা' },
    { id: 'compare', labelBn: 'তুলনা' },
    { id: 'safety', labelBn: 'নিরাপদ আম' },
  ];

  readonly personas = HEALTH_PERSONAS;
  readonly formComparisons = MANGO_FORM_COMPARISONS;
  readonly safetySigns = CARBIDE_SAFETY_SIGNS;

  readonly presets = [
    { grams: 100, labelBn: '১০০ গ্রাম', tagBn: 'ডায়াবেটিক নিরাপদ' },
    { grams: 165, labelBn: '১ কাপ (১৬৫ গ্রা.)', tagBn: 'স্ট্যান্ডার্ড' },
    { grams: 250, labelBn: '১টি মাঝারি আম', tagBn: '২৫০ গ্রাম' },
    { grams: 500, labelBn: '১টি বড় ফজলি', tagBn: '৫০০ গ্রাম' },
  ];

  readonly activePersona = computed<HealthPersonaAdvice>(() => {
    return (
      this.personas.find((p) => p.id === this.selectedPersonaId()) ?? this.personas[0]
    );
  });

  readonly profile = computed<MangoNutritionState>(() => {
    return NUTRITION_PROFILES[this.stage()];
  });

  readonly scaleFactor = computed<number>(() => this.grams() / 100);

  readonly scaledCalories = computed<number>(() =>
    Math.round(this.profile().caloriesPer100g * this.scaleFactor())
  );

  readonly scaledWaterGrams = computed<number>(() =>
    Math.round(this.profile().waterPercent * this.scaleFactor())
  );

  readonly scaledCarbs = computed<string>(() =>
    (this.profile().carbsPer100g * this.scaleFactor()).toFixed(1)
  );

  readonly scaledSugar = computed<string>(() =>
    (this.profile().sugarPer100g * this.scaleFactor()).toFixed(1)
  );

  readonly scaledFiber = computed<string>(() =>
    (this.profile().fiberPer100g * this.scaleFactor()).toFixed(1)
  );

  readonly scaledProtein = computed<string>(() =>
    (this.profile().proteinPer100g * this.scaleFactor()).toFixed(1)
  );

  readonly scaledGlycemicLoad = computed<number>(() =>
    Number((this.profile().glycemicLoadPer100g * this.scaleFactor()).toFixed(1))
  );

  readonly glStatus = computed<{
    labelBn: string;
    level: 'low' | 'medium' | 'high';
    percent: number;
  }>(() => {
    const gl = this.scaledGlycemicLoad();
    const percent = Math.min(97, Math.max(3, (gl / 28) * 100));
    if (gl <= 10) {
      return { labelBn: 'নিম্ন গ্লাইসেমিক লোড (নিরাপদ)', level: 'low', percent };
    }
    if (gl <= 19) {
      return { labelBn: 'মাঝারি গ্লাইসেমিক লোড (পরিমিত)', level: 'medium', percent };
    }
    return { labelBn: 'উচ্চ গ্লাইসেমিক লোড (পরিমাণ কমান)', level: 'high', percent };
  });

  readonly scaledNutrients = computed(() => {
    const factor = this.scaleFactor();
    const filter = this.nutrientFilter();
    return this.profile()
      .nutrients.filter((n) => filter === 'all' || n.category === filter)
      .map((n) => {
        const scaledVal = n.per100g * factor;
        const formattedVal =
          scaledVal >= 10 ? Math.round(scaledVal).toString() : scaledVal.toFixed(2);
        const scaledDv = Math.round(n.dailyValuePercent * factor);
        return {
          ...n,
          formattedVal,
          scaledDv,
          barWidth: Math.min(100, scaledDv),
        };
      });
  });

  readonly rawVsRipeComparison = [
    {
      labelBn: 'ক্যালরি (প্রতি ১০০ গ্রা.)',
      rawVal: '৪৫ কি.ক্যা.',
      ripeVal: '৬০ কি.ক্যা.',
      rawPct: 75,
      ripePct: 100,
    },
    {
      labelBn: 'প্রাকৃতিক চিনি',
      rawVal: '৩.৫ গ্রাম',
      ripeVal: '১৩.৭ গ্রাম',
      rawPct: 26,
      ripePct: 100,
    },
    {
      labelBn: 'ভিটামিন সি',
      rawVal: '৫২.০ মিগ্রা',
      ripeVal: '৩৬.৪ মিগ্রা',
      rawPct: 100,
      ripePct: 70,
    },
    {
      labelBn: 'ভিটামিন এ (বিটা-ক্যারোটিন)',
      rawVal: '১৮ মাইক্রোগ্রাম',
      ripeVal: '৫৪ মাইক্রোগ্রাম',
      rawPct: 33,
      ripePct: 100,
    },
    {
      labelBn: 'ডায়েটারি ফাইবার',
      rawVal: '২.১ গ্রাম',
      ripeVal: '১.৬ গ্রাম',
      rawPct: 100,
      ripePct: 76,
    },
    {
      labelBn: 'গ্লাইসেমিক ইনডেক্স (GI)',
      rawVal: '৪৫ (নিম্ন)',
      ripeVal: '৫৬ (মাঝারি)',
      rawPct: 75,
      ripePct: 93,
    },
  ];

  readonly ringCircumference = 339.3;

  readonly calorieRingDash = computed<number>(() => {
    const ratio = Math.min(1, this.scaledCalories() / 300);
    return this.ringCircumference * (1 - ratio);
  });

  onGramsSlider(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.grams.set(Number(target.value));
  }

  applyPersonaRecommendation(): void {
    const p = this.activePersona();
    this.stage.set(p.recommendedStage);
    this.grams.set(p.recommendedGrams);
    this.activeView.set('overview');
  }

  bn(val: number | string): string {
    return toBn(val);
  }
}
