import { Injectable, signal, inject } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';

import { HttpClient } from '@angular/common/http';

import Map from '@arcgis/core/Map';
import ImageryLayer from "@arcgis/core/layers/ImageryLayer.js";
import MapImageLayer from '@arcgis/core/layers/MapImageLayer'
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import ImageryTileLayer from "@arcgis/core/layers/ImageryTileLayer.js";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";

import MapView from '@arcgis/core/views/MapView';
import type { MapViewOrSceneView } from "@arcgis/core/views/MapViewOrSceneView.js";
import * as geodeticAreaOperator from "@arcgis/core/geometry/operators/geodeticAreaOperator.js";


import { environment } from '../../environments/environment';

export interface areaDeInteres {
  id: number;
  nombre: string;
  alertas: number;
  superficie: number;
  geometry: any; // Para hacer zoom al área si se desea
}

export interface LayerState {
  id: string;
  visible: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class MapState {
  private http = inject(HttpClient);

  // Guardamos la instancia del mapa de ArcGIS
  mapInstance = signal<Map | null>(null);
  viewInstance = signal<MapViewOrSceneView | null>(null);
  menuData = signal(environment.menuData);
  // En el servicio
  areasDeInteres = signal<areaDeInteres[]>([]);

  // Guardamos las leyendas activas por ID de capa
  activeLegends = signal<{ [key: string]: any[] }>({});
  // Estado inicial de las capas
  private layersSource = new BehaviorSubject<LayerState[]>([]);

  layers$ = this.layersSource.asObservable();
  ptGraphicLayerSelect: any;

  constructor() {
    // Suscribirse a los cambios de estado
    this.layers$.subscribe(layers => {
      const map = this.mapInstance();
      if (map) {
        layers.forEach(state => {
          const lyr = map.findLayerById(state.id);
          if (lyr) lyr.visible = state.visible;
        });
      }
    });
  }

  loadLayers(menuData: any[]) {
    const map = this.mapInstance();
    if (!map) return;

    menuData.forEach(category => {
      category.services?.forEach((service: any) => {
        service.subservices?.forEach((sub: any) => {

          // Evitar duplicados si la capa ya existe
          if (map.findLayerById(sub.id)) return;
          if (sub.id == 'alerta-2026') {
            sub.services?.forEach((subs: any) => {
              if (map.findLayerById(subs.id)) return;
              const layer = new MapImageLayer({
                url: subs.url,
                id: subs.id,
                title: subs.title,
                visible: subs.visible,
              });
              map.add(layer);
            });
          } else {
            const layer = new MapImageLayer({
              url: sub.url,
              id: sub.id,
              title: sub.title,
              visible: sub.visible,
            });
            map.add(layer);
          }
        });
      });
    });

    //--Agregamos el mapa de Areas de Interes
    /*const layer = new MapImageLayer({
      url: "https://gis.bosques.gob.pe/server/rest/services/Geobosques_Visor/serv_geobosques_visor_areas_interes/MapServer",
      id: "area-interes",
      title: "area-interes",
      visible: true,
    });
    map.add(layer);*/
    //--
    this.ptGraphicLayerSelect = new GraphicsLayer({ title: "graphics-layer" });
    map.add(this.ptGraphicLayerSelect);
  }

  async fetchLegend(layerUrl: string, layerId: string) {
    try {
      // ArcGIS entrega la leyenda en la URL del servicio + /legend?f=pjson
      const legendUrl = `${layerUrl}/legend?f=pjson`;
      const data: any = await firstValueFrom(this.http.get(legendUrl));

      // Extraemos los elementos de la leyenda (suelen estar en layers[0].legend)
      const legendItems = data.layers[0].legend.map((item: any) => ({
        label: item.label,
        imageData: item.imageData, // Imagen en Base64
        contentType: item.contentType,
        color: `rgb(${item.values?.join(',')})` // Si prefieres construir el color
      }));
      // Actualizamos el signal de leyendas
      this.activeLegends.update(prev => ({ ...prev, [layerId]: legendItems }));
    } catch (error) {
      console.error("Error cargando leyenda", error);
    }
  }

  removeLegend(layerId: string) {
    this.activeLegends.update(prev => {
      const newState = { ...prev };
      delete newState[layerId];
      return newState;
    });
  }

  updateLayer(id: string, visible: boolean) {
    const currentLayers = this.layersSource.value;
    const index = currentLayers.findIndex(l => l.id === id);

    if (index !== -1) {
      currentLayers[index].visible = visible;
    } else {
      currentLayers.push({ id, visible });
    }
    this.layersSource.next([...currentLayers]);
  }

  updateMenuData(layer: any, isVisible: boolean) {
    // 1. Actualizamos el Signal (Estado de la UI)
    this.menuData.update(currentMenu => {
      // Clonamos el menú para mantener la inmutabilidad
      return currentMenu.map((category: any) => ({
        ...category,
        services: category.services.map((service: any) => ({
          ...service,
          subservices: service.subservices?.map((sub: any) => {
            // Si es el layer que disparó el evento, actualizamos su visibilidad
            if (sub.id === layer.id) {
              return { ...sub, visible: isVisible };
            }
            return sub;
          })
        }))
      }));
    });
  }
  async getAreasInteres() {
    if (!geodeticAreaOperator.isLoaded()) {
      await geodeticAreaOperator.load();
    }

    //--Realiamzo la consulta al servicio
    const query: any = {}
    query.url = "https://gis.bosques.gob.pe/server/rest/services/Geobosques_Visor/serv_geobosques_visor_areas_interes/MapServer/0";
    query.where = "id_usuario= " + 3143
    query.outFields = ['*']
    query.orderByFields = ['fe_registro ASC']
    query.returnGeometry = true
    //--Ejecutamos los 
    const result: any = await this.getFeatures(query.url, query.where, query.returnGeometry, query.outFields, query.orderByFields, query.DistinctValues)
    if (result.features.length >= 1) {
      const nuevosDatos = result.features.map((f: any) => {          
        // El segundo parámetro es la unidad (puedes usar 'hectares')
        const areaHectareas = geodeticAreaOperator.execute(f.geometry, {unit:"hectares"});
        return {
          id: f.attributes.objectid,
          nombre: f.attributes.descripcion,
          alertas: f.attributes.nro_alerta_sem,
          //superficie: Math.round(f.attributes["st_area(shape)"]),
          superficie: f.attributes.sup_alerta,
          geometry: f.geometry
        }
      });
      // Actualizamos el signal      
      this.areasDeInteres.set([]);
      this.areasDeInteres.set(nuevosDatos);
    }
  }

  async getFeatures(featureLayerUrl: string, where?: string, returnGeometry?: boolean, outFields?: string[], orderByFields?: string[], DistinctValues?: boolean, outStatistics?: any[]) {
    var result: any[] = []
    //--Cargamos el servicio
    const featureLayer = new FeatureLayer({
      url: featureLayerUrl,
      outFields: ["*"],
    });

    const query = featureLayer.createQuery();
    query.where = where || "1=1";
    query.returnGeometry = returnGeometry ?? true;
    query.outFields = outFields || ['*'];
    query.orderByFields = orderByFields || [];
    query.returnDistinctValues = DistinctValues || false;
    if (outStatistics && outStatistics.length > 0) {
      query.groupByFieldsForStatistics = outFields
      query.outStatistics = outStatistics;
    }
    //--Realiazamos el Query
    return await featureLayer.queryFeatures(query)
  }

  async onSearch(f: any) {
    const symbol = environment.symbolSelectFill
    this.setCleanGraphicsLayer();
    const graphic = ({
      geometry: f.geometry,
      //attributes:{...this.ptGraphicAttribute}, //--Crea un clon modificable*/,,
      symbol: symbol
    });
    this.ptGraphicLayerSelect.add(graphic);
    this.getZoomGraphics();
  }
  setCleanGraphicsLayer() {
    const layerGraphic = this.ptGraphicLayerSelect;
    layerGraphic.removeAll();
  }

  getZoomGraphics() {
    const duration = 5000;
    const animate = true;
    const easing = 'ease-in-out';
    const scale = 5000;
    const options = { animate: animate, duration: duration, EasingName: easing };
    const layerGraphic = this.ptGraphicLayerSelect;
    const targetPoint = { target: layerGraphic.graphics, scale: scale };
    const view = this.viewInstance();
    //view.goTo(this.getFullExtent(), options);
    if (layerGraphic.graphics.length === 1) {
      const graphic = layerGraphic.graphics.items[0];
      if (graphic.geometry.type === 'point') {
        view!.goTo(targetPoint, options).then(() => { view!.extent = view!.extent.clone().expand(1.0); });
      } else {
        view!.goTo(layerGraphic.graphics, options).then(() => { view!.extent = view!.extent.clone().expand(1.0); });
      }
    } else {
      view!.goTo(layerGraphic.graphics, options).then(() => { view!.extent = view!.extent.clone().expand(1.0); });
    }
  }

  getSymbolFeature(geometryType: string) {
    //console.log(geometryType);
    switch (geometryType) {
      case 'point':
        return this.getMarkerSymbolQuery();
      case 'multipoint':
        return this.getMarkerSymbolQuery();
      case 'polyline':
        return this.getLineSymbolQuery();
      case 'polygon':
        return this.getPolygonSymbolQuery();
      case 'multipatch':
        return this.getPolygonSymbolQuery();
      default:
        return null;
    }
  }

  getPolygonSymbolQuery() {
    return {
      type: 'simple-fill',
      style: 'solid',
      color: environment.colorSelectMapFill,
      outline: {
        color: environment.colorSelectMap,
        width: 3
      }
    };
  }
  getLineSymbolQuery() {
    return {
      type: 'simple-line',
      style: 'solid',
      color: environment.colorSelectMap,
      width: 3
    };
  }
  getMarkerSymbolQuery() {
    return {
      type: 'simple-marker',
      style: 'circle',
      color: environment.colorSelectMapFill,
      size: '30px',
      outline: {
        color: environment.colorSelectMap,
        width: 3
      }
    };
  }
}