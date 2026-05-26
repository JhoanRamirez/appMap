import { AfterViewInit, Component } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';
import { AlertController } from '@ionic/angular';
import * as L from 'leaflet';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements AfterViewInit {

  private map!: L.Map;
  private rutaLayer!: L.Polyline;
  private marcadorActual!: L.Marker;

  puntosGuardados: any[] = [];
  rutasGuardadas: any[] = [];

  constructor(
    private alertController: AlertController
  ) {}

  async ngAfterViewInit() {
    this.ruta();
  }

  async ruta(){

    const position = await Geolocation.getCurrentPosition();

    this.map = L.map('mapId').setView(
      [position.coords.latitude, position.coords.longitude],
      18
    );

    const customIcon = L.icon({
      iconUrl: 'assets/icon/Marker.png',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });

    const puntosStorage = localStorage.getItem('puntos');

    if (puntosStorage) {

      this.puntosGuardados = JSON.parse(puntosStorage);

      this.puntosGuardados.forEach((p:any) => {

        L.marker(
          [p.lat, p.lng],
          { icon: customIcon }
        )
        .addTo(this.map)
        .bindPopup(p.name);
      });
    }

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(this.map);
  }

  async guardarPunto() {

    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 10000
    });

    const nuevoPunto = {
      name: `Punto ${this.puntosGuardados.length + 1}`,
      lat: position.coords.latitude,
      lng: position.coords.longitude
    };

    this.puntosGuardados.push(nuevoPunto);

    localStorage.setItem(
      'puntos',
      JSON.stringify(this.puntosGuardados)
    );
  }

  trazarRuta() {

    if (this.puntosGuardados.length < 2) {
      alert('Debes guardar mínimo 2 puntos');
      return;
    }

    if (this.rutaLayer) {
      this.map.removeLayer(this.rutaLayer);
    }

    const coordenadas = this.puntosGuardados.map(p => [
      p.lat,
      p.lng
    ]) as [number, number][];

    this.rutaLayer = L.polyline(coordenadas, {
      color: 'blue',
      weight: 5
    }).addTo(this.map);

    this.map.fitBounds(this.rutaLayer.getBounds());
  }

  limpiarRuta() {

    localStorage.removeItem('puntos');

    this.puntosGuardados = [];

    if (this.rutaLayer) {
      this.map.removeLayer(this.rutaLayer);
    }

    if (this.marcadorActual) {
      this.map.removeLayer(this.marcadorActual);
    }

    this.map.eachLayer((layer:any) => {

      if (layer instanceof L.Polyline) {
        this.map.removeLayer(layer);
      }
    });

    alert('Ruta eliminada');
  }

  async obtenerPunto() {

    if (Capacitor.isNativePlatform()) {

      const permission = await Geolocation.requestPermissions();

      if (permission.location !== 'granted') {
        alert('Permiso de ubicación denegado');
        return;
      }
    }

    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 10000
    });

    const customIcon = L.icon({
      iconUrl: 'assets/icon/Marker.png',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });

    if (this.marcadorActual) {
      this.map.removeLayer(this.marcadorActual);
    }

    this.map.setView(
      [position.coords.latitude, position.coords.longitude],
      18
    );

    this.marcadorActual = L.marker(
      [position.coords.latitude, position.coords.longitude],
      { icon: customIcon }
    )
    .addTo(this.map)
    .bindPopup('Hola.<br> Estoy Aquí.')
    .openPopup();
  }

  nuevaRuta() {

    this.puntosGuardados = [];

    localStorage.removeItem('puntos');

    if (this.rutaLayer) {
      this.map.removeLayer(this.rutaLayer);
    }

    alert('Nueva ruta iniciada');
  }

  async guardarRuta() {

    if (this.puntosGuardados.length < 2) {
      alert('No hay suficientes puntos');
      return;
    }

    const alertBox = await this.alertController.create({
      header: 'Guardar Ruta',
      inputs: [
        {
          name: 'nombre',
          type: 'text',
          placeholder: 'Nombre de la ruta'
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Guardar',
          handler: (data) => {

            const rutasStorage = localStorage.getItem('rutas');

            let rutas = [];

            if (rutasStorage) {
              rutas = JSON.parse(rutasStorage);
            }

            const nuevaRuta = {
              nombre: data.nombre || `Ruta ${rutas.length + 1}`,
              puntos: this.puntosGuardados
            };

            rutas.push(nuevaRuta);

            localStorage.setItem(
              'rutas',
              JSON.stringify(rutas)
            );

            alert('Ruta guardada');
          }
        }
      ]
    });

    await alertBox.present();
  }

  async verRutas() {

    const rutasStorage = localStorage.getItem('rutas');

    if (!rutasStorage) {
      alert('No hay rutas guardadas');
      return;
    }

    this.rutasGuardadas = JSON.parse(rutasStorage);

    const inputs: any = this.rutasGuardadas.map((ruta:any, index:number) => ({
      name: 'ruta',
      type: 'radio',
      label: ruta.nombre,
      value: index
    }));

    const alertBox = await this.alertController.create({
      header: 'Rutas Guardadas',
      inputs,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Ver',
          handler: (index) => {

            const rutaSeleccionada = this.rutasGuardadas[index];

            if (this.rutaLayer) {
              this.map.removeLayer(this.rutaLayer);
            }

            const coordenadas = rutaSeleccionada.puntos.map((p:any) => [
              p.lat,
              p.lng
            ]) as [number, number][];

            this.rutaLayer = L.polyline(coordenadas, {
              color: 'green',
              weight: 5
            }).addTo(this.map);

            this.map.fitBounds(this.rutaLayer.getBounds());
          }
        }
      ]
    });

    await alertBox.present();
  }
}