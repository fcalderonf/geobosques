import { Component, inject, CUSTOM_ELEMENTS_SCHEMA, ViewChild,signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { MapState } from '../../../services/map-state';
import { environment } from '../../../../environments/environment';
import "@arcgis/map-components/components/arcgis-time-slider";
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import TimeExtent from "@arcgis/core/time/TimeExtent.js";
import * as intl from "@arcgis/core/intl.js";

@Component({
  standalone: true,
  selector: 'app-layer-control',
  imports: [CommonModule, FormsModule],
  templateUrl: './layer-control.html',
  styleUrl: './layer-control.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class LayerControl {
  activeTabId = 'bosque';
  activeSubTab = 'generales';
  activeSlider = false;

  mapState = inject(MapState); // Inyectamos el servicio
  idSeleccionado = signal<number | null>(null);

    // Datos de ejemplo basados en tu imagen
  areas = signal([
    { id: 1, nombre: 'Nombre de área', alertas: 394, superficie: 5089 },
    { id: 2, nombre: 'Nombre de área', alertas: 394, superficie: 5089 },
    { id: 3, nombre: 'Nombre de área', alertas: 394, superficie: 5089 },
    { id: 4, nombre: 'Nombre de área', alertas: 394, superficie: 5089 },
  ]);

  @ViewChild('mySlider') set slider(content: any) {
    if (content) { // El slider acaba de crearse en el DOM
      this.inicializarDatos();
    }
  }
  async inicializarDatos() {
    // Esperamos la promesa de hidratación del Web Component
    const sliderElement = document.querySelector("arcgis-time-slider");
    sliderElement!.view = this.mapState.viewInstance();
    const map = this.mapState.mapInstance();
    const olayer: any = map!.layers.find((layer: any) => layer.title === "Caminos detectados");

    sliderElement!.fullTimeExtent = olayer!.timeInfo.fullTimeExtent;
    sliderElement!.timeVisible = false;
    sliderElement!.stops = {
      interval: olayer!.timeInfo.interval
    }
    //await this._slider.componentOnReady();
    //this._slider.view = this.mapState.viewInstance();
  }

  constructor() {
    intl.setLocale("es");
  }

  get activeTab() {
    return this.mapState.menuData().find((t: any) => t.id === this.activeTabId);
  }
  ngOnInit(): void {

  }
  onActiveTab(tab: any){
    // 1. Actualizamos la pestaña activa
    this.activeTabId = tab.id;

    if (tab.id == 'alertas') {
      this.mapState.getAreasInteres();
    }
  }

  onToggle(layer: any, event: any) {
    const isVisible = event.target.checked;
    // 1. Actualizamos el Signal (Estado de la UI)
    this.mapState.updateMenuData(layer, isVisible)

    if (layer.id == 'alerta-2026') {
      // Cambiamos el estado de cada servicio en el arreglo
      layer.services?.forEach((item: any) => {
        item.visible = event.target.checked;
        // Aquí puedes llamar a tu lógica de mostrar/ocultar capa en el mapa para cada uno
        this.mapState.updateLayer(item.id, event.target.checked);
      });
    } else {
      this.mapState.updateLayer(layer.id, event.target.checked);
      if (layer.id == 'alerta-caminos') {
        this.activeSlider = event.target.checked;
      }
      if (isVisible) {
        // Si la capa se activa, pedimos su leyenda al servidor de ArcGIS
        this.mapState.fetchLegend(layer.url, layer.id);
      } else {
        this.mapState.removeLegend(layer.id);
      }
    }

  }
  showStats(service: any) {
    alert("ACA");
  }

hacerZoomAArea(area: any) {
  this.idSeleccionado.set(area.id);
  const map = this.mapState.mapInstance();
  const olayer: any = map!.layers.find((layer: any) => layer.id === "area-interes");
  //olayer.visible = true;
  this.mapState.onSearch(area);
  return;
  const view = this.mapState.viewInstance();
  if (view && area.geometry) {
    view!.goTo({
      target: area.geometry,
      zoom: 12
    });
  }
}
  seleccionarArea(id: number) {
    this.idSeleccionado.set(id);
    // Aquí puedes llamar a mapState.zoomToArea(id)
  }
descargarKml(event: Event, area: any) {
  event.stopPropagation(); // Evita que se dispare el zoom al hacer clic en descargar
  console.log("Descargando KML de:", area.nombre);
  // Lógica para generar o descargar el archivo KML
}  
}
