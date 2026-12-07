import { Component, signal } from '@angular/core';
import { MangoMapComponent } from './components/mango-map/mango-map.component';
import { VarietyComparatorComponent } from './components/variety-comparator/variety-comparator.component';
import { NutritionVisualizerComponent } from './components/nutrition-visualizer/nutrition-visualizer.component';
import { TreeCareComponent } from './components/tree-care/tree-care.component';
import { HarvestRadarComponent } from './components/harvest-radar/harvest-radar.component';
import { MangoRecipesComponent } from './components/mango-recipes/mango-recipes.component';
import { IconComponent, IconName } from './components/shared/icon.component';
import { LottiePlayerComponent } from './components/shared/lottie-player.component';

type AppTab = 'map' | 'compare' | 'nutrition' | 'care' | 'radar' | 'recipes';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    MangoMapComponent,
    VarietyComparatorComponent,
    NutritionVisualizerComponent,
    TreeCareComponent,
    HarvestRadarComponent,
    MangoRecipesComponent,
    IconComponent,
    LottiePlayerComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly activeTab = signal<AppTab>('map');
  readonly highlightedVarietyId = signal<string | null>(null);

  readonly tabs: { id: AppTab; icon: IconName; labelBn: string }[] = [
    { id: 'map', icon: 'map', labelBn: 'আম ম্যাপ' },
    { id: 'compare', icon: 'compare', labelBn: 'জাত তুলনা' },
    { id: 'nutrition', icon: 'nutrition', labelBn: 'পুষ্টিগুণ' },
    { id: 'care', icon: 'sprout', labelBn: 'পরিচর্যা' },
    { id: 'radar', icon: 'calendar', labelBn: 'ক্যালেন্ডার' },
    { id: 'recipes', icon: 'utensils', labelBn: 'রেসিপি ও সংরক্ষণ' },
  ];

  setTab(tab: AppTab): void {
    this.activeTab.set(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onInspectVarietyFromMap(varietyId: string): void {
    this.highlightedVarietyId.set(varietyId);
    this.setTab('compare');
  }
}
