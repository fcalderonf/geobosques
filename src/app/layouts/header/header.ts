import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';


@Component({
  standalone: true,
  selector: 'app-header',
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  flgStyle: string = 'S'; // Cambia a 'N' u otro valor según lo necesites
  
  onStyleChange(flgStyle: string) {
    this.flgStyle = flgStyle;
  }
  
  onGoToUrl(item:any){
    let url = 'https://www.gob.pe/oefa';
    if (item==1) {url = 'https://sistemas.oefa.gob.pe/pifa/mfe/#/';}
    window.location.href = url; // Redirige a la URL externa
  }   
}
