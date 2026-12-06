import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  signal
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import * as L from 'leaflet';
import area from '@turf/area';
import { polygon as turfPolygon } from '@turf/helpers';
import { sqMetersToStremmata } from '../../shared/utils/olive-units';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

export interface FieldMapGeometryEvent {
  pinLatitude: number | null;
  pinLongitude: number | null;
  boundaryGeoJson: string | null;
  calculatedStremmata: number | null;
}

@Component({
  selector: 'app-field-map-editor',
  standalone: true,
  imports: [MatButtonModule, MatButtonToggleModule, MatIconModule, TranslatePipe],
  template: `
    <div class="map-shell">
      <div class="map-toolbar">
        <mat-button-toggle-group
          [value]="baseLayer()"
          (change)="switchBaseLayer($event.value)"
          hideSingleSelectionIndicator="true">
          <mat-button-toggle value="satellite">
            <mat-icon>satellite_alt</mat-icon> {{ 'fields.mapSatellite' | t }}
          </mat-button-toggle>
          <mat-button-toggle value="street">
            <mat-icon>map</mat-icon> {{ 'fields.mapStreet' | t }}
          </mat-button-toggle>
        </mat-button-toggle-group>

        @if (!readonly) {
          <mat-button-toggle-group
            [value]="drawMode()"
            (change)="drawMode.set($event.value)"
            hideSingleSelectionIndicator="true">
            <mat-button-toggle value="pin">
              <mat-icon>place</mat-icon> {{ 'fields.mapModePin' | t }}
            </mat-button-toggle>
            <mat-button-toggle value="polygon">
              <mat-icon>pentagon</mat-icon> {{ 'fields.mapModePolygon' | t }}
            </mat-button-toggle>
          </mat-button-toggle-group>

          <button type="button" mat-stroked-button (click)="locateUser()">
            <mat-icon>my_location</mat-icon> {{ 'fields.mapLocateMe' | t }}
          </button>

          <button type="button" mat-button color="warn" (click)="clearAll()">
            <mat-icon>delete_sweep</mat-icon> {{ 'fields.mapClear' | t }}
          </button>
        }
      </div>

      <div #mapHost class="map-canvas"></div>
    </div>
  `,
  styles: [`
    .map-shell {
      border: 1px solid #cfd8cc;
      border-radius: 10px;
      overflow: hidden;
      background: #eef2ec;
    }
    .map-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: #f9fbf8;
      border-bottom: 1px solid #dce4d9;
    }
    .map-canvas {
      width: 100%;
      height: 380px;
    }
    @media (max-width: 600px) {
      .map-canvas {
        height: 300px;
      }
    }
  `]
})
export class FieldMapEditorComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapHost', { static: true }) mapHost!: ElementRef<HTMLElement>;

  @Input() readonly = false;
  @Input() initialLatitude: number | null = null;
  @Input() initialLongitude: number | null = null;
  @Input() initialGeoJson: string | null = null;

  @Output() readonly geometryChanged = new EventEmitter<FieldMapGeometryEvent>();

  readonly baseLayer = signal<'satellite' | 'street'>('satellite');
  readonly drawMode = signal<'pin' | 'polygon'>('polygon');

  private map?: L.Map;
  private satelliteLayerGroup?: L.LayerGroup;
  private streetTiles?: L.TileLayer;

  private pinMarker?: L.Marker;
  private vertices: L.LatLng[] = [];
  private vertexMarkers: L.Marker[] = [];
  private polygonLayer?: L.Polygon;

  private readonly pinIcon = L.divIcon({
    className: 'ventema-pin-icon',
    html: `<div style="width:18px;height:18px;border-radius:50%;background:#2e7d32;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  private readonly vertexIcon = L.divIcon({
    className: 'ventema-vertex-icon',
    html: `<div style="width:12px;height:12px;border-radius:50%;background:#f9a825;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });

  ngAfterViewInit(): void {
    const imagery = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri'
      }
    );

    const placeLabels = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        pane: 'overlayPane'
      }
    );

    const roadLabels = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        pane: 'overlayPane',
        opacity: 0.75
      }
    );

    this.satelliteLayerGroup = L.layerGroup([imagery, roadLabels, placeLabels]);

    this.streetTiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    });

    this.map = L.map(this.mapHost.nativeElement, {
      center: [37.55, 22.8],
      zoom: 7,
      layers: [this.satelliteLayerGroup]
    });

    if (!this.readonly) {
      this.map.on('click', (e: L.LeafletMouseEvent) => this.handleMapClick(e.latlng));
    }

    this.hydrateFromInputs();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      this.map &&
      (changes['initialLatitude'] || changes['initialLongitude'] || changes['initialGeoJson'])
    ) {
      this.hydrateFromInputs();
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  switchBaseLayer(layer: 'satellite' | 'street'): void {
    this.baseLayer.set(layer);
    if (!this.map || !this.satelliteLayerGroup || !this.streetTiles) return;

    if (layer === 'satellite') {
      this.map.removeLayer(this.streetTiles);
      this.satelliteLayerGroup.addTo(this.map);
    } else {
      this.map.removeLayer(this.satelliteLayerGroup);
      this.streetTiles.addTo(this.map);
    }
  }

  locateUser(): void {
    if (!navigator.geolocation || !this.map) return;
    navigator.geolocation.getCurrentPosition(pos => {
      const latlng = L.latLng(pos.coords.latitude, pos.coords.longitude);
      this.map?.setView(latlng, 17);
      if (this.drawMode() === 'pin') {
        this.setPin(latlng, true);
      }
    });
  }

  clearAll(): void {
    this.pinMarker?.remove();
    this.pinMarker = undefined;
    this.clearPolygonLayers();
    this.vertices = [];
    this.emitGeometry();
  }

  private handleMapClick(latlng: L.LatLng): void {
    if (this.drawMode() === 'pin') {
      this.setPin(latlng, true);
      return;
    }

    this.vertices.push(latlng);
    this.rebuildPolygon(true);
  }

  private setPin(latlng: L.LatLng, emit: boolean): void {
    if (!this.map) return;

    if (!this.pinMarker) {
      this.pinMarker = L.marker(latlng, {
        icon: this.pinIcon,
        draggable: !this.readonly
      }).addTo(this.map);

      if (!this.readonly) {
        this.pinMarker.on('dragend', () => this.emitGeometry());
      }
    } else {
      this.pinMarker.setLatLng(latlng);
    }

    if (emit) {
      this.emitGeometry();
    }
  }

  private rebuildPolygon(emit: boolean): void {
    if (!this.map) return;
    this.clearPolygonLayers();

    if (!this.readonly) {
      this.vertices.forEach((v, idx) => {
        const marker = L.marker(v, {
          icon: this.vertexIcon,
          draggable: true
        }).addTo(this.map!);

        marker.on('drag', () => {
          this.vertices[idx] = marker.getLatLng();
          this.polygonLayer?.setLatLngs(this.vertices);
        });
        marker.on('dragend', () => this.emitGeometry());
        this.vertexMarkers.push(marker);
      });
    }

    if (this.vertices.length >= 2) {
      this.polygonLayer = L.polygon(this.vertices, {
        color: '#fdd835',
        weight: 2,
        fillColor: '#66bb6a',
        fillOpacity: 0.35
      }).addTo(this.map);
    }

    if (emit) {
      this.emitGeometry();
    }
  }

  private clearPolygonLayers(): void {
    this.polygonLayer?.remove();
    this.polygonLayer = undefined;
    this.vertexMarkers.forEach(m => m.remove());
    this.vertexMarkers = [];
  }

  private hydrateFromInputs(): void {
    if (!this.map) return;

    this.pinMarker?.remove();
    this.pinMarker = undefined;
    this.clearPolygonLayers();
    this.vertices = [];

    if (this.initialGeoJson) {
      try {
        const parsed = JSON.parse(this.initialGeoJson);
        const geom = parsed?.type === 'Feature' ? parsed.geometry : parsed;
        if (geom?.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
          const ring: number[][] = geom.coordinates[0];
          const limit = ring.length > 3 ? ring.length - 1 : ring.length;
          this.vertices = ring.slice(0, limit).map(c => L.latLng(c[1], c[0]));
          this.rebuildPolygon(false);
          if (this.polygonLayer) {
            this.map.fitBounds(this.polygonLayer.getBounds(), { maxZoom: 17, padding: [24, 24] });
          }
        }
      } catch {
        // Ignore malformed initial JSON
      }
    }

    if (this.initialLatitude !== null && this.initialLongitude !== null) {
      const pin = L.latLng(this.initialLatitude, this.initialLongitude);
      this.setPin(pin, false);
      if (this.vertices.length === 0) {
        this.map.setView(pin, 16);
        this.drawMode.set('pin');
      }
    }
  }

  private emitGeometry(): void {
    let boundaryGeoJson: string | null = null;
    let calculatedStremmata: number | null = null;

    if (this.vertices.length >= 3) {
      const coords = this.vertices.map(v => [
        Math.round(v.lng * 1e6) / 1e6,
        Math.round(v.lat * 1e6) / 1e6
      ]);
      coords.push([...coords[0]]);

      const poly = turfPolygon([coords]);
      const areaSqMeters = area(poly);
      calculatedStremmata = sqMetersToStremmata(areaSqMeters);
      boundaryGeoJson = JSON.stringify(poly.geometry);
    }

    let pinLat: number | null = null;
    let pinLng: number | null = null;

    if (this.pinMarker) {
      const pos = this.pinMarker.getLatLng();
      pinLat = Math.round(pos.lat * 1e6) / 1e6;
      pinLng = Math.round(pos.lng * 1e6) / 1e6;
    } else if (this.vertices.length >= 3) {
      const avgLat = this.vertices.reduce((s, v) => s + v.lat, 0) / this.vertices.length;
      const avgLng = this.vertices.reduce((s, v) => s + v.lng, 0) / this.vertices.length;
      pinLat = Math.round(avgLat * 1e6) / 1e6;
      pinLng = Math.round(avgLng * 1e6) / 1e6;
    }

    this.geometryChanged.emit({
      pinLatitude: pinLat,
      pinLongitude: pinLng,
      boundaryGeoJson,
      calculatedStremmata
    });
  }
}
