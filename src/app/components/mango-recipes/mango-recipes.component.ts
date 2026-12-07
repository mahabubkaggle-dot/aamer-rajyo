import { Component, computed, output, signal } from '@angular/core';
import {
  MANGO_RECIPES,
  MANGO_STORAGE_METHODS,
  MANGO_VARIETIES,
} from '../../data/mango-data';
import {
  MangoRecipe,
  MangoStorageMethod,
  toBn,
} from '../../data/mango.models';
import { IconComponent } from '../shared/icon.component';
import { LottiePlayerComponent } from '../shared/lottie-player.component';

type StudioView = 'recipes' | 'storage';
type RecipeFilter = 'all' | 'raw' | 'ripe';

@Component({
  selector: 'app-mango-recipes',
  standalone: true,
  imports: [IconComponent, LottiePlayerComponent],
  templateUrl: './mango-recipes.component.html',
  styleUrl: './mango-recipes.component.scss',
})
export class MangoRecipesComponent {
  readonly inspectVariety = output<string>();

  readonly activeView = signal<StudioView>('recipes');
  readonly activeFilter = signal<RecipeFilter>('all');
  readonly selectedRecipeId = signal<string>(MANGO_RECIPES[0].id);
  readonly checkedIngredients = signal<Record<string, boolean>>({});

  readonly storageMethods = MANGO_STORAGE_METHODS;
  readonly selectedStorageId = signal<string>(MANGO_STORAGE_METHODS[0].id);

  readonly filters: { key: RecipeFilter; labelBn: string }[] = [
    { key: 'all', labelBn: 'সব (৬)' },
    { key: 'raw', labelBn: 'কাঁচা আম (৩)' },
    { key: 'ripe', labelBn: 'পাকা আম (৩)' },
  ];

  readonly filteredRecipes = computed<MangoRecipe[]>(() => {
    const f = this.activeFilter();
    if (f === 'all') return MANGO_RECIPES;
    return MANGO_RECIPES.filter((r) => r.mangoStage === f);
  });

  readonly activeRecipe = computed<MangoRecipe>(() => {
    const list = this.filteredRecipes();
    return list.find((r) => r.id === this.selectedRecipeId()) ?? list[0];
  });

  readonly activeVarietyThumb = computed<string>(() => {
    const id = this.activeRecipe().bestVarietyId;
    return (
      MANGO_VARIETIES.find((v) => v.id === id)?.imageUrl ??
      'images/mangoes/khirsapat.jpg'
    );
  });

  readonly activeStorage = computed<MangoStorageMethod>(() => {
    return (
      this.storageMethods.find((m) => m.id === this.selectedStorageId()) ??
      this.storageMethods[0]
    );
  });

  readonly activeStorageThumb = computed<string>(() => {
    const id = this.activeStorage().bestVarietyId;
    return (
      MANGO_VARIETIES.find((v) => v.id === id)?.imageUrl ??
      'images/mangoes/khirsapat.jpg'
    );
  });

  setFilter(f: RecipeFilter): void {
    this.activeFilter.set(f);
    const list = this.filteredRecipes();
    if (list.length > 0 && !list.some((r) => r.id === this.selectedRecipeId())) {
      this.selectedRecipeId.set(list[0].id);
    }
  }

  toggleIngredient(recipeId: string, idx: number): void {
    const key = `${recipeId}-${idx}`;
    const cur = this.checkedIngredients();
    this.checkedIngredients.set({ ...cur, [key]: !cur[key] });
  }

  isIngredientChecked(recipeId: string, idx: number): boolean {
    return Boolean(this.checkedIngredients()[`${recipeId}-${idx}`]);
  }

  bn(val: number | string): string {
    return toBn(val);
  }
}
