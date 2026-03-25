import { Component, CUSTOM_ELEMENTS_SCHEMA,viewChild, ElementRef } from "@angular/core";
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';

import { RouterOutlet } from "@angular/router";

import Map from "@arcgis/core/Map";
import MapView from "@arcgis/core/views/MapView";
import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import TileLayer from "@arcgis/core/layers/TileLayer";
import MapImageLayer from '@arcgis/core/layers/MapImageLayer'
import ImageryLayer from "@arcgis/core/layers/ImageryLayer.js";
import Legend from "@arcgis/core/widgets/Legend";
import LayerList from "@arcgis/core/widgets/LayerList";
import Swipe from "@arcgis/core/widgets/Swipe";
import "@arcgis/map-components/components/arcgis-print";
import "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-zoom";
import "@arcgis/map-components/components/arcgis-home";
import "@arcgis/map-components/components/arcgis-locate";
import "@arcgis/map-components/components/arcgis-basemap-toggle";
import "@arcgis/map-components/components/arcgis-basemap-gallery";
import "@arcgis/map-components/components/arcgis-print";
import "@arcgis/map-components/components/arcgis-expand";

import {LayerControl} from '../../components/widgets/layer-control/layer-control';
import {MapState} from '../../services/map-state';

import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-body',
  imports: [LayerControl, CommonModule, RouterOutlet],
  templateUrl: './body.html',
  styleUrl: './body.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA], // Set the schema here
})
export class Body {
  isCollapsed = false; // estado inicial
  private sub!: Subscription;
  menuData = environment.menuData;
  sliderElement = viewChild<ElementRef>('mySlider');

  constructor(private mapState: MapState) {}

  async ngOnInit(): Promise<void> {
    const viewElement = document.querySelector("arcgis-map");
    const sliderElement = document.querySelector("arcgis-time-slider");
    

    const map = new Map({
      basemap: "hybrid"
    });

    //Guardamos el mapa en el servicio
    this.mapState.mapInstance.set(map);
    this.mapState.viewInstance.set(viewElement!.view);
    
    viewElement!.map = map;
    viewElement!.center = [-75.0152, -9.1900]; // lon, lat
    viewElement!.zoom = 5
    await viewElement!.viewOnReady();
    //sliderElement!.view = viewElement!.view;
    
   //viewElement!.addEventListener("arcgisViewReadyChange", () => {
   this.mapState.loadLayers(this.menuData);
//});
   viewElement!.addEventListener("arcgisViewReadyChange", (event) => {
      // Buscamos la capa específica por ID o título
      //this.miCapa = map.layers.find((layer: any) => layer.title === "Mi Capa de Datos");
    
      // Conectamos el slider a la vista para sincronizar tiempos iniciales
      this.sliderElement()!.nativeElement.view = viewElement!.view;

    //this.mapState.loadLayers(this.menuData);
   });

    return
    const view = new MapView({
      container: "viewDiv",
      map: map,
      center: [-75.0152, -9.1900],  // Coordenadas de inicio
      zoom: 5
    });

    // Esperar a que la vista esté lista y cargar capas
    view.when(() => {
      this.mapState.loadLayers(this.menuData);
    });

    // Leyenda
    const legend = new Legend({ view });
    view.ui.add(legend, "bottom-left");

    // Lista de capas
    const layerList = new LayerList({ view });
    view.ui.add(layerList, "top-right");

    // Swipe para comparar Sentinel
    /*const swipe = new Swipe({
      leadingLayers: [sentinel2025],
      trailingLayers: [sentinel2026],
      position: 50,
      view
    });*/
    //view.ui.add(swipe);

  }

    ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
  }

    toggleSidebar(): void {
      this.isCollapsed = !this.isCollapsed;
    }

  onToggle(layer: any, event: any) {
    this.mapState.updateLayer(layer, event.target.checked);
  }
}
