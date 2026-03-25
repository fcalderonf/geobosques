import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './layouts/header/header'
import { Body } from './layouts/body/body';
@Component({
  selector: 'app-root',
  imports: [Header,Body, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('geobosques');
}
