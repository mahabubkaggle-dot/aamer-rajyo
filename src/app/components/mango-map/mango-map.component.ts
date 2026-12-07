import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  output,
  signal,
} from '@angular/core';
import * as L from 'leaflet';
import { MANGO_REGIONS, MANGO_VARIETIES } from '../../data/mango-data';
import { MangoRegion, MangoVariety, toBn } from '../../data/mango.models';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-mango-map',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './mango-map.component.html',
  styleUrl: './mango-map.component.scss',
})
export class MangoMapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('leafletMap', { static: true }) mapContainer!: ElementRef<HTMLDivElement>;

  readonly regions = MANGO_REGIONS;
  readonly selectedRegionId = signal<string>('chapainawabganj');
  readonly inspectorTab = signal<'varieties' | 'info'>('varieties');
  readonly mapStyle = signal<'street' | 'satellite'>('street');
  readonly isZoomedIn = signal<boolean>(false);

  readonly inspectVariety = output<string>();

  private map: L.Map | null = null;
  private tileLayer: L.TileLayer | null = null;
  private maskLayer: L.Polygon | null = null;
  private countryBorderLayer: L.GeoJSON | null = null;
  private districtsLayer: L.GeoJSON | null = null;
  private calloutGroup: L.LayerGroup | null = null;
  private markers = new Map<string, L.Marker>();
  private anchorDots = new Map<string, L.CircleMarker>();
  private leaderLines = new Map<string, L.Polyline>();
  private districtToRegion = new Map<string, MangoRegion>();

  private readonly bangladeshBounds = L.latLngBounds([
    [20.68, 87.35],
    [26.62, 92.75],
  ]);
  private readonly fitOptions: L.FitBoundsOptions = {
    paddingTopLeft: [22, 34],
    paddingBottomRight: [20, 22],
  };
  private overviewZoom = 7;

  readonly selectedRegion = computed<MangoRegion>(() => {
    return (
      this.regions.find((r) => r.id === this.selectedRegionId()) ?? this.regions[0]
    );
  });

  readonly regionVarieties = computed<MangoVariety[]>(() => {
    const ids = new Set(this.selectedRegion().varietyIds);
    return MANGO_VARIETIES.filter((v) => ids.has(v.id));
  });

  constructor() {
    this.regions.forEach((region) => {
      region.districtNames.forEach((dName) => {
        this.districtToRegion.set(dName.toLowerCase(), region);
      });
    });
  }

  ngAfterViewInit(): void {
    this.initLeafletMap();
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  private initLeafletMap(): void {
    this.map = L.map(this.mapContainer.nativeElement, {
      zoomSnap: 0.1,
      zoomControl: false,
      minZoom: 6,
      maxZoom: 13,
      scrollWheelZoom: true,
    });

    this.map.fitBounds(this.bangladeshBounds, this.fitOptions);
    this.overviewZoom = this.map.getZoom();

    this.map.on('zoomend', () => {
      this.syncCalloutVisibility();
    });

    this.applyTileLayer('street');
    this.loadBangladeshGeoJson();
    this.renderRegionCallouts();
  }

  private syncCalloutVisibility(): void {
    if (!this.map || !this.calloutGroup) return;
    const zoomed = this.map.getZoom() > this.overviewZoom + 0.45;
    this.isZoomedIn.set(zoomed);

    if (zoomed && this.map.hasLayer(this.calloutGroup)) {
      this.map.removeLayer(this.calloutGroup);
    } else if (!zoomed && !this.map.hasLayer(this.calloutGroup)) {
      this.calloutGroup.addTo(this.map);
    }
  }

  private applyTileLayer(style: 'street' | 'satellite'): void {
    if (!this.map) return;

    if (this.tileLayer) {
      this.map.removeLayer(this.tileLayer);
    }

    if (style === 'street') {
      this.tileLayer = L.tileLayer(
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: '&copy; OpenStreetMap',
          maxZoom: 19,
        }
      );
    } else {
      this.tileLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 18,
        }
      );
    }

    this.tileLayer.addTo(this.map);

    if (this.maskLayer) {
      this.maskLayer.setStyle({
        fillOpacity: style === 'street' ? 0.14 : 0.34,
      });
    }
  }

  private buildRegionTooltipHtml(region: MangoRegion): string {
    const ids = new Set(region.varietyIds);
    const varieties = MANGO_VARIETIES.filter((v) => ids.has(v.id));
    const chips = varieties
      .map(
        (v) =>
          `<span class="tt-mango">${v.nameBn}${v.isGi ? ' <em>GI</em>' : ''}</span>`
      )
      .join('');

    return `
      <div class="tt-box">
        <div class="tt-head">
          <strong>${region.nameBn}</strong>
          <span class="tt-count">${toBn(varieties.length)}টি প্রধান আম</span>
        </div>
        <div class="tt-list">${chips}</div>
      </div>
    `;
  }

  private async loadBangladeshGeoJson(): Promise<void> {
    if (!this.map) return;

    try {
      const [countryRes, districtsRes] = await Promise.all([
        fetch('data/bd-country.geojson'),
        fetch('data/bd-districts.geojson'),
      ]);

      if (!this.map) return;

      const countryGeo = await countryRes.json();
      const districtsGeo = await districtsRes.json();

      // 1. Spotlight Mask outside Bangladesh
      const holes: L.LatLngExpression[][] = [];
      for (const feature of countryGeo.features ?? []) {
        const geom = feature.geometry;
        if (geom?.type === 'Polygon') {
          holes.push(geom.coordinates[0].map((c: number[]) => [c[1], c[0]]));
        } else if (geom?.type === 'MultiPolygon') {
          for (const poly of geom.coordinates) {
            holes.push(poly[0].map((c: number[]) => [c[1], c[0]]));
          }
        }
      }

      const worldBounds: L.LatLngExpression[] = [
        [-85, -180],
        [-85, 180],
        [85, 180],
        [85, -180],
      ];

      this.maskLayer = L.polygon([worldBounds, ...holes], {
        stroke: false,
        fillColor: '#1B4332',
        fillOpacity: this.mapStyle() === 'street' ? 0.14 : 0.34,
        interactive: false,
      }).addTo(this.map);

      // 2. All 64 Bangladesh Districts with thin, refined borders + hover mango tooltips
      this.districtsLayer = L.geoJSON(districtsGeo, {
        style: (feature) => this.getDistrictStyle(feature?.properties?.name),
        onEachFeature: (feature, layer) => {
          const districtName: string = feature?.properties?.name ?? '';
          const matchedRegion = this.districtToRegion.get(districtName.toLowerCase());

          if (matchedRegion) {
            layer.bindTooltip(this.buildRegionTooltipHtml(matchedRegion), {
              sticky: true,
              direction: 'top',
              offset: [0, -10],
              className: 'mango-hover-tooltip',
            });

            layer.on('click', () => {
              this.selectRegion(matchedRegion.id, true);
            });

            layer.on('mouseover', () => {
              (layer as L.Path).setStyle({
                fillOpacity: 0.54,
                weight: 1.7,
              });
            });

            layer.on('mouseout', () => {
              (layer as L.Path).setStyle(this.getDistrictStyle(districtName));
            });
          }
        },
      }).addTo(this.map);

      // 3. Crisp, refined Bangladesh National Border Outline
      this.countryBorderLayer = L.geoJSON(countryGeo, {
        style: {
          color: '#1B4332',
          weight: 1.8,
          opacity: 0.88,
          fill: false,
        },
        interactive: false,
      }).addTo(this.map);
    } catch (err) {
      console.error('Failed to load Bangladesh GeoJSON boundaries:', err);
    }
  }

  private getDistrictStyle(districtName?: string): L.PathOptions {
    const key = (districtName ?? '').toLowerCase();
    const matchedRegion = this.districtToRegion.get(key);

    if (!matchedRegion) {
      return {
        color: '#2D6A4F',
        weight: 0.4,
        opacity: 0.24,
        fillColor: '#52B788',
        fillOpacity: 0.05,
      };
    }

    const isActive = matchedRegion.id === this.selectedRegionId();
    return {
      color: isActive ? '#1B4332' : matchedRegion.highlightColor,
      weight: isActive ? 1.5 : 0.9,
      opacity: isActive ? 0.92 : 0.72,
      fillColor: matchedRegion.highlightColor,
      fillOpacity: isActive ? 0.46 : 0.28,
    };
  }

  private buildCalloutIcon(region: MangoRegion, isActive: boolean): L.DivIcon {
    const countBn = toBn(region.varietyIds.length);
    const pulseHtml = isActive
      ? `<span class="mango-pin-pulse" style="background:${region.highlightColor}"></span>`
      : '';

    return L.divIcon({
      className: 'mango-div-icon',
      html: `
        <div class="mango-pin-wrap pos-${region.labelPos} ${isActive ? 'active' : ''}">
          ${pulseHtml}
          <div class="mango-pin-circle" style="background:${region.highlightColor}">
            ${countBn}
          </div>
          <span class="mango-pin-label">${region.nameBn}</span>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }

  private renderRegionCallouts(): void {
    if (!this.map) return;

    this.calloutGroup = L.layerGroup().addTo(this.map);

    this.regions.forEach((region) => {
      const isActive = region.id === this.selectedRegionId();
      const tooltipHtml = this.buildRegionTooltipHtml(region);

      // Leader line from exact GPS district point to outer callout badge (hidden when zoomed in)
      const line = L.polyline(
        [
          [region.lat, region.lng],
          [region.calloutLat, region.calloutLng],
        ],
        {
          color: isActive ? '#1B4332' : region.highlightColor,
          weight: isActive ? 1.7 : 1.15,
          opacity: isActive ? 0.92 : 0.75,
          dashArray: isActive ? undefined : '4 3',
          interactive: false,
        }
      ).addTo(this.calloutGroup!);
      this.leaderLines.set(region.id, line);

      // Exact GPS anchor dot inside the district (always visible)
      const dot = L.circleMarker([region.lat, region.lng], {
        radius: isActive ? 5.5 : 4,
        color: '#ffffff',
        weight: 1.5,
        fillColor: region.highlightColor,
        fillOpacity: 1,
      }).addTo(this.map!);

      dot.bindTooltip(tooltipHtml, {
        direction: 'top',
        offset: [0, -8],
        className: 'mango-hover-tooltip',
      });
      dot.on('click', () => this.selectRegion(region.id, true));
      this.anchorDots.set(region.id, dot);

      // Outer callout number + region label marker (hidden when zoomed in)
      const marker = L.marker([region.calloutLat, region.calloutLng], {
        icon: this.buildCalloutIcon(region, isActive),
        zIndexOffset: isActive ? 500 : 100,
      }).addTo(this.calloutGroup!);

      marker.bindTooltip(tooltipHtml, {
        direction: 'top',
        offset: [0, -14],
        className: 'mango-hover-tooltip',
      });
      marker.on('click', () => this.selectRegion(region.id, true));
      this.markers.set(region.id, marker);
    });
  }

  private refreshRegionStyles(): void {
    const activeId = this.selectedRegionId();
    this.regions.forEach((region) => {
      const isActive = region.id === activeId;

      const marker = this.markers.get(region.id);
      if (marker) {
        marker.setIcon(this.buildCalloutIcon(region, isActive));
        marker.setZIndexOffset(isActive ? 500 : 100);
      }

      const line = this.leaderLines.get(region.id);
      if (line) {
        line.setStyle({
          color: isActive ? '#1B4332' : region.highlightColor,
          weight: isActive ? 1.7 : 1.15,
          opacity: isActive ? 0.92 : 0.75,
          dashArray: isActive ? undefined : '4 3',
        });
      }

      const dot = this.anchorDots.get(region.id);
      if (dot) {
        dot.setRadius(isActive ? 5.5 : 4);
      }
    });

    if (this.districtsLayer) {
      this.districtsLayer.setStyle((feature) =>
        this.getDistrictStyle(feature?.properties?.name)
      );
    }
  }

  selectRegion(regionId: string, fly = true): void {
    this.selectedRegionId.set(regionId);
    this.refreshRegionStyles();

    if (fly && this.map) {
      const target = this.regions.find((r) => r.id === regionId);
      if (target) {
        this.map.flyTo([target.lat, target.lng], target.zoom, {
          duration: 0.8,
        });
      }
    }
  }

  zoomIn(): void {
    this.map?.zoomIn();
  }

  zoomOut(): void {
    this.map?.zoomOut();
  }

  resetMapView(): void {
    if (this.map) {
      this.map.flyToBounds(this.bangladeshBounds, {
        ...this.fitOptions,
        duration: 0.75,
      });
    }
  }

  toggleMapStyle(style: 'street' | 'satellite'): void {
    if (this.mapStyle() === style) return;
    this.mapStyle.set(style);
    this.applyTileLayer(style);
  }

  onCompareVariety(varietyId: string): void {
    this.inspectVariety.emit(varietyId);
  }

  formatCoord(val: number): string {
    return toBn(val.toFixed(2));
  }

  bn(val: number | string): string {
    return toBn(val);
  }
}
